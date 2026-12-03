'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { ModelType, Product, ProductInput } from '@/lib/data/types';
import { CATEGORY_LABELS, MODEL_TYPE_LABELS } from '@/lib/theme/tokens';
import { formatCurrency } from '@/lib/utils/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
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

const MODEL_TYPE_OPTIONS = Object.entries(MODEL_TYPE_LABELS) as [
  ModelType,
  string,
][];

/**
 * Product catalog CRUD list for searching, filtering by product type,
 * adding, editing, publishing, or deleting inventory items.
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
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ModelType>('all');

  const visibleProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return products.filter((product) => {
      if (typeFilter !== 'all' && product.model_type !== typeFilter) {
        return false;
      }

      if (!query) return true;

      return (
        product.title.toLowerCase().includes(query) ||
        product.subtitle.toLowerCase().includes(query) ||
        CATEGORY_LABELS[product.category].toLowerCase().includes(query) ||
        MODEL_TYPE_LABELS[product.model_type].toLowerCase().includes(query) ||
        product.material_spec.toLowerCase().includes(query) ||
        product.dimensions.toLowerCase().includes(query)
      );
    });
  }, [products, searchQuery, typeFilter]);

  const hasActiveFilters = searchQuery.trim().length > 0 || typeFilter !== 'all';

  function resetFilters() {
    setSearchQuery('');
    setTypeFilter('all');
  }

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

      {/* Search & Product Type Filter Strip */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:w-64">
          <Search className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter products..."
            aria-label="Filter products by keyword"
            className="w-full border-b border-hairline bg-transparent py-2 pl-5 pr-6 text-xs text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search filter"
              className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 md:justify-end">
          {hasActiveFilters ? (
            <span className="text-xs text-ink-muted">
              Showing {visibleProducts.length} of {products.length}
            </span>
          ) : null}

          <div className="w-52">
            <Select
              value={typeFilter}
              onValueChange={(value) =>
                setTypeFilter(value as 'all' | ModelType)
              }
            >
              <SelectTrigger
                aria-label="Filter by product type"
                className="h-9 rounded-pill px-3.5 text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Product Types</SelectItem>
                {MODEL_TYPE_OPTIONS.map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {visibleProducts.length === 0 ? (
        <div className="space-y-3 rounded-subtle border border-hairline bg-pure p-card text-center text-sm text-ink-secondary">
          <p>
            {products.length === 0
              ? 'No products in your studio catalog yet.'
              : 'No products match the current search or type filter.'}
          </p>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
            >
              Reset filters
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="divide-y divide-hairline rounded-subtle border border-hairline bg-pure">
          {visibleProducts.map((product) => (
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
                    <h4 className="font-display text-base font-semibold leading-snug text-ink md:text-lg">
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
      )}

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
