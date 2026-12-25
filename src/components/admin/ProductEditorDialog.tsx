'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import Image from 'next/image';
import { Plus, Trash2, Upload } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type {
  ModelType,
  Product,
  ProductCategory,
  ProductInput,
  ProductOrientation,
  ProductTone,
  ProductVariant,
} from '@/lib/data/types';
import {
  BUILT_IN_3D_MODELS,
  CATEGORY_LABELS,
  collectProductTypes,
  collectSubtypesForType,
  DEFAULT_VARIANT_TYPES,
  MODEL_TYPE_LABELS,
  ORIENTATION_LABELS,
  TONE_LABELS,
} from '@/lib/theme/tokens';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input, Label, Textarea } from '@/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { ColorPickerField } from '@/components/admin/ColorPickerField';

interface ProductEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingProduct: Product | null;
  allProducts: Product[];
  onSave: (input: ProductInput, existingId?: string) => Promise<Product>;
  onUploadImage: (file: File) => Promise<string>;
}

const CUSTOM_OPTION_VALUE = '__custom__';

const DEFAULT_FORM: ProductInput = {
  title: '',
  subtitle: '',
  description: '',
  category: 'drinkware',
  product_type: 'Mugs',
  has_subtype: false,
  product_subtype: '',
  model_type: 'mug',
  model_url: '/models/mug.glb',
  model_print_aspect: 2.4955,
  is_3d_enabled: true,
  has_variants: false,
  variant_type: 'Color',
  variants: [],
  starting_price_inr: 699,
  dimensions: '',
  material_spec: '',
  finishes: [],
  orientation: 'object',
  tone: 'architectural',
  image_url: '',
  gallery_urls: [],
  is_featured: false,
  is_published: true,
};

function makeVariantId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `var-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `var-${Math.random().toString(36).slice(2, 10)}`;
}

function inferCategoryFromProductType(typeLabel: string): ProductCategory | null {
  const normalized = typeLabel.toLowerCase();
  if (
    normalized.includes('mug') ||
    normalized.includes('jar') ||
    normalized.includes('bottle') ||
    normalized.includes('flask') ||
    normalized.includes('tumbler') ||
    normalized.includes('drink')
  ) {
    return 'drinkware';
  }
  if (
    normalized.includes('frame') ||
    normalized.includes('canvas') ||
    normalized.includes('print')
  ) {
    return 'prints-frames';
  }
  if (
    normalized.includes('tote') ||
    normalized.includes('shirt') ||
    normalized.includes('tee')
  ) {
    return 'apparel-carry';
  }
  if (
    normalized.includes('keychain') ||
    normalized.includes('acrylic') ||
    normalized.includes('stone')
  ) {
    return 'desk-objects';
  }
  return null;
}

type MobileEditorSection = 'basics' | 'structure' | 'media';

/**
 * Designer-friendly CMS modal supporting 3-level catalog creation inside each product:
 * Product Type -> optional Sub-type toggle -> Show in 3D boolean -> optional Variants toggle
 * (e.g., Mugs -> Heart Handle -> Colors with optional photos and per-variant pricing).
 * Uses a full-viewport 3-section sheet on mobile (< md) and a centered gallery modal on desktop.
 */
export function ProductEditorDialog({
  open,
  onOpenChange,
  editingProduct,
  allProducts,
  onSave,
  onUploadImage,
}: ProductEditorDialogProps) {
  const [form, setForm] = useState<ProductInput>(DEFAULT_FORM);
  const [mobileSection, setMobileSection] =
    useState<MobileEditorSection>('basics');
  const [finishesText, setFinishesText] = useState('');
  const [galleryText, setGalleryText] = useState('');
  const [customTypeMode, setCustomTypeMode] = useState(false);
  const [customSubtypeMode, setCustomSubtypeMode] = useState(false);
  const [customVariantTypeMode, setCustomVariantTypeMode] = useState(false);
  const [customModelMode, setCustomModelMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingModel, setUploadingModel] = useState(false);
  const [uploadingVariantId, setUploadingVariantId] = useState<string | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const modelFileRef = useRef<HTMLInputElement>(null);
  const variantFileInputRef = useRef<HTMLInputElement>(null);
  const pendingVariantIdRef = useRef<string | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement>(null);

  const availableProductTypes = useMemo(
    () => collectProductTypes(allProducts, true),
    [allProducts],
  );

  const availableSubtypes = useMemo(
    () => collectSubtypesForType(allProducts, form.product_type || '', true),
    [allProducts, form.product_type],
  );

  const availableVariantTypes = useMemo(() => {
    const seen = new Map<string, string>();
    for (const preset of DEFAULT_VARIANT_TYPES) {
      seen.set(preset.toLowerCase(), preset);
    }
    for (const product of allProducts) {
      const vt = product.variant_type.trim();
      if (vt && !seen.has(vt.toLowerCase())) {
        seen.set(vt.toLowerCase(), vt);
      }
    }
    return Array.from(seen.values());
  }, [allProducts]);

  useEffect(() => {
    if (editingProduct) {
      setForm({
        slug: editingProduct.slug,
        title: editingProduct.title,
        subtitle: editingProduct.subtitle,
        description: editingProduct.description,
        category: editingProduct.category,
        product_type: editingProduct.product_type,
        has_subtype: editingProduct.has_subtype,
        product_subtype: editingProduct.product_subtype,
        model_type: editingProduct.model_type,
        model_url: editingProduct.model_url || '',
        model_print_aspect: editingProduct.model_print_aspect ?? null,
        is_3d_enabled: editingProduct.is_3d_enabled,
        has_variants: editingProduct.has_variants,
        variant_type: editingProduct.variant_type || 'Color',
        variants: editingProduct.variants.map((v) => ({ ...v })),
        starting_price_inr: editingProduct.starting_price_inr,
        dimensions: editingProduct.dimensions,
        material_spec: editingProduct.material_spec,
        finishes: editingProduct.finishes,
        orientation: editingProduct.orientation,
        tone: editingProduct.tone,
        image_url: editingProduct.image_url,
        gallery_urls: editingProduct.gallery_urls,
        is_featured: editingProduct.is_featured,
        is_published: editingProduct.is_published,
      });
      setFinishesText(editingProduct.finishes.join(', '));
      setGalleryText(editingProduct.gallery_urls.join('\n'));
    } else {
      setForm(DEFAULT_FORM);
      setFinishesText(DEFAULT_FORM.finishes.join(', '));
      setGalleryText(DEFAULT_FORM.gallery_urls.join('\n'));
    }
    setCustomTypeMode(false);
    setCustomSubtypeMode(false);
    setCustomVariantTypeMode(false);
    setMobileSection('basics');
    const savedModelUrl = editingProduct?.model_url?.trim() || '';
    const isBuiltInUrl = BUILT_IN_3D_MODELS.some((m) => m.url === savedModelUrl);
    setCustomModelMode(Boolean(savedModelUrl && !isBuiltInUrl));
    setError(null);
  }, [editingProduct, open]);

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await onUploadImage(file);
      setForm((prev) => ({ ...prev, image_url: url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleModelUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingModel(true);
    setError(null);
    try {
      const url = await onUploadImage(file);
      setCustomModelMode(true);
      setForm((prev) => ({
        ...prev,
        is_3d_enabled: true,
        model_url: url,
        model_print_aspect: prev.model_print_aspect ?? 2.4955,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : '3D model upload failed.');
    } finally {
      setUploadingModel(false);
      if (modelFileRef.current) modelFileRef.current.value = '';
    }
  }

  function handleModelPresetChange(value: string) {
    if (value === CUSTOM_OPTION_VALUE) {
      setCustomModelMode(true);
      setForm((prev) => ({
        ...prev,
        model_url: BUILT_IN_3D_MODELS.some((m) => m.url === prev.model_url)
          ? ''
          : (prev.model_url ?? ''),
      }));
      return;
    }

    const builtIn = BUILT_IN_3D_MODELS.find((m) => m.url === value);
    if (builtIn) {
      setCustomModelMode(false);
      setForm((prev) => ({
        ...prev,
        model_type: builtIn.modelType,
        model_url: builtIn.url,
        model_print_aspect: builtIn.printAspect,
      }));
      return;
    }

    // Procedural fallback shape selected (key format: "shape:<modelType>")
    if (value.startsWith('shape:')) {
      const nextShape = value.slice(6) as ModelType;
      setCustomModelMode(false);
      setForm((prev) => ({
        ...prev,
        model_type: nextShape,
        model_url: '',
        model_print_aspect: null,
      }));
    }
  }

  async function handleVariantFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const targetVariantId = pendingVariantIdRef.current;
    if (!file || !targetVariantId) return;
    setUploadingVariantId(targetVariantId);
    setError(null);
    try {
      const url = await onUploadImage(file);
      updateVariantRow(targetVariantId, { image_url: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Variant upload failed.');
    } finally {
      setUploadingVariantId(null);
      pendingVariantIdRef.current = null;
      if (variantFileInputRef.current) variantFileInputRef.current.value = '';
    }
  }

  function handleProductTypeSelect(value: string) {
    if (value === CUSTOM_OPTION_VALUE) {
      setCustomTypeMode(true);
      setForm((prev) => ({ ...prev, product_type: '' }));
      return;
    }
    setCustomTypeMode(false);
    const suggestedCategory = inferCategoryFromProductType(value);
    const nextSubtypes = collectSubtypesForType(allProducts, value, true);
    setForm((prev) => ({
      ...prev,
      product_type: value,
      product_subtype: prev.has_subtype ? nextSubtypes[0] || '' : '',
      ...(suggestedCategory && !editingProduct
        ? { category: suggestedCategory }
        : {}),
    }));
    setCustomSubtypeMode(nextSubtypes.length === 0);
  }

  function handleToggleSubtype(enabled: boolean) {
    if (!enabled) {
      setCustomSubtypeMode(false);
      setForm((prev) => ({
        ...prev,
        has_subtype: false,
        product_subtype: '',
      }));
      return;
    }

    const existingOrPreset =
      form.product_subtype?.trim() || availableSubtypes[0] || '';
    setCustomSubtypeMode(availableSubtypes.length === 0);
    setForm((prev) => ({
      ...prev,
      has_subtype: true,
      product_subtype: existingOrPreset,
    }));
  }

  function handleSubtypeSelect(value: string) {
    if (value === CUSTOM_OPTION_VALUE) {
      setCustomSubtypeMode(true);
      setForm((prev) => ({ ...prev, product_subtype: '' }));
      return;
    }
    setCustomSubtypeMode(false);
    setForm((prev) => ({ ...prev, product_subtype: value }));
  }

  function handleToggleVariants(enabled: boolean) {
    if (!enabled) {
      setCustomVariantTypeMode(false);
      setForm((prev) => ({ ...prev, has_variants: false }));
      return;
    }

    setForm((prev) => {
      const currentList = prev.variants ?? [];
      return {
        ...prev,
        has_variants: true,
        variant_type: (prev.variant_type ?? '').trim() || 'Color',
        variants:
          currentList.length > 0
            ? currentList
            : [{ id: makeVariantId(), name: '', image_url: '', price_inr: null }],
      };
    });
  }

  function handleVariantTypeSelect(value: string) {
    if (value === CUSTOM_OPTION_VALUE) {
      setCustomVariantTypeMode(true);
      setForm((prev) => ({ ...prev, variant_type: '' }));
      return;
    }
    setCustomVariantTypeMode(false);
    setForm((prev) => ({ ...prev, variant_type: value }));
  }

  function addVariantRow() {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...(prev.variants ?? []),
        { id: makeVariantId(), name: '', image_url: '', price_inr: null },
      ],
    }));
  }

  function updateVariantRow(
    variantId: string,
    patch: Partial<ProductVariant>,
  ) {
    setForm((prev) => ({
      ...prev,
      variants: (prev.variants ?? []).map((item) =>
        item.id === variantId ? { ...item, ...patch } : item,
      ),
    }));
  }

  function removeVariantRow(variantId: string) {
    setForm((prev) => ({
      ...prev,
      variants: (prev.variants ?? []).filter((item) => item.id !== variantId),
    }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const parsedFinishes = finishesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const parsedGallery = galleryText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const cleanTitle = form.title.trim();
      if (!cleanTitle) {
        setMobileSection('basics');
        throw new Error('Please enter a Product Name.');
      }

      const cleanType = (form.product_type ?? '').trim();
      if (!cleanType) {
        setMobileSection('basics');
        throw new Error('Please choose or enter a Product Type.');
      }

      const hasSubtype = Boolean(form.has_subtype);
      const cleanSubtype = hasSubtype ? (form.product_subtype ?? '').trim() : '';
      if (hasSubtype && !cleanSubtype) {
        setMobileSection('structure');
        throw new Error('Please choose or enter a Sub-type name.');
      }

      const hasVariants = Boolean(form.has_variants);
      const cleanVariantType = hasVariants
        ? (form.variant_type ?? '').trim() || 'Color'
        : '';
      const cleanVariants: ProductVariant[] = hasVariants
        ? (form.variants ?? [])
            .map((v) => ({
              id: v.id || makeVariantId(),
              name: v.name.trim(),
              ...(v.color_hex?.trim() ? { color_hex: v.color_hex.trim() } : {}),
              ...(v.image_url?.trim() ? { image_url: v.image_url.trim() } : {}),
              ...(v.price_inr !== null &&
              v.price_inr !== undefined &&
              Number.isFinite(Number(v.price_inr))
                ? { price_inr: Math.max(0, Math.round(Number(v.price_inr))) }
                : {}),
            }))
            .filter((v) => v.name.length > 0)
        : [];

      if (hasVariants && cleanVariants.length === 0) {
        setMobileSection('structure');
        throw new Error(
          'Please enter at least one variant option name (or turn off Variants).',
        );
      }

      const cleanImageUrl = form.image_url.trim();
      if (!cleanImageUrl) {
        setMobileSection('media');
        throw new Error('Please upload or enter a primary product photo URL.');
      }

      await onSave(
        {
          ...form,
          title: cleanTitle,
          image_url: cleanImageUrl,
          product_type: cleanType,
          has_subtype: hasSubtype,
          product_subtype: cleanSubtype,
          model_url: (form.model_url ?? '').trim(),
          model_print_aspect:
            form.model_print_aspect !== null &&
            form.model_print_aspect !== undefined &&
            Number.isFinite(Number(form.model_print_aspect)) &&
            Number(form.model_print_aspect) > 0
              ? Number(form.model_print_aspect)
              : null,
          is_3d_enabled: Boolean(form.is_3d_enabled),
          has_variants: hasVariants,
          variant_type: cleanVariantType,
          variants: cleanVariants,
          finishes: parsedFinishes,
          gallery_urls:
            parsedGallery.length > 0 ? parsedGallery : [cleanImageUrl],
        },
        editingProduct?.id,
      );
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  }

  const typeInList = availableProductTypes.some(
    (t) => t.toLowerCase() === (form.product_type ?? '').trim().toLowerCase(),
  );
  const showCustomTypeInput = customTypeMode || !typeInList;

  const subtypeInList =
    availableSubtypes.length > 0 &&
    availableSubtypes.some(
      (s) =>
        s.toLowerCase() === (form.product_subtype ?? '').trim().toLowerCase(),
    );
  const showCustomSubtypeInput =
    customSubtypeMode || availableSubtypes.length === 0 || !subtypeInList;

  const variantTypeInList = availableVariantTypes.some(
    (vt) => vt.toLowerCase() === (form.variant_type ?? '').trim().toLowerCase(),
  );
  const showCustomVariantTypeInput =
    customVariantTypeMode || !variantTypeInList;

  const matchedBuiltInModel = BUILT_IN_3D_MODELS.find(
    (m) => m.url === (form.model_url ?? '').trim(),
  );
  const selectedModelValue = customModelMode
    ? CUSTOM_OPTION_VALUE
    : matchedBuiltInModel
      ? matchedBuiltInModel.url
      : form.model_url?.trim()
        ? CUSTOM_OPTION_VALUE
        : `shape:${form.model_type}`;

  const hierarchyPath = [
    (form.product_type ?? '').trim() || 'Product',
    form.has_subtype && (form.product_subtype ?? '').trim()
      ? (form.product_subtype ?? '').trim()
      : null,
    form.has_variants
      ? (form.variant_type ?? '').trim() || 'Variants'
      : null,
  ].filter((part): part is string => Boolean(part));

  const mobileSections: Array<{
    id: MobileEditorSection;
    label: string;
    badge?: string;
  }> = [
    { id: 'basics', label: 'Basics' },
    {
      id: 'structure',
      label: '3D & Variants',
      badge:
        form.has_variants && (form.variants?.length ?? 0) > 0
          ? String(form.variants?.length)
          : form.is_3d_enabled
            ? '3D'
            : undefined,
    },
    { id: 'media', label: 'Media & Specs' },
  ];

  function selectMobileSection(section: MobileEditorSection) {
    setMobileSection(section);
    scrollBodyRef.current?.scrollTo({ top: 0 });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent mobileSheet className="md:max-w-3xl">
        {/* Pinned Header + Mobile Segmented Switcher */}
        <div className="shrink-0 border-b border-hairline bg-pure">
          <DialogHeader className="mb-0 border-b-0 px-4 py-4 pr-14 md:px-card md:py-5 md:pr-14">
            <DialogTitle>
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </DialogTitle>
            <DialogDescription className="hidden md:block">
              Choose a Product Type, optionally turn on Sub-type and Variants
              (e.g. Mugs → Heart Handle → Colors), and choose whether to render
              3D.
            </DialogDescription>
            <p className="mt-1 truncate text-xs text-ink-secondary md:hidden">
              {hierarchyPath.join(' → ')}
            </p>
          </DialogHeader>

          <div
            role="tablist"
            aria-label="Product editor sections"
            className="flex items-center justify-between gap-1 border-t border-hairline bg-paper px-4 py-2 md:hidden"
          >
            {mobileSections.map((sec) => {
              const active = mobileSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectMobileSection(sec.id)}
                  className={cn(
                    'flex items-center justify-center gap-1 whitespace-nowrap rounded-pill px-3 py-2 text-xs font-medium transition-colors',
                    active
                      ? 'bg-ink text-paper shadow-soft'
                      : 'text-ink-secondary hover:text-ink',
                  )}
                >
                  <span>{sec.label}</span>
                  {sec.badge ? (
                    <span
                      className={cn(
                        'rounded-pill px-1.5 py-0.5 text-badge leading-none',
                        active
                          ? 'bg-paper/20 text-paper'
                          : 'bg-surface text-ink-secondary',
                      )}
                    >
                      {sec.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* Hidden shared file inputs (always mounted outside mobile tabs) */}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          <input
            ref={modelFileRef}
            type="file"
            accept=".glb,model/gltf-binary"
            onChange={handleModelUpload}
            className="hidden"
          />
          <input
            ref={variantFileInputRef}
            type="file"
            accept="image/*"
            onChange={handleVariantFileUpload}
            className="hidden"
          />

          <div
            ref={scrollBodyRef}
            className="min-h-0 flex-1 space-y-6 overflow-y-auto overflow-x-hidden px-4 py-4 md:p-card"
          >
            {/* Section 1: Core Product Identity, Type & Pricing */}
            <div
              className={cn(
                'space-y-4',
                mobileSection === 'basics' ? 'block' : 'hidden md:block',
              )}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="prod-title">Product Name</Label>
                  <Input
                    id="prod-title"
                    placeholder="Heart Handle Ceramic Photo Mug"
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prod-subtitle">Short Subtitle</Label>
                  <Input
                    id="prod-subtitle"
                    placeholder="330ml Stoneware · Heart Cutout Handle"
                    value={form.subtitle}
                    onChange={(e) =>
                      setForm({ ...form, subtitle: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="prod-type-select">Product Type</Label>
                    {showCustomTypeInput ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomTypeMode(false);
                          setForm((prev) => ({
                            ...prev,
                            product_type: availableProductTypes[0] || 'Mugs',
                          }));
                        }}
                        className="text-badge font-medium text-ink-secondary underline underline-offset-2 hover:text-ink"
                      >
                        Use preset
                      </button>
                    ) : null}
                  </div>

                  {showCustomTypeInput ? (
                    <Input
                      id="prod-type-select"
                      placeholder="e.g., Photo Stones, Coasters"
                      value={form.product_type ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, product_type: e.target.value })
                      }
                    />
                  ) : (
                    <Select
                      value={form.product_type || availableProductTypes[0]}
                      onValueChange={handleProductTypeSelect}
                    >
                      <SelectTrigger id="prod-type-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {availableProductTypes.map((typeLabel) => (
                          <SelectItem key={typeLabel} value={typeLabel}>
                            {typeLabel}
                          </SelectItem>
                        ))}
                        <SelectItem value={CUSTOM_OPTION_VALUE}>
                          + Add custom product type...
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Department / Category</Label>
                  <Select
                    value={form.category}
                    onValueChange={(v) =>
                      setForm({ ...form, category: v as ProductCategory })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prod-price">Base Starting Price (INR)</Label>
                  <Input
                    id="prod-price"
                    type="number"
                    min={0}
                    value={form.starting_price_inr}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        starting_price_inr: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Catalog Structure, 3D Model & Variants (flat step cards on mobile, grouped on desktop) */}
            <div
              className={cn(
                'space-y-4 md:rounded-subtle md:border md:border-hairline md:bg-surface/40 md:p-5',
                mobileSection === 'structure' ? 'block' : 'hidden md:block',
              )}
            >
              <div className="hidden items-center justify-between gap-2 border-b border-hairline pb-3 md:flex">
                <span className="text-xs font-semibold text-ink">
                  Catalog Structure &amp; 3D Setup
                </span>
                <span className="rounded-pill bg-pure px-3 py-1 text-badge font-medium text-ink-secondary">
                  {hierarchyPath.join(' → ')}
                </span>
              </div>

              {/* Step 01: Sub-type */}
              <div className="space-y-3 rounded-subtle border border-hairline bg-pure p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-pill bg-surface px-2 py-0.5 text-badge font-semibold text-ink-secondary">
                        01
                      </span>
                      <p className="text-xs font-semibold text-ink">
                        Sub-type under {form.product_type || 'this type'}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Group styles such as Heart Handle, Classic White, Two-Tone,
                      or Black Patch.
                    </p>
                  </div>
                  <Switch
                    aria-label={`Has sub-type under ${form.product_type || 'this type'}`}
                    checked={Boolean(form.has_subtype)}
                    onCheckedChange={handleToggleSubtype}
                    className="shrink-0"
                  />
                </div>

                {form.has_subtype ? (
                  <div className="space-y-2 border-t border-hairline pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="prod-subtype-input">Sub-type Name</Label>
                      {showCustomSubtypeInput &&
                      availableSubtypes.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomSubtypeMode(false);
                            setForm((prev) => ({
                              ...prev,
                              product_subtype: availableSubtypes[0] || '',
                            }));
                          }}
                          className="text-badge font-medium text-ink-secondary underline underline-offset-2 hover:text-ink"
                        >
                          Use preset
                        </button>
                      ) : null}
                    </div>

                    {showCustomSubtypeInput ? (
                      <Input
                        id="prod-subtype-input"
                        placeholder="e.g., Heart Handle, Black Patch, Frosted"
                        value={form.product_subtype ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, product_subtype: e.target.value })
                        }
                      />
                    ) : (
                      <Select
                        value={form.product_subtype || availableSubtypes[0]}
                        onValueChange={handleSubtypeSelect}
                      >
                        <SelectTrigger id="prod-subtype-input">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {availableSubtypes.map((sub) => (
                            <SelectItem key={sub} value={sub}>
                              {sub}
                            </SelectItem>
                          ))}
                          <SelectItem value={CUSTOM_OPTION_VALUE}>
                            + Add custom sub-type...
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Step 02: Interactive 3D Model (.glb) */}
              <div className="space-y-3 rounded-subtle border border-hairline bg-pure p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-pill bg-surface px-2 py-0.5 text-badge font-semibold text-ink-secondary">
                        02
                      </span>
                      <p className="text-xs font-semibold text-ink">
                        3D Preview &amp; Model (.glb)
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {form.is_3d_enabled
                        ? 'Upload one .glb per physical shape — color variants automatically tint its AccentColor slot.'
                        : '3D canvas off — visitors see product photos and a 2D preview.'}
                    </p>
                  </div>
                  <Switch
                    aria-label="Show interactive 3D model preview"
                    checked={Boolean(form.is_3d_enabled)}
                    onCheckedChange={(checked) =>
                      setForm({ ...form, is_3d_enabled: checked })
                    }
                    className="shrink-0"
                  />
                </div>

                {form.is_3d_enabled ? (
                  <div className="space-y-3 border-t border-hairline pt-3">
                    <div className="space-y-2">
                      <Label>3D Model Preset or Uploaded .glb</Label>
                      <Select
                        value={selectedModelValue}
                        onValueChange={handleModelPresetChange}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {BUILT_IN_3D_MODELS.map((preset) => (
                            <SelectItem key={preset.id} value={preset.url}>
                              {preset.label}
                            </SelectItem>
                          ))}
                          {Object.entries(MODEL_TYPE_LABELS).map(
                            ([key, label]) => (
                              <SelectItem key={key} value={`shape:${key}`}>
                                Built-in: {label}
                              </SelectItem>
                            ),
                          )}
                          <SelectItem value={CUSTOM_OPTION_VALUE}>
                            Custom uploaded .glb file...
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {matchedBuiltInModel ? (
                      <p className="text-xs text-ink-muted">
                        {matchedBuiltInModel.hint} · Print ratio{' '}
                        {matchedBuiltInModel.printAspect}
                      </p>
                    ) : null}

                    <div className="grid grid-cols-2 gap-3 md:grid-cols-12 md:items-end">
                      <div className="col-span-2 space-y-2 md:col-span-6">
                        <Label htmlFor="prod-model-url">
                          Model File Path / URL
                        </Label>
                        <Input
                          id="prod-model-url"
                          placeholder="/models/mug-heart-handle.glb"
                          value={form.model_url ?? ''}
                          onChange={(e) => {
                            const nextUrl = e.target.value;
                            const matchesBuiltIn = BUILT_IN_3D_MODELS.some(
                              (m) => m.url === nextUrl.trim(),
                            );
                            setCustomModelMode(
                              Boolean(nextUrl && !matchesBuiltIn),
                            );
                            setForm({ ...form, model_url: nextUrl });
                          }}
                        />
                      </div>

                      <div className="col-span-1 space-y-2 md:col-span-3">
                        <Label htmlFor="prod-print-aspect">Print Ratio</Label>
                        <Input
                          id="prod-print-aspect"
                          type="number"
                          step="0.0001"
                          min={0.2}
                          max={10}
                          placeholder="2.4955"
                          value={
                            form.model_print_aspect !== null &&
                            form.model_print_aspect !== undefined
                              ? form.model_print_aspect
                              : ''
                          }
                          onChange={(e) => {
                            const raw = e.target.value;
                            setForm({
                              ...form,
                              model_print_aspect:
                                raw === '' ? null : Number(raw) || null,
                            });
                          }}
                        />
                      </div>

                      <div className="col-span-1 flex items-end md:col-span-3">
                        <Button
                          type="button"
                          variant="outline"
                          className="h-11 w-full px-3 text-xs"
                          disabled={uploadingModel}
                          onClick={() => modelFileRef.current?.click()}
                        >
                          <Upload className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {uploadingModel ? 'Uploading...' : 'Upload .glb'}
                          </span>
                        </Button>
                      </div>
                    </div>

                    <p className="text-xs text-ink-muted">
                      Blender slots: <strong>PrintArea</strong>,{' '}
                      <strong>AccentColor</strong>, <strong>MugBody</strong>.
                      Max 20MB.
                    </p>
                  </div>
                ) : null}
              </div>

              {/* Step 03: Variants (Colors, Sizes, Finishes) */}
              <div className="space-y-3 rounded-subtle border border-hairline bg-pure p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-pill bg-surface px-2 py-0.5 text-badge font-semibold text-ink-secondary">
                        03
                      </span>
                      <p className="text-xs font-semibold text-ink">
                        Variants (Colors, Sizes, Finishes)
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Swatches live-tint the 3D model&apos;s AccentColor slot
                      and can carry their own photo and price.
                    </p>
                  </div>
                  <Switch
                    aria-label="Enable product variants"
                    checked={Boolean(form.has_variants)}
                    onCheckedChange={handleToggleVariants}
                    className="shrink-0"
                  />
                </div>

                {form.has_variants ? (
                  <div className="space-y-4 border-t border-hairline pt-3">
                    <div className="space-y-2 md:max-w-xs">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="prod-variant-type">
                          Variation Type
                        </Label>
                        {showCustomVariantTypeInput ? (
                          <button
                            type="button"
                            onClick={() => {
                              setCustomVariantTypeMode(false);
                              setForm((prev) => ({
                                ...prev,
                                variant_type:
                                  availableVariantTypes[0] || 'Color',
                              }));
                            }}
                            className="text-badge font-medium text-ink-secondary underline underline-offset-2 hover:text-ink"
                          >
                            Use preset
                          </button>
                        ) : null}
                      </div>

                      {showCustomVariantTypeInput ? (
                        <Input
                          id="prod-variant-type"
                          placeholder="e.g., Color, Rim Color, Capacity"
                          value={form.variant_type ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, variant_type: e.target.value })
                          }
                        />
                      ) : (
                        <Select
                          value={form.variant_type || availableVariantTypes[0]}
                          onValueChange={handleVariantTypeSelect}
                        >
                          <SelectTrigger id="prod-variant-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {availableVariantTypes.map((vt) => (
                              <SelectItem key={vt} value={vt}>
                                {vt}
                              </SelectItem>
                            ))}
                            <SelectItem value={CUSTOM_OPTION_VALUE}>
                              + Custom variation type...
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    {/* Variant Option Rows */}
                    <div className="space-y-3">
                      <Label>
                        Available {form.variant_type || 'Variant'} Options
                      </Label>
                      {(form.variants ?? []).map((variant, index) => (
                        <div
                          key={variant.id}
                          className="space-y-3 rounded-subtle border border-hairline bg-surface/40 p-3"
                        >
                          {/* Row 1: Swatch Picker + Option Name + Remove */}
                          <div className="flex items-center gap-2">
                            <ColorPickerField
                              value={variant.color_hex ?? ''}
                              label={`Pick swatch color for ${variant.name || `option ${index + 1}`}`}
                              onChange={(hex) =>
                                updateVariantRow(variant.id, { color_hex: hex })
                              }
                            />

                            <div className="min-w-0 flex-1">
                              <Input
                                placeholder={`Option ${index + 1} (e.g., Red, Green)`}
                                value={variant.name}
                                onChange={(e) =>
                                  updateVariantRow(variant.id, {
                                    name: e.target.value,
                                  })
                                }
                              />
                            </div>

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-9 w-9 shrink-0 p-0"
                              aria-label={`Remove ${variant.name || `option ${index + 1}`}`}
                              onClick={() => removeVariantRow(variant.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-studio-danger" />
                            </Button>
                          </div>

                          {/* Row 2: Optional Price Override + Option Photo */}
                          <div className="grid gap-2 border-t border-hairline/60 pt-3 md:grid-cols-12 md:items-center">
                            <div className="md:col-span-4">
                              <Input
                                type="number"
                                min={0}
                                placeholder={`₹ Default (${form.starting_price_inr})`}
                                aria-label={`${variant.name || `Option ${index + 1}`} price override`}
                                value={
                                  variant.price_inr !== null &&
                                  variant.price_inr !== undefined
                                    ? variant.price_inr
                                    : ''
                                }
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  updateVariantRow(variant.id, {
                                    price_inr:
                                      raw === '' ? null : Number(raw) || 0,
                                  });
                                }}
                              />
                            </div>

                            <div className="flex items-center gap-2 md:col-span-8">
                              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-subtle border border-hairline bg-pure">
                                {variant.image_url ? (
                                  <Image
                                    src={variant.image_url}
                                    alt={variant.name || `Variant ${index + 1}`}
                                    fill
                                    unoptimized
                                    sizes="40px"
                                    className="object-cover"
                                  />
                                ) : null}
                              </div>

                              <div className="min-w-0 flex-1">
                                <Input
                                  placeholder="Option photo URL"
                                  aria-label={`${variant.name || `Option ${index + 1}`} image URL`}
                                  value={variant.image_url ?? ''}
                                  onChange={(e) =>
                                    updateVariantRow(variant.id, {
                                      image_url: e.target.value,
                                    })
                                  }
                                />
                              </div>

                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="shrink-0"
                                disabled={uploadingVariantId === variant.id}
                                aria-label={`Upload photo for ${variant.name || `option ${index + 1}`}`}
                                onClick={() => {
                                  pendingVariantIdRef.current = variant.id;
                                  variantFileInputRef.current?.click();
                                }}
                              >
                                <Upload className="h-3.5 w-3.5" />
                                <span className="hidden md:inline">
                                  {uploadingVariantId === variant.id
                                    ? 'Uploading...'
                                    : 'Upload Photo'}
                                </span>
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full md:w-auto"
                        onClick={addVariantRow}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add {form.variant_type || 'Variant'} Option
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Section 3: Media, Technical Specs & Description */}
            <div
              className={cn(
                'space-y-4',
                mobileSection === 'media' ? 'block' : 'hidden md:block',
              )}
            >
              <div className="space-y-3 rounded-subtle border border-hairline bg-surface/40 p-4 md:grid md:grid-cols-12 md:items-center md:gap-4 md:space-y-0">
                <div className="flex items-center gap-4 md:col-span-3 md:block">
                  <div className="relative flex aspect-[4/5] w-16 shrink-0 items-center justify-center overflow-hidden rounded-subtle border border-hairline bg-pure md:w-full">
                    {form.image_url ? (
                      <Image
                        src={form.image_url}
                        alt="Preview"
                        fill
                        unoptimized
                        sizes="120px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="px-2 text-center text-badge text-ink-muted">
                        Photo
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 md:hidden">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileRef.current?.click()}
                      disabled={uploading}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? 'Uploading...' : 'Upload Image File'}
                    </Button>
                    <p className="text-badge text-ink-muted">
                      PNG, JPG, WebP up to 8MB
                    </p>
                  </div>
                </div>

                <div className="space-y-3 md:col-span-9">
                  <div className="space-y-2">
                    <Label htmlFor="prod-image-url">
                      {form.is_3d_enabled
                        ? 'Primary Product Photo / 3D Sample Artwork URL'
                        : 'Main Product Photo URL'}
                    </Label>
                    <Input
                      id="prod-image-url"
                      placeholder={
                        form.is_3d_enabled
                          ? 'Upload a product photo or paste image URL'
                          : 'Upload main product photo or paste image URL'
                      }
                      value={form.image_url}
                      onChange={(e) =>
                        setForm({ ...form, image_url: e.target.value })
                      }
                    />
                  </div>

                  <div className="hidden items-center gap-3 md:flex">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileRef.current?.click()}
                      disabled={uploading}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? 'Uploading...' : 'Upload Image File'}
                    </Button>
                    <span className="text-xs text-ink-muted">
                      PNG, JPG, WebP up to 8MB
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="prod-dimensions">
                    Dimensions / Size Options
                  </Label>
                  <Input
                    id="prod-dimensions"
                    placeholder="9.5 cm × 8.2 cm · 330 ml"
                    value={form.dimensions}
                    onChange={(e) =>
                      setForm({ ...form, dimensions: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prod-material">
                    Materials &amp; Print Method
                  </Label>
                  <Input
                    id="prod-material"
                    placeholder="Kiln-fused glazed stoneware"
                    value={form.material_spec}
                    onChange={(e) =>
                      setForm({ ...form, material_spec: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-2">
                  <Label>Format Orientation</Label>
                  <Select
                    value={form.orientation}
                    onValueChange={(v) =>
                      setForm({
                        ...form,
                        orientation: v as ProductOrientation,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(ORIENTATION_LABELS).map(
                        ([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Tonal Tag</Label>
                  <Select
                    value={form.tone}
                    onValueChange={(v) =>
                      setForm({ ...form, tone: v as ProductTone })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(TONE_LABELS).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="prod-finishes">
                  Frame / Trim Options (optional — leave blank for baked .glb
                  ceramic gloss)
                </Label>
                <Input
                  id="prod-finishes"
                  placeholder="Optional — leave blank if materials are baked in .glb or handled by Variants"
                  value={finishesText}
                  onChange={(e) => setFinishesText(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="prod-gallery">
                  {form.is_3d_enabled
                    ? 'Additional Sample Artworks for 3D Preview (one URL per line)'
                    : 'Additional Product Gallery Photos (one URL per line, optional)'}
                </Label>
                <Textarea
                  id="prod-gallery"
                  value={galleryText}
                  onChange={(e) => setGalleryText(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="prod-description">Product Description</Label>
                <Textarea
                  id="prod-description"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* Pinned Footer: Publish Toggles, Validation Error & Save Actions */}
          <div className="shrink-0 border-t border-hairline bg-pure px-4 py-3 md:px-card md:py-4">
            {error ? (
              <p className="mb-3 text-xs font-medium text-studio-danger">
                {error}
              </p>
            ) : null}

            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center justify-between gap-4 md:justify-start md:gap-6">
                <label className="flex items-center gap-2 text-xs font-medium text-ink">
                  <Switch
                    checked={form.is_published}
                    onCheckedChange={(checked) =>
                      setForm({ ...form, is_published: checked })
                    }
                  />
                  Published
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-ink">
                  <Switch
                    checked={form.is_featured}
                    onCheckedChange={(checked) =>
                      setForm({ ...form, is_featured: checked })
                    }
                  />
                  Featured
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 md:flex md:items-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={
                    saving ||
                    uploading ||
                    uploadingModel ||
                    Boolean(uploadingVariantId)
                  }
                >
                  {saving
                    ? 'Saving...'
                    : editingProduct
                      ? 'Save Changes'
                      : 'Create Product'}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
