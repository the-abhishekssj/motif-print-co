'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Product, ProductInput } from '@/lib/data/types';
import {
  BUILT_IN_3D_MODELS,
  CATEGORY_LABELS,
  collectProductTypes,
  collectSubtypesForType,
  formatVariantCount,
} from '@/lib/theme/tokens';
import { formatCurrency } from '@/lib/utils/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { VisibilitySwitch } from '@/components/ui/Switch';
import { ProductEditorDialog } from '@/components/admin/ProductEditorDialog';
import {
  StudioPageShell,
  type StudioHeaderProps,
} from '@/components/admin/StudioPageShell';

interface ProductsTabProps {
  headerProps: StudioHeaderProps;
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
 * Product catalog CRUD list for searching, filtering by Product Type & Sub-type,
 * reviewing 3D status & variants, and editing catalog items.
 */
export function ProductsTab({
  headerProps,
  products,
  onSaveProduct,
  onToggleField,
  onDeleteProduct,
  onUploadImage,
}: ProductsTabProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [subtypeFilter, setSubtypeFilter] = useState<string>('all');

  const productTypes = useMemo(
    () => collectProductTypes(products, false),
    [products],
  );

  const availableSubtypes = useMemo(
    () => collectSubtypesForType(products, typeFilter, false),
    [products, typeFilter],
  );

  const visibleProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const targetType = typeFilter.trim().toLowerCase();
    const targetSubtype = subtypeFilter.trim().toLowerCase();

    return products.filter((product) => {
      if (
        typeFilter !== 'all' &&
        product.product_type.toLowerCase() !== targetType
      ) {
        return false;
      }

      if (
        subtypeFilter !== 'all' &&
        (!product.has_subtype ||
          product.product_subtype.toLowerCase() !== targetSubtype)
      ) {
        return false;
      }

      if (!query) return true;

      const variantNames = product.variants.map((v) => v.name).join(' ');
      return (
        product.title.toLowerCase().includes(query) ||
        product.subtitle.toLowerCase().includes(query) ||
        product.product_type.toLowerCase().includes(query) ||
        product.product_subtype.toLowerCase().includes(query) ||
        product.variant_type.toLowerCase().includes(query) ||
        variantNames.toLowerCase().includes(query) ||
        CATEGORY_LABELS[product.category].toLowerCase().includes(query) ||
        product.material_spec.toLowerCase().includes(query) ||
        product.dimensions.toLowerCase().includes(query) ||
        product.finishes.join(' ').toLowerCase().includes(query)
      );
    });
  }, [products, searchQuery, typeFilter, subtypeFilter]);

  const groupedProducts = useMemo(() => {
    const typeGroups = new Map<
      string,
      { typeLabel: string; subtypes: Map<string, Product[]> }
    >();

    for (const product of visibleProducts) {
      const typeLabel = product.product_type || 'Other';
      const typeKey = typeLabel.toLowerCase();
      if (!typeGroups.has(typeKey)) {
        typeGroups.set(typeKey, { typeLabel, subtypes: new Map() });
      }
      const group = typeGroups.get(typeKey)!;
      const subtypeLabel =
        product.has_subtype && product.product_subtype.trim()
          ? product.product_subtype.trim()
          : '';
      if (!group.subtypes.has(subtypeLabel)) {
        group.subtypes.set(subtypeLabel, []);
      }
      group.subtypes.get(subtypeLabel)!.push(product);
    }

    return Array.from(typeGroups.values()).map((group) => ({
      typeLabel: group.typeLabel,
      totalCount: Array.from(group.subtypes.values()).reduce(
        (acc, items) => acc + items.length,
        0,
      ),
      subtypeGroups: Array.from(group.subtypes.entries())
        .sort(([a], [b]) => {
          if (!a) return 1;
          if (!b) return -1;
          return a.localeCompare(b);
        })
        .map(([subtypeLabel, items]) => ({ subtypeLabel, items })),
    }));
  }, [visibleProducts]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    typeFilter !== 'all' ||
    subtypeFilter !== 'all';

  function handleTypeFilterChange(nextType: string) {
    setTypeFilter(nextType);
    setSubtypeFilter('all');
  }

  function resetFilters() {
    setSearchQuery('');
    setTypeFilter('all');
    setSubtypeFilter('all');
  }

  function openNew() {
    setEditingProduct(null);
    setDialogOpen(true);
  }

  function openEdit(product: Product) {
    setEditingProduct(product);
    setDialogOpen(true);
  }

  async function handleConfirmDelete() {
    if (!productToDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDeleteProduct(productToDelete.id);
      setProductToDelete(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Could not delete product.',
      );
    } finally {
      setDeleting(false);
    }
  }

  const stickyToolbar = (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative w-full lg:w-64">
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

      <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilters ? (
            <span className="text-xs text-ink-muted">
              Showing {visibleProducts.length} of {products.length}
            </span>
          ) : null}

          <div className="w-44">
            <Select value={typeFilter} onValueChange={handleTypeFilterChange}>
              <SelectTrigger
                aria-label="Filter by product type"
                className="h-9 rounded-pill px-3 text-xs"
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

          {availableSubtypes.length > 0 ? (
            <div className="w-44">
              <Select value={subtypeFilter} onValueChange={setSubtypeFilter}>
                <SelectTrigger
                  aria-label="Filter by sub-type"
                  className="h-9 rounded-pill px-3 text-xs"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sub-types</SelectItem>
                  {availableSubtypes.map((sub) => (
                    <SelectItem key={sub} value={sub}>
                      {sub}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>

        <Button type="button" size="sm" onClick={openNew}>
          <Plus className="h-3.5 w-3.5" />
          Add New Product
        </Button>
      </div>
    </div>
  );

  return (
    <StudioPageShell {...headerProps} stickyToolbar={stickyToolbar}>

      {visibleProducts.length === 0 ? (
        <div className="space-y-3 rounded-subtle border border-hairline bg-pure p-card text-center text-sm text-ink-secondary">
          <p>
            {products.length === 0
              ? 'No products in your studio catalog yet.'
              : 'No products match the current search or filters.'}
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
        <div className="space-y-6">
          {groupedProducts.map((group) => {
            const showSubtypeHeaders =
              group.subtypeGroups.length > 1 ||
              (group.subtypeGroups.length === 1 &&
                Boolean(group.subtypeGroups[0].subtypeLabel));

            return (
              <section key={group.typeLabel} className="space-y-3">
                <div className="flex items-center justify-between gap-4 border-b border-hairline pb-2">
                  <h3 className="font-display text-sm font-semibold text-ink">
                    {group.typeLabel}
                  </h3>
                  <span className="text-xs text-ink-muted">
                    {group.totalCount}{' '}
                    {group.totalCount === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <div className="space-y-4">
                  {group.subtypeGroups.map(({ subtypeLabel, items }) => (
                    <div
                      key={`${group.typeLabel}-${subtypeLabel || 'default'}`}
                      className={
                        showSubtypeHeaders
                          ? 'space-y-2 border-l-2 border-hairline pl-4'
                          : ''
                      }
                    >
                      {showSubtypeHeaders ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-ink-secondary">
                            {subtypeLabel || 'Standard'}
                          </span>
                          <span className="text-badge text-ink-muted">
                            ({items.length})
                          </span>
                        </div>
                      ) : null}

                      <div className="divide-y divide-hairline rounded-subtle border border-hairline bg-pure">
                        {items.map((product) => {
                          const builtInModel = BUILT_IN_3D_MODELS.find(
                            (m) => m.url === (product.model_url || '').trim(),
                          );
                          const colorSwatches = product.variants
                            .map((v) => v.color_hex)
                            .filter((hex): hex is string => Boolean(hex))
                            .slice(0, 6);

                          return (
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
                                    {product.is_3d_enabled ? (
                                      <Badge variant="accent">
                                        {builtInModel
                                          ? builtInModel.label.replace(' (.glb)', '')
                                          : product.model_url?.trim()
                                            ? 'Custom GLB'
                                            : '3D On'}
                                      </Badge>
                                    ) : (
                                      <Badge variant="muted">2D Gallery</Badge>
                                    )}
                                    {product.has_variants &&
                                    product.variants.length > 0 ? (
                                      <Badge variant="success">
                                        {formatVariantCount(
                                          product.variants.length,
                                          product.variant_type,
                                        )}
                                      </Badge>
                                    ) : null}
                                    {product.is_featured ? (
                                      <Badge variant="success">Featured</Badge>
                                    ) : null}
                                  </div>

                                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                                    <span>
                                      {CATEGORY_LABELS[product.category]} ·
                                      Starting at{' '}
                                      <span className="font-medium text-ink">
                                        {formatCurrency(
                                          product.starting_price_inr,
                                          'INR',
                                        )}
                                      </span>
                                    </span>

                                    {colorSwatches.length > 0 ? (
                                      <span
                                        className="inline-flex items-center gap-1"
                                        aria-label="Variant colors"
                                      >
                                        {colorSwatches.map((hex, idx) => (
                                          <span
                                            key={`${hex}-${idx}`}
                                            className="h-3 w-3 rounded-pill border border-ink/20"
                                            style={{ backgroundColor: hex }}
                                          />
                                        ))}
                                      </span>
                                    ) : null}

                                    {product.has_variants &&
                                    product.variants.length > 0 ? (
                                      <span className="text-ink-muted">
                                        {product.variants
                                          .map((v) => v.name)
                                          .join(', ')}
                                      </span>
                                    ) : null}
                                  </div>

                                  <p className="mt-1 text-xs text-ink-muted">
                                    {product.dimensions}
                                  </p>
                                </div>
                              </div>

                              <div className="flex w-full items-center justify-between gap-4 border-t border-hairline pt-3 md:w-auto md:justify-end md:gap-5 md:border-t-0 md:pt-0">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setDeleteError(null);
                                    setProductToDelete(product);
                                  }}
                                  aria-label={`Delete ${product.title}`}
                                  title={`Delete ${product.title}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-studio-danger" />
                                </Button>

                                <div className="flex items-center gap-3">
                                  <VisibilitySwitch
                                    checked={product.is_published}
                                    onCheckedChange={(checked) =>
                                      onToggleField(product.id, {
                                        is_published: checked,
                                      })
                                    }
                                    aria-label={
                                      product.is_published
                                        ? `Hide ${product.title} from storefront`
                                        : `Publish ${product.title} to storefront`
                                    }
                                    title={
                                      product.is_published
                                        ? 'Visible on storefront (click to hide)'
                                        : 'Hidden from storefront (click to publish)'
                                    }
                                  />

                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => openEdit(product)}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                    Edit
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <ProductEditorDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingProduct={editingProduct}
        allProducts={products}
        onSave={onSaveProduct}
        onUploadImage={onUploadImage}
      />

      <Dialog
        open={Boolean(productToDelete)}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setProductToDelete(null);
            setDeleteError(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-medium text-ink">
                {productToDelete?.title}
              </span>
              ? This permanently removes the product and its engagement stats
              from your studio catalog.
            </DialogDescription>
          </DialogHeader>

          {deleteError ? (
            <p className="mb-4 text-xs font-medium text-studio-danger">
              {deleteError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => {
                setProductToDelete(null);
                setDeleteError(null);
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deleting}
              onClick={handleConfirmDelete}
            >
              {deleting ? 'Deleting...' : 'Delete Product'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </StudioPageShell>
  );
}
