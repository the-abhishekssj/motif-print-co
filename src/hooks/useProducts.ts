'use client';

import { useMemo, useState } from 'react';
import type {
  Product,
  ProductCategory,
  ProductOrientation,
  ProductTone,
} from '@/lib/data/types';
import { collectProductTypes } from '@/lib/theme/tokens';

export interface ProductFilters {
  category: ProductCategory | 'all';
  productType: string;
  orientation: ProductOrientation | 'all';
  tone: ProductTone | 'all';
  search: string;
}

const DEFAULT_FILTERS: ProductFilters = {
  category: 'all',
  productType: 'all',
  orientation: 'all',
  tone: 'all',
  search: '',
};

/**
 * Encapsulates catalog visibility, segregated product-type filtering,
 * variant grouping counts, and variant-aware search.
 */
export function useProducts(products: Product[]) {
  const [filters, setFilters] = useState<ProductFilters>(DEFAULT_FILTERS);

  const { catalogProducts, variantsByParentId } = useMemo(() => {
    const byParent = new Map<string, Product[]>();
    for (const product of products) {
      if (product.parent_product_id) {
        const list = byParent.get(product.parent_product_id) ?? [];
        list.push(product);
        byParent.set(product.parent_product_id, list);
      }
    }

    const visible = products.filter(
      (product) => !product.parent_product_id || product.show_in_catalog,
    );

    return {
      catalogProducts: visible,
      variantsByParentId: byParent,
    };
  }, [products]);

  const productTypes = useMemo(
    () => collectProductTypes(catalogProducts, false),
    [catalogProducts],
  );

  const filteredProducts = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const targetType = filters.productType.trim().toLowerCase();

    return catalogProducts.filter((product) => {
      if (filters.category !== 'all' && product.category !== filters.category) {
        return false;
      }
      if (
        filters.productType !== 'all' &&
        product.product_type.toLowerCase() !== targetType
      ) {
        return false;
      }
      if (
        filters.orientation !== 'all' &&
        product.orientation !== filters.orientation
      ) {
        return false;
      }
      if (filters.tone !== 'all' && product.tone !== filters.tone) {
        return false;
      }
      if (query) {
        const childHaystack = (variantsByParentId.get(product.id) ?? [])
          .map(
            (child) =>
              `${child.title} ${child.variant_label} ${child.product_type} ${child.finishes.join(' ')}`,
          )
          .join(' ');
        const haystack =
          `${product.title} ${product.subtitle} ${product.product_type} ${product.variant_label} ${product.material_spec} ${product.description} ${product.finishes.join(' ')} ${childHaystack}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [catalogProducts, variantsByParentId, filters]);

  const setCategory = (category: ProductCategory | 'all') =>
    setFilters((prev) => ({ ...prev, category }));

  const setProductType = (productType: string) =>
    setFilters((prev) => ({ ...prev, productType }));

  const setOrientation = (orientation: ProductOrientation | 'all') =>
    setFilters((prev) => ({ ...prev, orientation }));

  const setTone = (tone: ProductTone | 'all') =>
    setFilters((prev) => ({ ...prev, tone }));

  const setSearch = (search: string) =>
    setFilters((prev) => ({ ...prev, search }));

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const hasActiveFilters =
    filters.category !== 'all' ||
    filters.productType !== 'all' ||
    filters.orientation !== 'all' ||
    filters.tone !== 'all' ||
    filters.search.trim().length > 0;

  return {
    filters,
    productTypes,
    variantsByParentId,
    filteredProducts,
    hasActiveFilters,
    setCategory,
    setProductType,
    setOrientation,
    setTone,
    setSearch,
    resetFilters,
  };
}
