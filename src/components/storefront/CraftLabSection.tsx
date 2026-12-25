'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Product, StudioSettings } from '@/lib/data/types';
import { cn } from '@/lib/utils/cn';
import { buildWhatsAppUrl, formatCurrency } from '@/lib/utils/format';
import { AntiGravity } from '@/components/motif/AntiGravity';
import { SectionHeader } from '@/components/motif/SectionHeader';
import { ProductStage } from '@/components/three/ProductStage';
import { Button } from '@/components/ui/Button';

interface CraftLabSectionProps {
  products: Product[];
  settings: StudioSettings;
}

/**
 * Editorial 3D object showcase pairing a quiet typographic index of 3D-enabled pieces
 * with a sunlit interactive 3D plinth and live finish switching.
 */
export function CraftLabSection({ products, settings }: CraftLabSectionProps) {
  const interactiveProducts = products.filter((p) => p.is_3d_enabled);
  const [activeId, setActiveId] = useState<string>(
    interactiveProducts[1]?.id || interactiveProducts[0]?.id || '',
  );
  const activeProduct =
    interactiveProducts.find((p) => p.id === activeId) ||
    interactiveProducts[0];
  const [selectedFinish, setSelectedFinish] = useState<string | undefined>(
    activeProduct?.finishes[0],
  );

  if (!activeProduct) return null;

  const activeFinish =
    selectedFinish && activeProduct.finishes.includes(selectedFinish)
      ? selectedFinish
      : activeProduct.finishes[0];

  return (
    <section
      id="craft-lab"
      className="border-y border-hairline bg-surface/40"
    >
      <div className="mx-auto w-full max-w-studio px-gutter py-section">
        <AntiGravity preset="fade-up">
          <SectionHeader
            title="Inspect Every Surface in 3D"
            description="Switch across mugs, mason jars, insulated flasks, framed canvases, tote bags, tees, and optical acrylic—or upload a photograph locally to see it wrapped live."
          />
        </AntiGravity>

        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16 lg:items-start">
          {/* Clean Hairline Typographic Index */}
          <div className="min-w-0 divide-y divide-hairline border-t border-hairline lg:col-span-5">
            {interactiveProducts.map((item) => {
              const isSelected = item.id === activeProduct.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveId(item.id);
                    setSelectedFinish(item.finishes[0]);
                  }}
                  className={cn(
                    'group flex w-full items-start gap-3 py-5 text-left transition-colors',
                    isSelected ? 'text-ink' : 'text-ink-muted hover:text-ink',
                  )}
                >
                  <span className="flex h-7 shrink-0 items-center">
                    <span
                      className={cn(
                        'h-2 w-2 rounded-pill transition-all',
                        isSelected
                          ? 'scale-100 bg-ink'
                          : 'scale-0 bg-transparent',
                      )}
                    />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="min-w-0 font-display text-lg font-medium tracking-tight">
                        {item.title}
                      </span>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-sm font-medium">
                          {formatCurrency(item.starting_price_inr, 'INR')}
                        </span>
                        <ArrowRight
                          className={cn(
                            'h-4 w-4 transition-transform duration-200',
                            isSelected
                              ? 'translate-x-0 text-ink'
                              : '-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-60',
                          )}
                        />
                      </div>
                    </div>

                    <span className="mt-1 block text-xs text-ink-muted">
                      {item.product_type}
                      {item.has_subtype && item.product_subtype
                        ? ` · ${item.product_subtype}`
                        : ''}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Sunlit 3D Stage & Finish Pills */}
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <ProductStage
              title={activeProduct.title}
              modelType={activeProduct.model_type}
              modelUrl={activeProduct.model_url}
              modelPrintAspect={activeProduct.model_print_aspect}
              is3DEnabled={activeProduct.is_3d_enabled}
              defaultImageUrl={activeProduct.image_url}
              galleryUrls={activeProduct.gallery_urls}
              selectedFinish={activeFinish}
              selectedColorHex={
                activeProduct.has_variants
                  ? activeProduct.variants[0]?.color_hex
                  : undefined
              }
              selectedVariantName={
                activeProduct.has_variants
                  ? activeProduct.variants[0]?.name
                  : undefined
              }
              allowRoomView={activeProduct.category === 'prints-frames'}
            />

            <div className="flex flex-col justify-between gap-6 border-t border-hairline pt-6 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2">
                {activeProduct.finishes.map((finish) => (
                  <button
                    key={finish}
                    type="button"
                    onClick={() => setSelectedFinish(finish)}
                    className={cn(
                      'rounded-pill px-3 py-2 text-xs font-medium transition-all',
                      activeFinish === finish
                        ? 'bg-ink text-paper'
                        : 'border border-hairline bg-pure text-ink-secondary hover:border-ink/40 hover:text-ink',
                    )}
                  >
                    {finish}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/products/${activeProduct.slug}`}>
                    View Details →
                  </Link>
                </Button>
                <Button variant="primary" size="sm" asChild>
                  <a
                    href={buildWhatsAppUrl({
                      phone: settings.whatsapp_number,
                      productTitle: activeProduct.title,
                      finish: activeFinish,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Inquire on WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
