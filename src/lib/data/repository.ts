import crypto from 'crypto';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  INITIAL_EVENTS,
  INITIAL_INQUIRIES,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
} from '@/lib/data/seed';
import type {
  AnalyticsOverview,
  Inquiry,
  InquiryInput,
  InquiryStatus,
  LocalDatabase,
  Product,
  ProductAnalyticsItem,
  ProductEvent,
  ProductEventType,
  ProductInput,
  ProductVariant,
  StudioSettings,
} from '@/lib/data/types';
import { slugify } from '@/lib/utils/format';
import { inferDefaultProductType } from '@/lib/theme/tokens';

const LOCAL_DB_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), 'motif-db.json')
  : path.join(process.cwd(), 'data', 'motif-db.json');
const LOCAL_UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

export class ProductValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProductValidationError';
  }
}

function isMissingColumnError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === 'PGRST204' ||
    err.code === '42703' ||
    msg.includes('could not find the') ||
    (msg.includes('column') && msg.includes('does not exist'))
  );
}

function normalizeColorHex(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
    return withHash.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const r = withHash[1];
    const g = withHash[2];
    const b = withHash[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return undefined;
}

function sanitizeVariants(rawVariants: unknown): ProductVariant[] {
  if (!Array.isArray(rawVariants)) return [];
  const cleaned: ProductVariant[] = [];
  for (const entry of rawVariants) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Partial<ProductVariant>;
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    if (!name) continue;
    const id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim()
        : `var-${crypto.randomUUID().slice(0, 8)}`;
    const colorHex = normalizeColorHex(item.color_hex);
    const imageUrl =
      typeof item.image_url === 'string' && item.image_url.trim()
        ? item.image_url.trim()
        : undefined;
    const rawPrice = item.price_inr;
    const priceInr =
      rawPrice !== null &&
      rawPrice !== undefined &&
      Number.isFinite(Number(rawPrice)) &&
      Number(rawPrice) >= 0
        ? Math.round(Number(rawPrice))
        : null;

    cleaned.push({
      id,
      name,
      ...(colorHex ? { color_hex: colorHex } : {}),
      ...(imageUrl ? { image_url: imageUrl } : {}),
      ...(priceInr !== null ? { price_inr: priceInr } : {}),
    });
  }
  return cleaned;
}

function sanitizeModelPrintAspect(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0.1 || num > 10) return null;
  return Number(num.toFixed(4));
}

function normalizeProduct(raw: Product): Product {
  const cleanType =
    typeof raw.product_type === 'string' && raw.product_type.trim()
      ? raw.product_type.trim()
      : inferDefaultProductType(raw);
  const rawSubtype =
    typeof raw.product_subtype === 'string' ? raw.product_subtype.trim() : '';
  const hasSubtype =
    typeof raw.has_subtype === 'boolean'
      ? raw.has_subtype && rawSubtype.length > 0
      : rawSubtype.length > 0;
  const cleanVariants = sanitizeVariants(raw.variants);
  const rawVariantType =
    typeof raw.variant_type === 'string' ? raw.variant_type.trim() : '';
  const hasVariants =
    typeof raw.has_variants === 'boolean'
      ? raw.has_variants && cleanVariants.length > 0
      : cleanVariants.length > 0;

  return {
    id: raw.id,
    slug: raw.slug,
    title: raw.title,
    subtitle: raw.subtitle || '',
    description: raw.description || '',
    category: raw.category,
    product_type: cleanType,
    has_subtype: hasSubtype,
    product_subtype: hasSubtype ? rawSubtype : '',
    model_type: raw.model_type,
    model_url: typeof raw.model_url === 'string' ? raw.model_url.trim() : '',
    model_print_aspect: sanitizeModelPrintAspect(raw.model_print_aspect),
    is_3d_enabled:
      typeof raw.is_3d_enabled === 'boolean' ? raw.is_3d_enabled : true,
    has_variants: hasVariants,
    variant_type: hasVariants ? rawVariantType || 'Option' : '',
    variants: hasVariants ? cleanVariants : [],
    starting_price_inr: Math.max(0, Number(raw.starting_price_inr) || 0),
    dimensions: raw.dimensions || '',
    material_spec: raw.material_spec || '',
    finishes: Array.isArray(raw.finishes) ? raw.finishes : [],
    orientation: raw.orientation || 'object',
    tone: raw.tone || 'architectural',
    image_url: raw.image_url,
    gallery_urls: Array.isArray(raw.gallery_urls) ? raw.gallery_urls : [],
    is_featured: Boolean(raw.is_featured),
    is_published: raw.is_published ?? true,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
  };
}

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === 'PGRST205' ||
    err.code === '42P01' ||
    msg.includes('schema cache') ||
    msg.includes('does not exist')
  );
}

// Serializes local JSON file writes to prevent race conditions under concurrent telemetry pings.
let localWriteQueue: Promise<unknown> = Promise.resolve();

function withLocalLock<T>(task: () => Promise<T>): Promise<T> {
  const run = localWriteQueue.then(task, task);
  localWriteQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function getStorageMode(): 'supabase' | 'local' {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? 'supabase' : 'local';
}

function getSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function ensureLocalDb(): Promise<LocalDatabase> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return {
      products: Array.isArray(parsed.products)
        ? parsed.products.map((p) => normalizeProduct(p))
        : INITIAL_PRODUCTS.map((p) => normalizeProduct(p)),
      events: Array.isArray(parsed.events) ? parsed.events : INITIAL_EVENTS,
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : INITIAL_INQUIRIES,
      settings: parsed.settings
        ? { ...INITIAL_SETTINGS, ...parsed.settings }
        : INITIAL_SETTINGS,
    };
  } catch {
    const seeded: LocalDatabase = {
      products: INITIAL_PRODUCTS,
      events: INITIAL_EVENTS,
      inquiries: INITIAL_INQUIRIES,
      settings: INITIAL_SETTINGS,
    };
    await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
    await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
}

async function writeLocalDb(db: LocalDatabase): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  const tempPath = `${LOCAL_DB_PATH}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tempPath, LOCAL_DB_PATH);
}

function aggregateAnalytics(
  products: Product[],
  events: ProductEvent[],
  inquiries: Inquiry[],
  storageMode: 'supabase' | 'local',
): AnalyticsOverview {
  const byProduct = new Map<
    string,
    {
      views: number;
      sessions: Set<string>;
      lingerSeconds: number;
      whatsappClicks: number;
      callClicks: number;
      inquiriesCount: number;
      lastVisitedAt: string | null;
    }
  >();

  for (const product of products) {
    byProduct.set(product.id, {
      views: 0,
      sessions: new Set<string>(),
      lingerSeconds: 0,
      whatsappClicks: 0,
      callClicks: 0,
      inquiriesCount: 0,
      lastVisitedAt: null,
    });
  }

  for (const event of events) {
    const bucket = byProduct.get(event.product_id);
    if (!bucket) continue;

    if (event.session_id) {
      bucket.sessions.add(event.session_id);
    }
    if (!bucket.lastVisitedAt || event.created_at > bucket.lastVisitedAt) {
      bucket.lastVisitedAt = event.created_at;
    }

    switch (event.event_type) {
      case 'view':
        bucket.views += 1;
        break;
      case 'linger':
        bucket.lingerSeconds += Math.max(0, Number(event.duration_seconds) || 0);
        break;
      case 'whatsapp_click':
        bucket.whatsappClicks += 1;
        break;
      case 'call_click':
        bucket.callClicks += 1;
        break;
      case 'inquiry_submit':
        bucket.inquiriesCount += 1;
        break;
    }
  }

  const productMetrics: ProductAnalyticsItem[] = products.map((product) => {
    const stats = byProduct.get(product.id)!;
    const views = stats.views;
    const denominator = views > 0 ? views : Math.max(1, stats.sessions.size);
    const avgLingerSeconds =
      stats.lingerSeconds > 0 ? Math.round(stats.lingerSeconds / denominator) : 0;
    const contactClicks =
      stats.whatsappClicks + stats.callClicks + stats.inquiriesCount;

    return {
      product_id: product.id,
      title: product.title,
      slug: product.slug,
      category: product.category,
      product_type: product.product_type,
      product_subtype: product.has_subtype ? product.product_subtype : '',
      model_type: product.model_type,
      image_url: product.image_url,
      is_published: product.is_published,
      views,
      unique_sessions: stats.sessions.size,
      total_linger_seconds: stats.lingerSeconds,
      avg_linger_seconds: avgLingerSeconds,
      whatsapp_clicks: stats.whatsappClicks,
      call_clicks: stats.callClicks,
      inquiries_count: stats.inquiriesCount,
      contact_clicks: contactClicks,
      last_visited_at: stats.lastVisitedAt,
    };
  });

  productMetrics.sort((a, b) => {
    if (b.views !== a.views) return b.views - a.views;
    return b.avg_linger_seconds - a.avg_linger_seconds;
  });

  const totalViews = productMetrics.reduce((acc, item) => acc + item.views, 0);
  const totalLinger = productMetrics.reduce(
    (acc, item) => acc + item.total_linger_seconds,
    0,
  );
  const totalContactClicks = productMetrics.reduce(
    (acc, item) => acc + item.contact_clicks,
    0,
  );

  return {
    total_views: totalViews,
    total_linger_seconds: totalLinger,
    avg_linger_seconds: totalViews > 0 ? Math.round(totalLinger / totalViews) : 0,
    total_contact_clicks: totalContactClicks,
    published_products: products.filter((p) => p.is_published).length,
    total_products: products.length,
    new_inquiries: inquiries.filter((inq) => inq.status === 'new').length,
    storage_mode: storageMode,
    products: productMetrics,
  };
}

export async function getProducts(options?: {
  includeUnpublished?: boolean;
}): Promise<Product[]> {
  const includeUnpublished = options?.includeUnpublished ?? false;
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    let query = supabase
      .from('products')
      .select('*')
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });
    if (!includeUnpublished) {
      query = query.eq('is_published', true);
    }
    const { data, error } = await query;
    if (error) {
      if (isMissingTableError(error)) {
        const list = includeUnpublished
          ? [...INITIAL_PRODUCTS]
          : INITIAL_PRODUCTS.filter((p) => p.is_published);
        return list.map((p) => normalizeProduct(p));
      }
      throw new Error(`Supabase getProducts error: ${error.message}`);
    }
    return ((data ?? []) as Product[]).map((p) => normalizeProduct(p));
  }

  const db = await ensureLocalDb();
  const filtered = includeUnpublished
    ? db.products
    : db.products.filter((p) => p.is_published);
  return [...filtered].sort((a, b) => {
    if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
    return b.created_at.localeCompare(a.created_at);
  });
}

export async function getProductBySlug(
  slug: string,
  options?: { includeUnpublished?: boolean },
): Promise<Product | null> {
  const includeUnpublished = options?.includeUnpublished ?? false;
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    let query = supabase.from('products').select('*').eq('slug', slug);
    if (!includeUnpublished) {
      query = query.eq('is_published', true);
    }
    const { data, error } = await query.maybeSingle();
    if (error) {
      if (isMissingTableError(error)) {
        const match = INITIAL_PRODUCTS.find(
          (p) => p.slug === slug && (includeUnpublished || p.is_published),
        );
        return match ? normalizeProduct(match) : null;
      }
      throw new Error(`Supabase getProductBySlug error: ${error.message}`);
    }
    return data ? normalizeProduct(data as Product) : null;
  }

  const db = await ensureLocalDb();
  const match = db.products.find(
    (p) => p.slug === slug && (includeUnpublished || p.is_published),
  );
  return match ?? null;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const now = new Date().toISOString();
  const baseSlug = slugify(input.slug || input.title) || `product-${Date.now()}`;
  const cleanProductType =
    (input.product_type ?? '').trim() ||
    inferDefaultProductType({
      model_type: input.model_type,
      slug: baseSlug,
      title: input.title,
    });
  const hasSubtype = Boolean(input.has_subtype);
  const cleanSubtype = hasSubtype ? (input.product_subtype ?? '').trim() : '';
  if (hasSubtype && !cleanSubtype) {
    throw new ProductValidationError(
      'Please enter or select a Sub-type when the Sub-type toggle is enabled.',
    );
  }

  const cleanModelUrl =
    typeof input.model_url === 'string' ? input.model_url.trim() : '';
  const cleanPrintAspect = sanitizeModelPrintAspect(input.model_print_aspect);
  const is3DEnabled =
    typeof input.is_3d_enabled === 'boolean' ? input.is_3d_enabled : true;

  const hasVariants = Boolean(input.has_variants);
  const cleanVariantType = hasVariants
    ? (input.variant_type ?? '').trim() || 'Color'
    : '';
  const cleanVariants = hasVariants ? sanitizeVariants(input.variants) : [];
  if (hasVariants && cleanVariants.length === 0) {
    throw new ProductValidationError(
      'Please add at least one variant option when the Variants toggle is enabled.',
    );
  }

  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const { data: existing } = await supabase
      .from('products')
      .select('id')
      .eq('slug', baseSlug)
      .maybeSingle();
    const finalSlug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const { data, error } = await supabase
      .from('products')
      .insert({
        slug: finalSlug,
        title: input.title.trim(),
        subtitle: input.subtitle.trim(),
        description: input.description.trim(),
        category: input.category,
        product_type: cleanProductType,
        has_subtype: hasSubtype,
        product_subtype: cleanSubtype,
        model_type: input.model_type,
        model_url: cleanModelUrl,
        model_print_aspect: cleanPrintAspect,
        is_3d_enabled: is3DEnabled,
        has_variants: hasVariants,
        variant_type: cleanVariantType,
        variants: cleanVariants,
        starting_price_inr: Math.max(0, Number(input.starting_price_inr) || 0),
        dimensions: input.dimensions.trim(),
        material_spec: input.material_spec.trim(),
        finishes: input.finishes,
        orientation: input.orientation,
        tone: input.tone,
        image_url: input.image_url.trim(),
        gallery_urls:
          input.gallery_urls.length > 0
            ? input.gallery_urls
            : [input.image_url.trim()],
        is_featured: input.is_featured,
        is_published: input.is_published,
        created_at: now,
        updated_at: now,
      })
      .select('*')
      .single();
    if (error) {
      if (isMissingColumnError(error)) {
        throw new Error(
          'Supabase products table needs the latest columns. Run the updated supabase/schema.sql in Supabase SQL Editor and retry.',
        );
      }
      throw new Error(`Supabase createProduct error: ${error.message}`);
    }
    return normalizeProduct(data as Product);
  }

  return withLocalLock(async () => {
    const db = await ensureLocalDb();
    const slugTaken = db.products.some((p) => p.slug === baseSlug);
    const finalSlug = slugTaken ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const created: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      slug: finalSlug,
      title: input.title.trim(),
      subtitle: input.subtitle.trim(),
      description: input.description.trim(),
      category: input.category,
      product_type: cleanProductType,
      has_subtype: hasSubtype,
      product_subtype: cleanSubtype,
      model_type: input.model_type,
      model_url: cleanModelUrl,
      model_print_aspect: cleanPrintAspect,
      is_3d_enabled: is3DEnabled,
      has_variants: hasVariants,
      variant_type: cleanVariantType,
      variants: cleanVariants,
      starting_price_inr: Math.max(0, Number(input.starting_price_inr) || 0),
      dimensions: input.dimensions.trim(),
      material_spec: input.material_spec.trim(),
      finishes: input.finishes,
      orientation: input.orientation,
      tone: input.tone,
      image_url: input.image_url.trim(),
      gallery_urls:
        input.gallery_urls.length > 0
          ? input.gallery_urls
          : [input.image_url.trim()],
      is_featured: input.is_featured,
      is_published: input.is_published,
      created_at: now,
      updated_at: now,
    };

    db.products.unshift(created);
    await writeLocalDb(db);
    return normalizeProduct(created);
  });
}

export async function updateProduct(
  id: string,
  input: Partial<ProductInput>,
): Promise<Product | null> {
  const now = new Date().toISOString();

  if (input.has_subtype === true && !(input.product_subtype ?? '').trim()) {
    throw new ProductValidationError(
      'Please enter or select a Sub-type when the Sub-type toggle is enabled.',
    );
  }

  if (input.has_variants === true) {
    const nextVariants = sanitizeVariants(input.variants);
    if (nextVariants.length === 0) {
      throw new ProductValidationError(
        'Please add at least one variant option when the Variants toggle is enabled.',
      );
    }
  }

  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const patch: Record<string, unknown> = { updated_at: now };
    if (input.slug) patch.slug = slugify(input.slug);
    if (input.title !== undefined) patch.title = input.title.trim();
    if (input.subtitle !== undefined) patch.subtitle = input.subtitle.trim();
    if (input.description !== undefined) patch.description = input.description.trim();
    if (input.category !== undefined) patch.category = input.category;
    if (input.product_type !== undefined) {
      const cleaned = input.product_type.trim();
      if (cleaned) patch.product_type = cleaned;
    }
    if (input.has_subtype !== undefined) {
      patch.has_subtype = Boolean(input.has_subtype);
      patch.product_subtype = input.has_subtype
        ? (input.product_subtype ?? '').trim()
        : '';
    } else if (input.product_subtype !== undefined) {
      patch.product_subtype = input.product_subtype.trim();
    }
    if (input.model_type !== undefined) patch.model_type = input.model_type;
    if (input.model_url !== undefined) {
      patch.model_url = input.model_url.trim();
    }
    if (input.model_print_aspect !== undefined) {
      patch.model_print_aspect = sanitizeModelPrintAspect(
        input.model_print_aspect,
      );
    }
    if (input.is_3d_enabled !== undefined) {
      patch.is_3d_enabled = Boolean(input.is_3d_enabled);
    }
    if (input.has_variants !== undefined) {
      patch.has_variants = Boolean(input.has_variants);
      if (input.has_variants) {
        patch.variant_type = (input.variant_type ?? '').trim() || 'Color';
        patch.variants = sanitizeVariants(input.variants);
      } else {
        patch.variant_type = '';
        patch.variants = [];
      }
    } else {
      if (input.variant_type !== undefined) {
        patch.variant_type = input.variant_type.trim();
      }
      if (input.variants !== undefined) {
        patch.variants = sanitizeVariants(input.variants);
      }
    }
    if (input.starting_price_inr !== undefined) {
      patch.starting_price_inr = Math.max(0, Number(input.starting_price_inr) || 0);
    }
    if (input.dimensions !== undefined) patch.dimensions = input.dimensions.trim();
    if (input.material_spec !== undefined) {
      patch.material_spec = input.material_spec.trim();
    }
    if (input.finishes !== undefined) patch.finishes = input.finishes;
    if (input.orientation !== undefined) patch.orientation = input.orientation;
    if (input.tone !== undefined) patch.tone = input.tone;
    if (input.image_url !== undefined) patch.image_url = input.image_url.trim();
    if (input.gallery_urls !== undefined) {
      patch.gallery_urls = input.gallery_urls;
    }
    if (input.is_featured !== undefined) {
      patch.is_featured = Boolean(input.is_featured);
    }
    if (input.is_published !== undefined) {
      patch.is_published = Boolean(input.is_published);
    }

    const { data, error } = await supabase
      .from('products')
      .update(patch)
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) {
      if (isMissingColumnError(error)) {
        throw new Error(
          'Supabase products table needs the latest columns. Run the updated supabase/schema.sql in Supabase SQL Editor and retry.',
        );
      }
      throw new Error(`Supabase updateProduct error: ${error.message}`);
    }
    return data ? normalizeProduct(data as Product) : null;
  }

  return withLocalLock(async () => {
    const db = await ensureLocalDb();
    const index = db.products.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const existing = normalizeProduct(db.products[index]);
    const nextSlug = input.slug ? slugify(input.slug) : existing.slug;
    const nextImage =
      input.image_url !== undefined ? input.image_url.trim() : existing.image_url;
    const nextGallery =
      input.gallery_urls !== undefined
        ? input.gallery_urls.length > 0
          ? input.gallery_urls
          : [nextImage]
        : existing.gallery_urls;
    const nextModelType = input.model_type ?? existing.model_type;
    const nextTitle =
      input.title !== undefined ? input.title.trim() : existing.title;
    const nextProductType =
      input.product_type !== undefined
        ? input.product_type.trim() ||
          inferDefaultProductType({
            model_type: nextModelType,
            slug: nextSlug,
            title: nextTitle,
          })
        : existing.product_type;

    const nextHasSubtype =
      input.has_subtype !== undefined
        ? Boolean(input.has_subtype)
        : existing.has_subtype;
    const nextSubtype = nextHasSubtype
      ? (input.product_subtype ?? existing.product_subtype).trim()
      : '';

    const nextHasVariants =
      input.has_variants !== undefined
        ? Boolean(input.has_variants)
        : existing.has_variants;
    const nextVariantType = nextHasVariants
      ? (input.variant_type ?? existing.variant_type).trim() || 'Color'
      : '';
    const nextVariants = nextHasVariants
      ? input.variants !== undefined
        ? sanitizeVariants(input.variants)
        : existing.variants
      : [];

    const updated: Product = {
      ...existing,
      ...(input.subtitle !== undefined ? { subtitle: input.subtitle.trim() } : {}),
      ...(input.description !== undefined
        ? { description: input.description.trim() }
        : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.dimensions !== undefined
        ? { dimensions: input.dimensions.trim() }
        : {}),
      ...(input.material_spec !== undefined
        ? { material_spec: input.material_spec.trim() }
        : {}),
      ...(input.finishes !== undefined ? { finishes: input.finishes } : {}),
      ...(input.orientation !== undefined ? { orientation: input.orientation } : {}),
      ...(input.tone !== undefined ? { tone: input.tone } : {}),
      ...(input.is_featured !== undefined
        ? { is_featured: Boolean(input.is_featured) }
        : {}),
      ...(input.is_published !== undefined
        ? { is_published: Boolean(input.is_published) }
        : {}),
      title: nextTitle,
      slug: nextSlug || existing.slug,
      product_type: nextProductType,
      has_subtype: nextHasSubtype,
      product_subtype: nextSubtype,
      model_type: nextModelType,
      model_url:
        input.model_url !== undefined
          ? input.model_url.trim()
          : (existing.model_url ?? ''),
      model_print_aspect:
        input.model_print_aspect !== undefined
          ? sanitizeModelPrintAspect(input.model_print_aspect)
          : (existing.model_print_aspect ?? null),
      is_3d_enabled:
        input.is_3d_enabled !== undefined
          ? Boolean(input.is_3d_enabled)
          : existing.is_3d_enabled,
      has_variants: nextHasVariants,
      variant_type: nextVariantType,
      variants: nextVariants,
      image_url: nextImage,
      gallery_urls: nextGallery,
      starting_price_inr:
        input.starting_price_inr !== undefined
          ? Math.max(0, Number(input.starting_price_inr) || 0)
          : existing.starting_price_inr,
      updated_at: now,
    };

    db.products[index] = updated;
    await writeLocalDb(db);
    return normalizeProduct(updated);
  });
}

export async function deleteProduct(id: string): Promise<boolean> {
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw new Error(`Supabase deleteProduct error: ${error.message}`);
    return true;
  }

  return withLocalLock(async () => {
    const db = await ensureLocalDb();
    const before = db.products.length;
    db.products = db.products.filter((p) => p.id !== id);
    if (db.products.length === before) return false;
    db.events = db.events.filter((e) => e.product_id !== id);
    await writeLocalDb(db);
    return true;
  });
}

export async function recordProductEvent(payload: {
  product_id: string;
  session_id: string;
  event_type: ProductEventType;
  duration_seconds?: number;
}): Promise<void> {
  const safeDuration = Math.min(
    3600,
    Math.max(0, Math.round(payload.duration_seconds ?? 0)),
  );
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const { error } = await supabase.from('product_events').insert({
      product_id: payload.product_id,
      session_id: payload.session_id,
      event_type: payload.event_type,
      duration_seconds: safeDuration,
      created_at: now,
    });
    if (error) {
      if (isMissingTableError(error)) return;
      throw new Error(`Supabase telemetry error: ${error.message}`);
    }
    return;
  }

  await withLocalLock(async () => {
    const db = await ensureLocalDb();
    const exists = db.products.some((p) => p.id === payload.product_id);
    if (!exists) return;

    const event: ProductEvent = {
      id: `evt-${crypto.randomUUID().slice(0, 8)}`,
      product_id: payload.product_id,
      session_id: payload.session_id,
      event_type: payload.event_type,
      duration_seconds: safeDuration,
      created_at: now,
    };
    db.events.push(event);
    await writeLocalDb(db);
  });
}

export async function getAnalyticsOverview(): Promise<AnalyticsOverview> {
  const mode = getStorageMode();
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const [productsRes, eventsRes, inquiriesRes] = await Promise.all([
      supabase.from('products').select('*'),
      supabase.from('product_events').select('*'),
      supabase.from('inquiries').select('*'),
    ]);
    if (
      isMissingTableError(productsRes.error) ||
      isMissingTableError(eventsRes.error) ||
      isMissingTableError(inquiriesRes.error)
    ) {
      const overview = aggregateAnalytics(
        INITIAL_PRODUCTS,
        [],
        [],
        mode,
      );
      return { ...overview, schema_pending: true };
    }
    if (productsRes.error) throw new Error(productsRes.error.message);
    if (eventsRes.error) throw new Error(eventsRes.error.message);
    if (inquiriesRes.error) throw new Error(inquiriesRes.error.message);

    const rawProducts = (productsRes.data ?? []) as Product[];
    const needsColumnMigration =
      rawProducts.length > 0 &&
      (!('has_subtype' in rawProducts[0]) || !('has_variants' in rawProducts[0]));
    const overview = aggregateAnalytics(
      rawProducts.map((p) => normalizeProduct(p)),
      (eventsRes.data ?? []) as ProductEvent[],
      (inquiriesRes.data ?? []) as Inquiry[],
      mode,
    );
    return needsColumnMigration ? { ...overview, schema_pending: true } : overview;
  }

  const db = await ensureLocalDb();
  return aggregateAnalytics(db.products, db.events, db.inquiries, mode);
}

export async function getInquiries(): Promise<Inquiry[]> {
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const { data, error } = await supabase
      .from('inquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      if (isMissingTableError(error)) return [];
      throw new Error(`Supabase getInquiries error: ${error.message}`);
    }
    return (data ?? []) as Inquiry[];
  }

  const db = await ensureLocalDb();
  return [...db.inquiries].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  );
}

export async function createInquiry(input: InquiryInput): Promise<Inquiry> {
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const { data, error } = await supabase
      .from('inquiries')
      .insert({
        product_id: input.product_id || null,
        product_title: input.product_title || null,
        customer_name: input.customer_name.trim(),
        customer_contact: input.customer_contact.trim(),
        preferred_finish: input.preferred_finish || null,
        message: input.message.trim(),
        status: 'new',
        created_at: now,
      })
      .select('*')
      .single();
    if (error) throw new Error(`Supabase createInquiry error: ${error.message}`);
    return data as Inquiry;
  }

  return withLocalLock(async () => {
    const db = await ensureLocalDb();
    const inquiry: Inquiry = {
      id: `inq-${crypto.randomUUID().slice(0, 8)}`,
      product_id: input.product_id || null,
      product_title: input.product_title || null,
      customer_name: input.customer_name.trim(),
      customer_contact: input.customer_contact.trim(),
      preferred_finish: input.preferred_finish || null,
      message: input.message.trim(),
      status: 'new',
      created_at: now,
    };
    db.inquiries.unshift(inquiry);
    await writeLocalDb(db);
    return inquiry;
  });
}

export async function updateInquiryStatus(
  id: string,
  status: InquiryStatus,
): Promise<Inquiry | null> {
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const { data, error } = await supabase
      .from('inquiries')
      .update({ status })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw new Error(`Supabase updateInquiryStatus error: ${error.message}`);
    return (data as Inquiry | null) ?? null;
  }

  return withLocalLock(async () => {
    const db = await ensureLocalDb();
    const index = db.inquiries.findIndex((i) => i.id === id);
    if (index === -1) return null;
    db.inquiries[index] = { ...db.inquiries[index], status };
    await writeLocalDb(db);
    return db.inquiries[index];
  });
}

export async function getStudioSettings(): Promise<StudioSettings> {
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const { data, error } = await supabase
      .from('studio_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();
    if (error) {
      if (isMissingTableError(error)) return INITIAL_SETTINGS;
      throw new Error(`Supabase getStudioSettings error: ${error.message}`);
    }
    if (data) {
      return { ...INITIAL_SETTINGS, ...(data as Partial<StudioSettings>) };
    }
    return INITIAL_SETTINGS;
  }

  const db = await ensureLocalDb();
  return db.settings;
}

export async function updateStudioSettings(
  input: Partial<StudioSettings>,
): Promise<StudioSettings> {
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const current = await getStudioSettings();
    const merged: StudioSettings = {
      ...current,
      ...input,
      id: 'default',
      updated_at: now,
    };
    const { data, error } = await supabase
      .from('studio_settings')
      .upsert(merged)
      .select('*')
      .single();
    if (error) throw new Error(`Supabase updateStudioSettings error: ${error.message}`);
    return data as StudioSettings;
  }

  return withLocalLock(async () => {
    const db = await ensureLocalDb();
    db.settings = {
      ...db.settings,
      ...input,
      id: 'default',
      updated_at: now,
    };
    await writeLocalDb(db);
    return db.settings;
  });
}

export async function uploadMediaAsset(file: File): Promise<{ url: string }> {
  const allowedExtensions = ['png', 'jpg', 'jpeg', 'webp', 'avif', 'glb'];
  const rawExt = file.name.split('.').pop()?.toLowerCase() || 'png';
  const isGlb = rawExt === 'glb' || file.type === 'model/gltf-binary';
  const ext = isGlb ? 'glb' : allowedExtensions.includes(rawExt) ? rawExt : 'png';
  const safeBase = slugify(file.name.replace(/\.[^/.]+$/, '')) || 'asset';
  const filename = `${Date.now()}-${safeBase}.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'motif-assets';
    const contentType = isGlb
      ? 'model/gltf-binary'
      : file.type || 'image/png';
    const { error } = await supabase.storage
      .from(bucket)
      .upload(filename, buffer, {
        contentType,
        upsert: false,
      });
    if (error) throw new Error(`Supabase upload failed: ${error.message}`);

    const { data } = supabase.storage.from(bucket).getPublicUrl(filename);
    return { url: data.publicUrl };
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_UPLOADS_DIR, filename), buffer);
  return { url: `/uploads/${filename}` };
}
