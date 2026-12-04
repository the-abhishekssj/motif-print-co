'use client';

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Image from 'next/image';
import { Upload } from 'lucide-react';
import type {
  ModelType,
  Product,
  ProductCategory,
  ProductInput,
  ProductOrientation,
  ProductTone,
} from '@/lib/data/types';
import {
  CATEGORY_LABELS,
  collectProductTypes,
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

interface ProductEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingProduct: Product | null;
  initialDraft?: Partial<ProductInput> | null;
  allProducts: Product[];
  onSave: (input: ProductInput, existingId?: string) => Promise<Product>;
  onUploadImage: (file: File) => Promise<string>;
}

const DEFAULT_FORM: ProductInput = {
  title: '',
  subtitle: '',
  description: '',
  category: 'drinkware',
  product_type: 'Mugs',
  model_type: 'mug',
  is_3d_enabled: true,
  parent_product_id: null,
  variant_label: '',
  show_in_catalog: true,
  starting_price_inr: 699,
  dimensions: '',
  material_spec: '',
  finishes: ['Satin Matte Cream', 'Gloss White'],
  orientation: 'object',
  tone: 'architectural',
  image_url: '/placeholders/copper-dunes.png',
  gallery_urls: [
    '/placeholders/copper-dunes.png',
    '/placeholders/brutalist-courtyard.png',
  ],
  is_featured: false,
  is_published: true,
};

const CUSTOM_TYPE_VALUE = '__custom__';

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
  if (normalized.includes('frame') || normalized.includes('canvas') || normalized.includes('print')) {
    return 'prints-frames';
  }
  if (normalized.includes('tote') || normalized.includes('shirt') || normalized.includes('tee')) {
    return 'apparel-carry';
  }
  if (normalized.includes('keychain') || normalized.includes('acrylic') || normalized.includes('stone')) {
    return 'desk-objects';
  }
  return null;
}

/**
 * Designer-friendly CMS modal for creating or editing catalog products,
 * assigning custom product type segregations, toggling 3D vs 2D gallery previews,
 * and linking variants to parent products.
 */
export function ProductEditorDialog({
  open,
  onOpenChange,
  editingProduct,
  initialDraft,
  allProducts,
  onSave,
  onUploadImage,
}: ProductEditorDialogProps) {
  const [form, setForm] = useState<ProductInput>(DEFAULT_FORM);
  const [finishesText, setFinishesText] = useState('');
  const [galleryText, setGalleryText] = useState('');
  const [customTypeMode, setCustomTypeMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const availableProductTypes = useMemo(
    () => collectProductTypes(allProducts, true),
    [allProducts],
  );

  const hasChildVariants = useMemo(
    () =>
      Boolean(
        editingProduct &&
          allProducts.some((p) => p.parent_product_id === editingProduct.id),
      ),
    [editingProduct, allProducts],
  );

  const eligibleParents = useMemo(
    () =>
      allProducts.filter(
        (p) => !p.parent_product_id && p.id !== editingProduct?.id,
      ),
    [allProducts, editingProduct],
  );

  useEffect(() => {
    if (editingProduct) {
      setForm({
        slug: editingProduct.slug,
        title: editingProduct.title,
        subtitle: editingProduct.subtitle,
        description: editingProduct.description,
        category: editingProduct.category,
        product_type: editingProduct.product_type,
        model_type: editingProduct.model_type,
        is_3d_enabled: editingProduct.is_3d_enabled,
        parent_product_id: editingProduct.parent_product_id,
        variant_label: editingProduct.variant_label,
        show_in_catalog: editingProduct.show_in_catalog,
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
      setCustomTypeMode(false);
    } else {
      const merged: ProductInput = {
        ...DEFAULT_FORM,
        ...initialDraft,
      };
      setForm(merged);
      setFinishesText((merged.finishes ?? DEFAULT_FORM.finishes).join(', '));
      setGalleryText((merged.gallery_urls ?? DEFAULT_FORM.gallery_urls).join('\n'));
      setCustomTypeMode(false);
    }
    setError(null);
  }, [editingProduct, initialDraft, open]);

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await onUploadImage(file);
      setForm((prev) => ({ ...prev, image_url: url }));
      setGalleryText((prev) =>
        prev.trim() ? `${url}\n${prev.trim()}` : url,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function handleProductTypeSelect(value: string) {
    if (value === CUSTOM_TYPE_VALUE) {
      setCustomTypeMode(true);
      setForm((prev) => ({ ...prev, product_type: '' }));
      return;
    }
    setCustomTypeMode(false);
    const suggestedCategory = inferCategoryFromProductType(value);
    setForm((prev) => ({
      ...prev,
      product_type: value,
      ...(suggestedCategory && !editingProduct ? { category: suggestedCategory } : {}),
    }));
  }

  function handleToggleIsVariant(checked: boolean) {
    if (!checked) {
      setForm((prev) => ({
        ...prev,
        parent_product_id: null,
        show_in_catalog: true,
      }));
      return;
    }

    const matchingParent =
      eligibleParents.find(
        (p) =>
          p.product_type.toLowerCase() ===
          (form.product_type ?? '').toLowerCase(),
      ) ||
      eligibleParents.find((p) => p.category === form.category) ||
      eligibleParents[0];

    setForm((prev) => ({
      ...prev,
      parent_product_id: matchingParent ? matchingParent.id : null,
      show_in_catalog: editingProduct ? prev.show_in_catalog : false,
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

      const cleanType = (form.product_type ?? '').trim();
      if (!cleanType) {
        throw new Error('Please choose or enter a Product Type.');
      }

      if (form.parent_product_id === '' || form.parent_product_id === editingProduct?.id) {
        throw new Error('Please choose a valid parent product.');
      }

      await onSave(
        {
          ...form,
          product_type: cleanType,
          parent_product_id: form.parent_product_id || null,
          variant_label: (form.variant_label ?? '').trim(),
          is_3d_enabled: Boolean(form.is_3d_enabled),
          show_in_catalog:
            form.parent_product_id ? Boolean(form.show_in_catalog) : true,
          finishes: parsedFinishes,
          gallery_urls:
            parsedGallery.length > 0 ? parsedGallery : [form.image_url],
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

  const isVariant = Boolean(form.parent_product_id);
  const typeInList = availableProductTypes.some(
    (t) => t.toLowerCase() === (form.product_type ?? '').trim().toLowerCase(),
  );
  const showCustomInput = customTypeMode || !typeInList;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </DialogTitle>
          <DialogDescription>
            Assign a segregated Product Type, choose whether this item renders in
            interactive 3D, or link it as a variant of a parent product.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="prod-title">Product Name</Label>
              <Input
                id="prod-title"
                required
                placeholder="Heart Handle Sublimation Mug"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="prod-subtitle">Short Subtitle</Label>
              <Input
                id="prod-subtitle"
                placeholder="330ml Stoneware · Heart Cutout Handle"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="prod-type-select">Product Type</Label>
                {showCustomInput ? (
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

              {showCustomInput ? (
                <Input
                  id="prod-type-select"
                  required
                  placeholder="e.g. Specialty Mugs, Photo Stones"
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
                    <SelectItem value={CUSTOM_TYPE_VALUE}>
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
              <Label htmlFor="prod-price">Starting Price (INR)</Label>
              <Input
                id="prod-price"
                type="number"
                min={0}
                required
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

          {/* 3D Display Configuration */}
          <div className="space-y-4 rounded-subtle border border-hairline bg-surface/55 p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-ink">
                  Interactive 3D Preview
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {form.is_3d_enabled
                    ? 'Customer photos wrap live onto the selected 3D model shape.'
                    : '3D canvas disabled — shows crisp product photos and a 2D image preview.'}
                </p>
              </div>
              <label className="flex items-center gap-2.5 text-xs font-medium text-ink">
                <Switch
                  checked={Boolean(form.is_3d_enabled)}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, is_3d_enabled: checked })
                  }
                />
                {form.is_3d_enabled ? 'Show in 3D' : '2D Gallery Only'}
              </label>
            </div>

            {form.is_3d_enabled ? (
              <div className="space-y-2 border-t border-hairline pt-3">
                <Label>3D Preview Model Shape</Label>
                <Select
                  value={form.model_type}
                  onValueChange={(v) =>
                    setForm({ ...form, model_type: v as ModelType })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(MODEL_TYPE_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>

          {/* Parent / Variant Relationship */}
          <div className="space-y-4 rounded-subtle border border-hairline bg-surface/55 p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-ink">
                  Product Variant Linking
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {hasChildVariants
                    ? 'Other products link to this item as variants, so it remains a parent product.'
                    : 'Link styles like Heart Handle, Gold Handle, Black Patch, or Frosted under one base item.'}
                </p>
              </div>
              <label className="flex items-center gap-2.5 text-xs font-medium text-ink">
                <Switch
                  checked={isVariant}
                  disabled={hasChildVariants || eligibleParents.length === 0}
                  onCheckedChange={handleToggleIsVariant}
                />
                Variant of another product
              </label>
            </div>

            {isVariant ? (
              <div className="grid gap-4 border-t border-hairline pt-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Parent Product</Label>
                  <Select
                    value={form.parent_product_id || ''}
                    onValueChange={(v) =>
                      setForm({ ...form, parent_product_id: v })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose parent product..." />
                    </SelectTrigger>
                    <SelectContent>
                      {eligibleParents.map((parent) => (
                        <SelectItem key={parent.id} value={parent.id}>
                          {parent.title} ({parent.product_type})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prod-variant-label">
                    Variant Chip Label
                  </Label>
                  <Input
                    id="prod-variant-label"
                    placeholder="e.g., Heart Handle, Black Patch, Frosted"
                    value={form.variant_label ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, variant_label: e.target.value })
                    }
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2.5 text-xs text-ink-secondary">
                    <Switch
                      checked={Boolean(form.show_in_catalog)}
                      onCheckedChange={(checked) =>
                        setForm({ ...form, show_in_catalog: checked })
                      }
                    />
                    <span>
                      <strong className="font-medium text-ink">
                        Also show separately in homepage catalog grid
                      </strong>{' '}
                      (turn off to keep this style tucked inside the parent product page)
                    </span>
                  </label>
                </div>
              </div>
            ) : (
              <div className="border-t border-hairline pt-3">
                <div className="space-y-2">
                  <Label htmlFor="prod-base-label">
                    Style / Base Option Label (optional)
                  </Label>
                  <Input
                    id="prod-base-label"
                    placeholder="e.g., Classic 360° White (shown if variants are linked)"
                    value={form.variant_label ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, variant_label: e.target.value })
                    }
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-4 rounded-subtle bg-surface p-4 sm:grid-cols-12 sm:items-center">
            <div className="relative aspect-[4/5] w-24 overflow-hidden bg-pure sm:col-span-3 sm:w-full">
              {form.image_url ? (
                <Image
                  src={form.image_url}
                  alt="Preview"
                  fill
                  unoptimized
                  sizes="120px"
                  className="object-cover"
                />
              ) : null}
            </div>

            <div className="space-y-3 sm:col-span-9">
              <div className="space-y-2">
                <Label htmlFor="prod-image-url">
                  Primary Product Photo / Placeholder Artwork URL
                </Label>
                <Input
                  id="prod-image-url"
                  required
                  placeholder="https://images.unsplash.com/..."
                  value={form.image_url}
                  onChange={(e) =>
                    setForm({ ...form, image_url: e.target.value })
                  }
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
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
              <Label htmlFor="prod-dimensions">Dimensions / Size Options</Label>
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
              <Label htmlFor="prod-material">Materials &amp; Print Method</Label>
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Format Orientation</Label>
              <Select
                value={form.orientation}
                onValueChange={(v) =>
                  setForm({ ...form, orientation: v as ProductOrientation })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ORIENTATION_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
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
              Color &amp; Finish Options (comma-separated)
            </Label>
            <Input
              id="prod-finishes"
              placeholder="Red Heart Handle, Black Heart Handle, Gold Finish, Matte White"
              value={finishesText}
              onChange={(e) => setFinishesText(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="prod-gallery">
              Gallery Images / Sample Artworks (one URL per line)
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

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-5">
            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-2.5 text-xs font-medium text-ink">
                <Switch
                  checked={form.is_published}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, is_published: checked })
                  }
                />
                Published
              </label>
              <label className="flex items-center gap-2.5 text-xs font-medium text-ink">
                <Switch
                  checked={form.is_featured}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, is_featured: checked })
                  }
                />
                Featured
              </label>
            </div>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving || uploading}>
                {saving
                  ? 'Saving...'
                  : editingProduct
                    ? 'Save Changes'
                    : 'Create Product'}
              </Button>
            </div>
          </div>

          {error ? (
            <p className="text-xs font-medium text-studio-danger">{error}</p>
          ) : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}
