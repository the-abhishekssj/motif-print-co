'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, MessageCircle, PhoneCall } from 'lucide-react';
import type { Product, StudioSettings } from '@/lib/data/types';
import { useProductTelemetry } from '@/hooks/useProductTelemetry';
import { MODEL_TYPE_LABELS, ORIENTATION_LABELS } from '@/lib/theme/tokens';
import { cn } from '@/lib/utils/cn';
import {
  buildTelUrl,
  buildWhatsAppUrl,
  formatCurrency,
} from '@/lib/utils/format';
import { AntiGravity } from '@/components/motif/AntiGravity';
import { InquiryForm } from '@/components/motif/InquiryForm';
import { ProductCard } from '@/components/motif/ProductCard';
import { ProductStage } from '@/components/three/ProductStage';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';

interface ProductDetailClientProps {
  product: Product;
  relatedProducts: Product[];
  settings: StudioSettings;
}

/**
 * Monochrome gallery product detail layout with interactive in-product Variant selection
 * (for example Colors / Sizes with per-variant photos & pricing), finish swatches,
 * and 3D or Photo Gallery + 2D inspection stage.
 */
export function ProductDetailClient({
  product,
  relatedProducts,
  settings,
}: ProductDetailClientProps) {
  const initialVariantId =
    product.has_variants && product.variants.length > 0
      ? product.variants[0].id
      : null;

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    initialVariantId,
  );
  const [selectedFinish, setSelectedFinish] = useState<string>(
    product.finishes[0] || '',
  );
  const [quoteOpen, setQuoteOpen] = useState(false);

  const { getSessionId, trackContactClick } = useProductTelemetry(product.id);

  const selectedVariant = useMemo(
    () =>
      product.has_variants
        ? (product.variants.find((v) => v.id === selectedVariantId) ?? null)
        : null,
    [product.has_variants, product.variants, selectedVariantId],
  );

  const activePrice =
    selectedVariant?.price_inr !== undefined &&
    selectedVariant?.price_inr !== null
      ? selectedVariant.price_inr
      : product.starting_price_inr;

  const activeDefaultImage = selectedVariant?.image_url || product.image_url;

  const combinedGallery = useMemo(() => {
    const extraGallery = product.gallery_urls.filter(
      (url) => url !== product.image_url,
    );
    const raw = selectedVariant?.image_url
      ? [selectedVariant.image_url, ...extraGallery]
      : [product.image_url, ...extraGallery];
    return Array.from(new Set(raw.filter(Boolean)));
  }, [selectedVariant, product.image_url, product.gallery_urls]);

  const activeOptionLabel = [selectedVariant?.name, selectedFinish]
    .filter(Boolean)
    .join(' · ');

  const inquiryProductTitle =
    product.has_subtype && product.product_subtype
      ? `${product.title} (${product.product_subtype})`
      : product.title;

  const whatsappHref = buildWhatsAppUrl({
    phone: settings.whatsapp_number,
    productTitle: inquiryProductTitle,
    finish: activeOptionLabel || undefined,
  });

  return (
    <div className="mx-auto w-full max-w-studio px-gutter py-section-sm">
      <div className="mb-10 flex items-center justify-between gap-4">
        <Link
          href="/#catalog"
          className="inline-flex items-center gap-2 text-sm text-ink-secondary transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Collection
        </Link>
        <span className="text-xs text-ink-muted">
          {product.product_type}
          {product.has_subtype && product.product_subtype
            ? ` · ${product.product_subtype}`
            : ''}
        </span>
      </div>

      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16 lg:items-start">
        {/* Left Sunlit 3D / Photo Gallery Stage */}
        <div className="lg:col-span-7">
          <AntiGravity preset="float">
            <ProductStage
              title={product.title}
              modelType={product.model_type}
              modelUrl={product.model_url}
              modelPrintAspect={product.model_print_aspect}
              is3DEnabled={product.is_3d_enabled}
              defaultImageUrl={activeDefaultImage}
              galleryUrls={combinedGallery}
              selectedFinish={activeOptionLabel || selectedFinish}
              selectedColorHex={selectedVariant?.color_hex}
              selectedVariantName={selectedVariant?.name}
              allowRoomView={product.category === 'prints-frames'}
            />
          </AntiGravity>
        </div>

        {/* Right Calm Specification & Outreach Column */}
        <div className="lg:col-span-5">
          <AntiGravity preset="fade-up" delay={0.06} className="space-y-8">
            <div>
              <h1 className="font-display text-display-md font-medium tracking-tight text-ink">
                {product.title}
              </h1>
              {product.subtitle ? (
                <p className="mt-2 text-sm text-ink-secondary">
                  {product.subtitle}
                </p>
              ) : null}

              <div className="mt-6 flex items-baseline gap-3 border-y border-hairline py-4">
                <span className="font-display text-2xl font-medium text-ink">
                  {formatCurrency(activePrice, 'INR')}
                </span>
                <span className="text-xs text-ink-muted">
                  starting · custom photo print included
                </span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-ink-secondary">
              {product.description}
            </p>

            {/* Variant Picker (e.g. Colors / Sizes inside the product) */}
            {product.has_variants && product.variants.length > 0 ? (
              <div className="space-y-3">
                <span className="block text-xs font-medium text-ink-muted">
                  {product.variant_type || 'Variant'}:{' '}
                  <strong className="font-medium text-ink">
                    {selectedVariant?.name}
                  </strong>
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const isSelected = variant.id === selectedVariant?.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={cn(
                          'inline-flex items-center gap-2 rounded-pill px-3 py-2 text-xs font-medium transition-all',
                          isSelected
                            ? 'bg-ink text-paper'
                            : 'border border-hairline bg-pure text-ink-secondary hover:border-ink/40 hover:text-ink',
                        )}
                      >
                        {variant.color_hex ? (
                          <span
                            aria-hidden="true"
                            className={cn(
                              'h-3.5 w-3.5 shrink-0 rounded-pill border',
                              isSelected
                                ? 'border-paper/40'
                                : 'border-ink/20',
                            )}
                            style={{ backgroundColor: variant.color_hex }}
                          />
                        ) : null}
                        <span>{variant.name}</span>
                        {variant.price_inr !== undefined &&
                        variant.price_inr !== null &&
                        variant.price_inr !== product.starting_price_inr ? (
                          <span
                            className={cn(
                              'text-badge',
                              isSelected ? 'text-paper/80' : 'text-ink-muted',
                            )}
                          >
                            {formatCurrency(variant.price_inr, 'INR')}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Material / Finish Swatches */}
            {product.finishes.length > 0 ? (
              <div className="space-y-3">
                <span className="block text-xs font-medium text-ink-muted">
                  Finish Preview
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.finishes.map((finish) => (
                    <button
                      key={finish}
                      type="button"
                      onClick={() => setSelectedFinish(finish)}
                      className={cn(
                        'rounded-pill px-4 py-2 text-xs font-medium transition-all',
                        selectedFinish === finish
                          ? 'bg-ink text-paper'
                          : 'border border-hairline bg-pure text-ink-secondary hover:border-ink/40 hover:text-ink',
                      )}
                    >
                      {finish}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Clean Hairline Spec Rows */}
            <div className="divide-y divide-hairline border-y border-hairline text-sm">
              <div className="flex justify-between gap-4 py-3">
                <span className="text-ink-muted">Product Type</span>
                <span className="text-right text-ink">
                  {product.product_type}
                </span>
              </div>
              {product.has_subtype && product.product_subtype ? (
                <div className="flex justify-between gap-4 py-3">
                  <span className="text-ink-muted">Sub-type</span>
                  <span className="text-right text-ink">
                    {product.product_subtype}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between gap-4 py-3">
                <span className="text-ink-muted">Dimensions</span>
                <span className="text-right text-ink">
                  {product.dimensions || 'Custom to order'}
                </span>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <span className="text-ink-muted">Material</span>
                <span className="text-right text-ink">
                  {product.material_spec || 'Archival studio grade'}
                </span>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <span className="text-ink-muted">Preview</span>
                <span className="text-right text-ink">
                  {product.is_3d_enabled
                    ? `${MODEL_TYPE_LABELS[product.model_type]} · ${ORIENTATION_LABELS[product.orientation]} · 3D & 2D`
                    : 'Product Gallery · 2D Photo Preview'}
                </span>
              </div>
            </div>

            {/* Direct Contact Pill CTA Stack */}
            <div className="space-y-3 pt-1">
              <Button variant="primary" size="lg" className="w-full" asChild>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackContactClick('whatsapp_click')}
                >
                  <MessageCircle className="h-4 w-4" />
                  Print Your Photo via WhatsApp
                </a>
              </Button>

              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" size="md" asChild>
                  <a
                    href={buildTelUrl(settings.phone)}
                    onClick={() => trackContactClick('call_click')}
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    Call Studio
                  </a>
                </Button>

                <Dialog open={quoteOpen} onOpenChange={setQuoteOpen}>
                  <DialogTrigger asChild>
                    <Button variant="secondary" size="md">
                      Request Quote
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Request Custom Print Quote</DialogTitle>
                      <DialogDescription>
                        Share your contact info and print requirements. Our studio
                        team will follow up directly.
                      </DialogDescription>
                    </DialogHeader>
                    <InquiryForm
                      key={`${product.id}-${activeOptionLabel}`}
                      productId={product.id}
                      productTitle={inquiryProductTitle}
                      preferredFinish={activeOptionLabel || selectedFinish}
                      sessionId={getSessionId()}
                    />
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-ink-muted">
              Visit us in person at {settings.address} ({settings.hours}).
            </p>
          </AntiGravity>
        </div>
      </div>

      {/* Related Studio Offerings */}
      {relatedProducts.length > 0 ? (
        <section className="mt-section border-t border-hairline pt-section-sm">
          <div className="mb-10 flex items-baseline justify-between">
            <h2 className="font-display text-2xl font-medium text-ink">
              More Print Surfaces
            </h2>
            <Link
              href="/#catalog"
              className="text-sm text-ink-secondary underline underline-offset-4 hover:text-ink"
            >
              View All
            </Link>
          </div>
          <div className="grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
