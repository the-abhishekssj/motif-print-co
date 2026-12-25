import Image from 'next/image';
import Link from 'next/link';
import type { Product } from '@/lib/data/types';
import { formatCurrency } from '@/lib/utils/format';

interface HeroShowcaseProps {
  products: Product[];
}

/**
 * Selects up to 4 representative catalog items across distinct product types
 * and imagery so the hero highlights Motif Print Co.'s full craft range.
 */
function pickShowcaseProducts(products: Product[], limit = 4): Product[] {
  if (products.length <= limit) return products;

  const prioritized = [...products].sort((a, b) => {
    const scoreA =
      (a.has_variants ? 4 : 0) +
      (a.is_featured ? 2 : 0) +
      (a.is_3d_enabled ? 1 : 0);
    const scoreB =
      (b.has_variants ? 4 : 0) +
      (b.is_featured ? 2 : 0) +
      (b.is_3d_enabled ? 1 : 0);
    return scoreB - scoreA;
  });

  const selected: Product[] = [];
  const usedIds = new Set<string>();
  const usedTypes = new Set<string>();
  const usedImages = new Set<string>();

  const tryAdd = (
    requireUniqueType: boolean,
    requireUniqueImage: boolean,
  ) => {
    for (const item of prioritized) {
      if (selected.length >= limit) break;
      if (usedIds.has(item.id)) continue;

      const typeKey = item.product_type.trim().toLowerCase();
      const imageKey = item.image_url.trim();
      if (requireUniqueType && usedTypes.has(typeKey)) continue;
      if (requireUniqueImage && usedImages.has(imageKey)) continue;

      selected.push(item);
      usedIds.add(item.id);
      if (typeKey) usedTypes.add(typeKey);
      if (imageKey) usedImages.add(imageKey);
    }
  };

  tryAdd(true, true);
  tryAdd(true, false);
  tryAdd(false, false);

  return selected;
}

/**
 * Fast-loading 2x2 architectural showcase grid displaying distinct product
 * categories, color swatches, live prices, and 3D indicators above the fold.
 */
export function HeroShowcase({ products }: HeroShowcaseProps) {
  const showcaseItems = pickShowcaseProducts(products, 4);

  if (showcaseItems.length === 0) return null;

  return (
    <div className="w-full">
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {showcaseItems.map((item, index) => {
          const swatches = item.has_variants
            ? item.variants
                .map((v) => v.color_hex)
                .filter((hex): hex is string => Boolean(hex))
                .slice(0, 4)
            : [];

          return (
            <Link
              key={item.id}
              href={`/products/${item.slug}`}
              className="group flex flex-col overflow-hidden rounded-subtle border border-hairline bg-pure shadow-soft transition-all duration-300 hover:border-ink/40 hover:shadow-elevated"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
                <Image
                  src={item.image_url}
                  alt={item.title}
                  fill
                  priority={index < 2}
                  sizes="(max-width: 1024px) 46vw, 270px"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />

                {swatches.length > 0 ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-pill bg-pure/90 px-2 py-1 shadow-soft backdrop-blur-sm"
                  >
                    {swatches.map((hex, swatchIndex) => (
                      <span
                        key={`${hex}-${swatchIndex}`}
                        className="h-2.5 w-2.5 rounded-pill border border-ink/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                ) : null}

                {item.is_3d_enabled ? (
                  <span className="absolute right-3 top-3 rounded-pill bg-pure/90 px-2 py-1 text-badge font-medium text-ink shadow-soft backdrop-blur-sm">
                    3D
                  </span>
                ) : null}
              </div>

              <div className="space-y-1 border-t border-hairline/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-badge font-medium text-ink-muted">
                    {item.has_subtype && item.product_subtype
                      ? `${item.product_type} · ${item.product_subtype}`
                      : item.product_type}
                  </span>
                  <span className="shrink-0 text-xs font-medium text-ink">
                    {formatCurrency(item.starting_price_inr, 'INR')}
                  </span>
                </div>
                <p className="truncate font-display text-xs font-medium tracking-tight text-ink transition-opacity group-hover:opacity-75 sm:text-sm">
                  {item.title}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
