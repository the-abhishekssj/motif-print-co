'use client';

import { useMemo, useState } from 'react';
import type {
  Product,
  ProductCategory,
  ProductOrientation,
  ProductTone,
} from '@/lib/data/types';
import {
  collectProductTypes,
  collectSubtypesForType,
} from '@/lib/theme/tokens';

export interface ProductFilters {
  category: ProductCategory | 'all';
  productType: string;
  productSubtype: string;
  orientation: ProductOrientation | 'all';
  tone: ProductTone | 'all';
  search: string;
}

const DEFAULT_FILTERS: ProductFilters = {
  category: 'all',
  productType: 'all',
  productSubtype: 'all',
  orientation: 'all',
  tone: 'all',
  search: '',
};

/**
 * Encapsulates catalog filtering across segregated Product Types,
 * Product Sub-types, variant-aware search, and studio attributes.
 */
export function useProducts(products: Product[]) {
  const [filters, setFilters] = useState<ProductFilters>(DEFAULT_FILTERS);

  const productTypes = useMemo(
    () => collectProductTypes(products, false),
    [products],
  );

  const subtypesForActiveType = useMemo(() => {
    if (filters.productType === 'all') return [];
    return collectSubtypesForType(products, filters.productType, false);
  }, [products, filters.productType]);

  const filteredProducts = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const targetType = filters.productType.trim().toLowerCase();
    const targetSubtype = filters.productSubtype.trim().toLowerCase();

    return products.filter((product) => {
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
        filters.productSubtype !== 'all' &&
        (!product.has_subtype ||
          product.product_subtype.toLowerCase() !== targetSubtype)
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
        const variantNames = product.variants.map((v) => v.name).join(' ');
        const haystack =
          `${product.title} ${product.subtitle} ${product.product_type} ${product.product_subtype} ${product.variant_type} ${variantNames} ${product.material_spec} ${product.description} ${product.finishes.join(' ')}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [products, filters]);

  const setCategory = (category: ProductCategory | 'all') =>
    setFilters((prev) => ({ ...prev, category }));

  const setProductType = (productType: string) =>
    setFilters((prev) => ({
      ...prev,
      productType,
      productSubtype: 'all',
    }));

  const setProductSubtype = (productSubtype: string) =>
    setFilters((prev) => ({ ...prev, productSubtype }));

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
    filters.productSubtype !== 'all' ||
    filters.orientation !== 'all' ||
    filters.tone !== 'all' ||
    filters.search.trim().length > 0;

  return {
    filters,
    productTypes,
    subtypesForActiveType,
    filteredProducts,
    hasActiveFilters,
    setCategory,
    setProductType,
    setProductSubtype,
    setOrientation,
    setTone,
    setSearch,
    resetFilters,
  };
}
