'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { GitBranch, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Product, ProductInput } from '@/lib/data/types';
import { CATEGORY_LABELS, collectProductTypes } from '@/lib/theme/tokens';
import { cn } from '@/lib/utils/cn';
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

/**
 * Product catalog CRUD list for searching, filtering by segregated Product Type,
 * managing 3D visibility, and linking parent/variant relationships.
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
  const [draftOverride, setDraftOverride] =
    useState<Partial<ProductInput> | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const productTypes = useMemo(
    () => collectProductTypes(products, false),
    [products],
  );

  const { productById, childCountByParentId } = useMemo(() => {
    const byId = new Map<string, Product>();
    const childCounts = new Map<string, number>();

    for (const p of products) {
      byId.set(p.id, p);
      if (p.parent_product_id) {
        childCounts.set(
          p.parent_product_id,
          (childCounts.get(p.parent_product_id) ?? 0) + 1,
        );
      }
    }

    return { productById: byId, childCountByParentId: childCounts };
  }, [products]);

  const orderedVisibleProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const targetType = typeFilter.trim().toLowerCase();

    const filtered = products.filter((product) => {
      if (
        typeFilter !== 'all' &&
        product.product_type.toLowerCase() !== targetType
      ) {
        return false;
      }

      if (!query) return true;

      return (
        product.title.toLowerCase().includes(query) ||
        product.subtitle.toLowerCase().includes(query) ||
        product.product_type.toLowerCase().includes(query) ||
        product.variant_label.toLowerCase().includes(query) ||
        CATEGORY_LABELS[product.category].toLowerCase().includes(query) ||
        product.material_spec.toLowerCase().includes(query) ||
        product.dimensions.toLowerCase().includes(query) ||
        product.finishes.join(' ').toLowerCase().includes(query)
      );
    });

    const filteredIds = new Set(filtered.map((p) => p.id));
    const groupedChildren = new Map<string, Product[]>();
    const ordered: Array<{ product: Product; indented: boolean }> = [];

    for (const item of filtered) {
      if (item.parent_product_id && filteredIds.has(item.parent_product_id)) {
        const list = groupedChildren.get(item.parent_product_id) ?? [];
        list.push(item);
        groupedChildren.set(item.parent_product_id, list);
      }
    }

    for (const item of filtered) {
      if (item.parent_product_id && filteredIds.has(item.parent_product_id)) {
        continue;
      }
      ordered.push({ product: item, indented: false });
      const children = groupedChildren.get(item.id);
      if (children) {
        for (const child of children) {
          ordered.push({ product: child, indented: true });
        }
      }
    }

    return ordered;
  }, [products, searchQuery, typeFilter]);

  const hasActiveFilters = searchQuery.trim().length > 0 || typeFilter !== 'all';

  function resetFilters() {
    setSearchQuery('');
    setTypeFilter('all');
  }

  function openNew() {
    setEditingProduct(null);
    setDraftOverride(null);
    setDialogOpen(true);
  }

  function openNewVariant(parent: Product) {
    setEditingProduct(null);
    setDraftOverride({
      title: '',
      subtitle: parent.subtitle,
      category: parent.category,
      product_type: parent.product_type,
      model_type: parent.model_type,
      is_3d_enabled: false,
      parent_product_id: parent.id,
      variant_label: '',
      show_in_catalog: false,
      starting_price_inr: parent.starting_price_inr,
      dimensions: parent.dimensions,
      material_spec: parent.material_spec,
      image_url: parent.image_url,
      gallery_urls: parent.gallery_urls,
    });
    setDialogOpen(true);
  }

  function openEdit(product: Product) {
    setEditingProduct(product);
    setDraftOverride(null);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">
            Inventory &amp; Product Variants
          </h3>
          <p className="text-sm text-ink-secondary">
            Organize products by type, control 3D previews, or add linked
            variants under a parent product.
          </p>
        </div>

        <Button type="button" onClick={openNew}>
          <Plus className="h-4 w-4" />
          Add New Product
        </Button>
      </div>

      {/* Search & Segregated Product Type Filter Strip */}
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
              Showing {orderedVisibleProducts.length} of {products.length}
            </span>
          ) : null}

          <div className="w-52">
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger
                aria-label="Filter by product type"
                className="h-9 rounded-pill px-3.5 text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Product Types</SelectItem>
                {productTypes.map((label) => (
                  <SelectItem key={label} value={label}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {orderedVisibleProducts.length === 0 ? (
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
          {orderedVisibleProducts.map(({ product, indented }) => {
            const parent = product.parent_product_id
              ? productById.get(product.parent_product_id)
              : null;
            const childCount = childCountByParentId.get(product.id) ?? 0;

            return (
              <div
                key={product.id}
                className={cn(
                  'flex flex-col justify-between gap-4 p-card-sm md:flex-row md:items-center',
                  indented && 'bg-surface/40 md:pl-10',
                )}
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
                      {indented ? (
                        <GitBranch
                          className="h-3.5 w-3.5 shrink-0 text-ink-muted"
                          aria-hidden="true"
                        />
                      ) : null}
                      <h4 className="font-display text-base font-semibold leading-snug text-ink md:text-lg">
                        {product.title}
                      </h4>
                      <Badge variant="default">{product.product_type}</Badge>
                      <Badge variant={product.is_3d_enabled ? 'accent' : 'muted'}>
                        {product.is_3d_enabled ? '3D On' : '2D Gallery'}
                      </Badge>
                      {parent ? (
                        <Badge variant="muted">
                          Variant of {parent.title}
                        </Badge>
                      ) : null}
                      {product.parent_product_id && !product.show_in_catalog ? (
                        <Badge variant="muted">Inside parent only</Badge>
                      ) : null}
                      {childCount > 0 ? (
                        <Badge variant="success">
                          {childCount} {childCount === 1 ? 'variant' : 'variants'}
                        </Badge>
                      ) : null}
                      {product.is_featured ? (
                        <Badge variant="success">Featured</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {CATEGORY_LABELS[product.category]} · Starting at{' '}
                      <span className="font-medium text-ink">
                        {formatCurrency(product.starting_price_inr, 'INR')}
                      </span>
                      {product.variant_label
                        ? ` · Label: ${product.variant_label}`
                        : ''}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {product.dimensions}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-hairline pt-3 md:border-t-0 md:pt-0">
                  <label className="flex items-center gap-2 text-xs text-ink-secondary">
                    <Switch
                      checked={product.is_published}
                      onCheckedChange={(checked) =>
                        onToggleField(product.id, { is_published: checked })
                      }
                    />
                    {product.is_published ? 'Live' : 'Hidden'}
                  </label>

                  {!product.parent_product_id ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => openNewVariant(product)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Variant
                    </Button>
                  ) : null}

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
            );
          })}
        </div>
      )}

      <ProductEditorDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingProduct={editingProduct}
        initialDraft={draftOverride}
        allProducts={products}
        onSave={onSaveProduct}
        onUploadImage={onUploadImage}
      />
    </div>
  );
}
