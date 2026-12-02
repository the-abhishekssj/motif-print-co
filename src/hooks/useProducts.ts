'use client';

import { useMemo, useState } from 'react';
import type {
  Product,
  ProductCategory,
  ProductOrientation,
  ProductTone,
} from '@/lib/data/types';

export interface ProductFilters {
  category: ProductCategory | 'all';
  orientation: ProductOrientation | 'all';
  tone: ProductTone | 'all';
  search: string;
}

const DEFAULT_FILTERS: ProductFilters = {
  category: 'all',
  orientation: 'all',
  tone: 'all',
  search: '',
};

/**
 * Encapsulates catalog filtering logic across category, orientation, tonal palette, and search query.
 */
export function useProducts(products: Product[]) {
  const [filters, setFilters] = useState<ProductFilters>(DEFAULT_FILTERS);

  const filteredProducts = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return products.filter((product) => {
      if (filters.category !== 'all' && product.category !== filters.category) {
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
        const haystack =
          `${product.title} ${product.subtitle} ${product.material_spec} ${product.description}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [products, filters]);

  const setCategory = (category: ProductCategory | 'all') =>
    setFilters((prev) => ({ ...prev, category }));

  const setOrientation = (orientation: ProductOrientation | 'all') =>
    setFilters((prev) => ({ ...prev, orientation }));

  const setTone = (tone: ProductTone | 'all') =>
    setFilters((prev) => ({ ...prev, tone }));

  const setSearch = (search: string) =>
    setFilters((prev) => ({ ...prev, search }));

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const hasActiveFilters =
    filters.category !== 'all' ||
    filters.orientation !== 'all' ||
    filters.tone !== 'all' ||
    filters.search.trim().length > 0;

  return {
    filters,
    filteredProducts,
    hasActiveFilters,
    setCategory,
    setOrientation,
    setTone,
    setSearch,
    resetFilters,
  };
}
