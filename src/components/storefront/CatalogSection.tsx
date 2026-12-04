'use client';

import { RotateCcw, Search } from 'lucide-react';
import type { Product } from '@/lib/data/types';
import { useProducts } from '@/hooks/useProducts';
import { cn } from '@/lib/utils/cn';
import { AntiGravity } from '@/components/motif/AntiGravity';
import { ProductCard } from '@/components/motif/ProductCard';
import { SectionHeader } from '@/components/motif/SectionHeader';
import { Button } from '@/components/ui/Button';

interface CatalogSectionProps {
  products: Product[];
}

/**
 * Airy gallery collection grid segregated directly by specific Product Types
 * with variant count indicators and clean search filtering.
 */
export function CatalogSection({ products }: CatalogSectionProps) {
  const {
    filters,
    productTypes,
    variantsByParentId,
    filteredProducts,
    hasActiveFilters,
    setProductType,
    setSearch,
    resetFilters,
  } = useProducts(products);

  const typeTabs: Array<{ id: string; label: string }> = [
    { id: 'all', label: 'All Works' },
    ...productTypes.map((typeLabel) => ({ id: typeLabel, label: typeLabel })),
  ];

  return (
    <section
      id="catalog"
      className="mx-auto w-full max-w-studio px-gutter py-section"
    >
      <AntiGravity preset="fade-up">
        <SectionHeader
          title="The Collection"
          description="Browse by specific print surface or object type—inspect supported items in daylight 3D, test your own photograph, or switch across finishes and variants."
        />
      </AntiGravity>

      {/* Flat Segregated Product Type Filter Strip */}
      <AntiGravity preset="fade-up" delay={0.04}>
        <div className="mb-14 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {typeTabs.map((tab) => {
              const isSelected =
                filters.productType.toLowerCase() === tab.id.toLowerCase();
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setProductType(tab.id)}
                  className={cn(
                    'rounded-pill px-4 py-2 text-xs font-medium transition-all',
                    isSelected
                      ? 'bg-ink text-paper'
                      : 'bg-surface/80 text-ink-secondary hover:bg-surface hover:text-ink',
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                value={filters.search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search prints, mugs, acrylic..."
                aria-label="Search collection"
                className="w-full border-b border-hairline bg-transparent py-2 pl-6 pr-2 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
              />
            </div>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            ) : null}
          </div>
        </div>
      </AntiGravity>

      {/* Gallery Grid with Intentional Editorial Breathing Room */}
      {filteredProducts.length === 0 ? (
        <div className="py-section-sm text-center">
          <p className="font-display text-xl font-medium text-ink">
            No matching pieces found.
          </p>
          <p className="mt-2 text-sm text-ink-secondary">
            Clear your search or filter to view the full studio collection.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-6"
            onClick={resetFilters}
          >
            Show All Works
          </Button>
        </div>
      ) : (
        <AntiGravity
          preset="stagger"
          className="grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredProducts.map((product, index) => (
            <AntiGravity
              key={product.id}
              preset="item"
              className={cn(index % 3 === 1 && 'lg:translate-y-8')}
            >
              <ProductCard
                product={product}
                variantCount={(variantsByParentId.get(product.id) ?? []).length}
              />
            </AntiGravity>
          ))}
        </AntiGravity>
      )}
    </section>
  );
}
