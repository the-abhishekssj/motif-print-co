'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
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
  onSave: (input: ProductInput, existingId?: string) => Promise<Product>;
  onUploadImage: (file: File) => Promise<string>;
}

const DEFAULT_FORM: ProductInput = {
  title: '',
  subtitle: '',
  description: '',
  category: 'drinkware',
  model_type: 'mug',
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

/**
 * Designer-friendly CMS modal for creating or editing showcase products,
 * uploading local artwork or pasting Unsplash URLs, and selecting a 3D preview silhouette.
 */
export function ProductEditorDialog({
  open,
  onOpenChange,
  editingProduct,
  onSave,
  onUploadImage,
}: ProductEditorDialogProps) {
  const [form, setForm] = useState<ProductInput>(DEFAULT_FORM);
  const [finishesText, setFinishesText] = useState('');
  const [galleryText, setGalleryText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingProduct) {
      setForm({
        slug: editingProduct.slug,
        title: editingProduct.title,
        subtitle: editingProduct.subtitle,
        description: editingProduct.description,
        category: editingProduct.category,
        model_type: editingProduct.model_type,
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

      await onSave(
        {
          ...form,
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </DialogTitle>
          <DialogDescription>
            Paste an Unsplash placeholder image URL or upload an artwork file,
            choose its 3D preview silhouette, and publish to your showcase.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="prod-title">Product Name</Label>
              <Input
                id="prod-title"
                required
                placeholder="Monolith Ceramic Mug"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="prod-subtitle">Short Subtitle</Label>
              <Input
                id="prod-subtitle"
                placeholder="330ml Stoneware · 360° Wrap"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Category</Label>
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
              <Label>3D Preview Model</Label>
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
                  Placeholder Artwork URL (Unsplash or Uploaded Path)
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
              Material / Finish Choices (comma-separated)
            </Label>
            <Input
              id="prod-finishes"
              placeholder="Raw Brushed Brass, Matte Slate Aluminum, Natural Ash Wood"
              value={finishesText}
              onChange={(e) => setFinishesText(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="prod-gallery">
              Extra Sample Artworks for 3D Switcher (one URL per line)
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
