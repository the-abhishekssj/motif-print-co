import Image from 'next/image';
import Link from 'next/link';
import type { Product } from '@/lib/data/types';
import { formatVariantCount } from '@/lib/theme/tokens';
import { formatCurrency } from '@/lib/utils/format';

interface ProductCardProps {
  product: Product;
}

/**
 * Borderless museum-gallery product placard pairing crisp architectural framing
 * with quiet typography, sub-type indicator, color swatch dots, and 3D/photo callout.
 */
export function ProductCard({ product }: ProductCardProps) {
  const hasVariants = product.has_variants && product.variants.length > 0;
  const colorSwatches = product.variants
    .map((v) => v.color_hex)
    .filter((hex): hex is string => Boolean(hex))
    .slice(0, 4);

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface">
        <Image
          src={product.image_url}
          alt={product.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        {hasVariants ? (
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-pill bg-pure/90 px-3 py-1 text-badge font-medium text-ink shadow-soft backdrop-blur-sm">
            {colorSwatches.length > 0 ? (
              <span className="flex items-center gap-1" aria-hidden="true">
                {colorSwatches.map((hex, index) => (
                  <span
                    key={`${hex}-${index}`}
                    className="h-2.5 w-2.5 rounded-pill border border-ink/20"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
            ) : null}
            <span>
              {formatVariantCount(product.variants.length, product.variant_type)}
            </span>
          </span>
        ) : null}
        <span className="absolute bottom-4 right-4 rounded-pill bg-pure/90 px-3.5 py-1.5 text-xs font-medium text-ink opacity-0 shadow-soft backdrop-blur-sm transition-all duration-300 group-hover:opacity-100">
          {product.is_3d_enabled ? 'Inspect 3D →' : 'View Product →'}
        </span>
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="font-display text-base font-medium tracking-tight text-ink transition-opacity group-hover:opacity-70">
          {product.title}
        </h3>
        <span className="shrink-0 text-sm font-medium text-ink">
          {formatCurrency(product.starting_price_inr, 'INR')}
        </span>
      </div>

      <p className="mt-1 text-sm text-ink-muted">
        {product.product_type}
        {product.has_subtype && product.product_subtype
          ? ` · ${product.product_subtype}`
          : ''}{' '}
        · {product.subtitle}
      </p>
    </Link>
  );
}
