'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { Product, ProductInput } from '@/lib/data/types';
import { CATEGORY_LABELS, MODEL_TYPE_LABELS } from '@/lib/theme/tokens';
import { formatCurrency } from '@/lib/utils/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { ProductEditorDialog } from '@/components/admin/ProductEditorDialog';

interface ProductsTabProps {
  products: Product[];
  onSaveProduct: (input: ProductInput, existingId?: string) => Promise<Product>;
  onToggleField: (
    productId: string,
    patch: Partial<Pick<Product, 'is_published' | 'is_featured'>>,
  ) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onUploadImage: (file: File) => Promise<string>;
}

/**
 * Product catalog CRUD list for adding, editing, publishing, or deleting inventory items.
 */
export function ProductsTab({
  products,
  onSaveProduct,
  onToggleField,
  onDeleteProduct,
  onUploadImage,
}: ProductsTabProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  function openNew() {
    setEditingProduct(null);
    setDialogOpen(true);
  }

  function openEdit(product: Product) {
    setEditingProduct(product);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">
            Inventory &amp; Placeholder Artwork
          </h3>
          <p className="text-sm text-ink-secondary">
            Add products, swap Unsplash placeholder artwork, or assign 3D
            preview shapes.
          </p>
        </div>

        <Button type="button" onClick={openNew}>
          <Plus className="h-4 w-4" />
          Add New Product
        </Button>
      </div>

      <div className="divide-y divide-hairline rounded-subtle border border-hairline bg-pure">
        {products.map((product) => (
          <div
            key={product.id}
            className="flex flex-col justify-between gap-4 p-card-sm md:flex-row md:items-center"
          >
            <div className="flex items-start gap-4">
              <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-surface">
                <Image
                  src={product.image_url}
                  alt={product.title}
                  fill
                  sizes="72px"
                  className="object-cover"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-display text-base font-medium text-ink">
                    {product.title}
                  </h4>
                  <Badge variant="default">
                    {MODEL_TYPE_LABELS[product.model_type]}
                  </Badge>
                  {product.is_featured ? (
                    <Badge variant="success">Featured</Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-ink-secondary">
                  {CATEGORY_LABELS[product.category]} · Starting at{' '}
                  <span className="font-medium text-ink">
                    {formatCurrency(product.starting_price_inr, 'INR')}
                  </span>
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {product.dimensions}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 border-t border-hairline pt-3 md:border-t-0 md:pt-0">
              <label className="flex items-center gap-2 text-xs text-ink-secondary">
                <Switch
                  checked={product.is_published}
                  onCheckedChange={(checked) =>
                    onToggleField(product.id, { is_published: checked })
                  }
                />
                {product.is_published ? 'Live' : 'Hidden'}
              </label>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openEdit(product)}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>

              {confirmDeleteId === product.id ? (
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={async () => {
                      await onDeleteProduct(product.id);
                      setConfirmDeleteId(null);
                    }}
                  >
                    Confirm
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDeleteId(null)}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmDeleteId(product.id)}
                  aria-label={`Delete ${product.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5 text-studio-danger" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <ProductEditorDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingProduct={editingProduct}
        onSave={onSaveProduct}
        onUploadImage={onUploadImage}
      />
    </div>
  );
}
