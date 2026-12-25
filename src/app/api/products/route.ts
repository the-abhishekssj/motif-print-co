import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth/adminSession';
import {
  createProduct,
  getProducts,
  ProductValidationError,
} from '@/lib/data/repository';
import type { ProductInput } from '@/lib/data/types';

export async function GET(request: NextRequest) {
  try {
    const scope = request.nextUrl.searchParams.get('scope');
    const includeUnpublished =
      scope === 'admin' && (await isAdminAuthenticated());
    const products = await getProducts({ includeUnpublished });
    return NextResponse.json({ products });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to load products' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as Partial<ProductInput>;
    if (!body.title?.trim() || !body.image_url?.trim()) {
      return NextResponse.json(
        { error: 'Title and placeholder image URL are required.' },
        { status: 400 },
      );
    }

    const created = await createProduct({
      slug: body.slug,
      title: body.title,
      subtitle: body.subtitle || '',
      description: body.description || '',
      category: body.category || 'prints-frames',
      product_type: body.product_type,
      has_subtype: Boolean(body.has_subtype),
      product_subtype: body.product_subtype || '',
      model_type: body.model_type || 'framed-print',
      model_url: typeof body.model_url === 'string' ? body.model_url : '',
      model_print_aspect:
        body.model_print_aspect !== null &&
        body.model_print_aspect !== undefined &&
        Number.isFinite(Number(body.model_print_aspect))
          ? Number(body.model_print_aspect)
          : null,
      is_3d_enabled:
        typeof body.is_3d_enabled === 'boolean' ? body.is_3d_enabled : true,
      has_variants: Boolean(body.has_variants),
      variant_type: body.variant_type || '',
      variants: Array.isArray(body.variants) ? body.variants : [],
      starting_price_inr: Number(body.starting_price_inr) || 0,
      dimensions: body.dimensions || '',
      material_spec: body.material_spec || '',
      finishes: Array.isArray(body.finishes) ? body.finishes : [],
      orientation: body.orientation || 'object',
      tone: body.tone || 'architectural',
      image_url: body.image_url,
      gallery_urls: Array.isArray(body.gallery_urls)
        ? body.gallery_urls
        : [body.image_url],
      is_featured: Boolean(body.is_featured),
      is_published: body.is_published ?? true,
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    const status = error instanceof ProductValidationError ? 400 : 500;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create product' },
      { status },
    );
  }
}
