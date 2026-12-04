import Image from 'next/image';
import Link from 'next/link';
import type { Product } from '@/lib/data/types';
import { formatCurrency } from '@/lib/utils/format';

interface ProductCardProps {
  product: Product;
  variantCount?: number;
}

/**
 * Borderless museum-gallery product placard pairing crisp architectural framing
 * with quiet typography, variant counts, and 3D/photo inspection badges.
 */
export function ProductCard({ product, variantCount = 0 }: ProductCardProps) {
  const hoverCta = product.is_3d_enabled
    ? 'Inspect 3D →'
    : variantCount > 0
      ? 'View Options →'
      : 'View Details →';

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
        {variantCount > 0 ? (
          <span className="absolute left-4 top-4 rounded-pill bg-pure/90 px-3 py-1 text-badge font-medium text-ink shadow-soft backdrop-blur-sm">
            {variantCount + 1} styles
          </span>
        ) : null}
        <span className="absolute bottom-4 right-4 rounded-pill bg-pure/90 px-3.5 py-1.5 text-xs font-medium text-ink opacity-0 shadow-soft backdrop-blur-sm transition-all duration-300 group-hover:opacity-100">
          {hoverCta}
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
        {product.variant_label ? ` · ${product.variant_label}` : ''} ·{' '}
        {product.subtitle}
      </p>
    </Link>
  );
}
