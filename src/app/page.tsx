import type { Metadata } from 'next';
import Link from 'next/link';
import { getProducts, getStudioSettings } from '@/lib/data/repository';
import {
  buildLocalBusinessSchema,
  serializeJsonLd,
} from '@/lib/seo/structuredData';
import {
  buildTelUrl,
  buildWhatsAppUrl,
  getSiteUrl,
} from '@/lib/utils/format';
import { AntiGravity } from '@/components/motif/AntiGravity';
import { InquiryForm } from '@/components/motif/InquiryForm';
import { SectionHeader } from '@/components/motif/SectionHeader';
import { SiteFooter } from '@/components/motif/SiteFooter';
import { SiteHeader } from '@/components/motif/SiteHeader';
import { CatalogSection } from '@/components/storefront/CatalogSection';
import { CraftLabSection } from '@/components/storefront/CraftLabSection';
import { ProductStage } from '@/components/three/ProductStage';
import { Button } from '@/components/ui/Button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
};

export default async function HomePage() {
  const [products, settings] = await Promise.all([
    getProducts(),
    getStudioSettings(),
  ]);
  const localBusinessJsonLd = serializeJsonLd(
    buildLocalBusinessSchema(settings, getSiteUrl()),
  );

  const heroProduct =
    products.find((p) => p.is_3d_enabled && p.model_type === 'mug') ||
    products.find((p) => p.is_3d_enabled) ||
    products[0];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: localBusinessJsonLd }}
      />
      <SiteHeader settings={settings} />

      <main className="flex-1">
        {/* Spacious Monochrome Editorial Hero */}
        <section className="mx-auto grid min-h-[78vh] max-w-studio items-center gap-12 px-gutter py-section-sm lg:grid-cols-12 lg:gap-16 xl:gap-24">
          <div className="lg:col-span-6">
            <AntiGravity preset="fade-up">
              <h1 className="font-display text-display-xl font-medium tracking-tight text-ink">
                Photographs, given physical permanence.
              </h1>

              <p className="mt-6 max-w-lg text-base leading-relaxed text-ink-secondary sm:text-lg">
                {settings.studio_name} prints your personal photography onto
                museum cotton rag frames, textured canvases, ceramic mugs,
                frosted mason jars, flasks, apparel, and optical acrylics.
              </p>

              <div className="mt-8 grid w-full max-w-md grid-cols-2 gap-3">
                <Button variant="primary" size="lg" className="w-full" asChild>
                  <Link href="#catalog">Explore</Link>
                </Button>
                <Button variant="outline" size="lg" className="w-full" asChild>
                  <Link href="#contact">Contact</Link>
                </Button>
              </div>
            </AntiGravity>
          </div>

          <div className="lg:col-span-6">
            <AntiGravity
              preset="float"
              delay={0.08}
              className="w-full lg:ml-auto lg:max-w-lg"
            >
              {heroProduct ? (
                <ProductStage
                  title={heroProduct.title}
                  modelType={heroProduct.model_type}
                  modelUrl={heroProduct.model_url}
                  modelPrintAspect={heroProduct.model_print_aspect}
                  is3DEnabled={heroProduct.is_3d_enabled}
                  defaultImageUrl={heroProduct.image_url}
                  galleryUrls={heroProduct.gallery_urls}
                  selectedFinish={heroProduct.finishes[0]}
                  selectedColorHex={
                    heroProduct.has_variants
                      ? heroProduct.variants[0]?.color_hex
                      : undefined
                  }
                  selectedVariantName={
                    heroProduct.has_variants
                      ? heroProduct.variants[0]?.name
                      : undefined
                  }
                  compact
                />
              ) : null}
            </AntiGravity>
          </div>
        </section>

        {/* Collection Lookbook Grid */}
        <CatalogSection products={products} />

        {/* Interactive 3D Object Studio */}
        <CraftLabSection products={products} settings={settings} />

        {/* Walk-In Studio & Direct Quote Contact */}
        <section
          id="contact"
          className="mx-auto w-full max-w-studio px-gutter py-section"
        >
          <AntiGravity preset="fade-up">
            <SectionHeader
              title="Visit or Contact the Studio"
              description="We inspect every photograph for print resolution and color balance before production. Reach us directly via WhatsApp, phone, or stop by the workshop."
            />
          </AntiGravity>

          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16 xl:gap-20">
            <AntiGravity preset="fade-up" className="lg:col-span-5">
              <div className="space-y-8 border-t border-hairline pt-8">
                <div>
                  <span className="text-xs font-medium text-ink-muted">
                    Workshop Address
                  </span>
                  <p className="mt-2 text-base text-ink">{settings.address}</p>
                </div>

                <div>
                  <span className="text-xs font-medium text-ink-muted">
                    Studio Hours
                  </span>
                  <p className="mt-2 text-base text-ink">{settings.hours}</p>
                </div>

                <div>
                  <span className="text-xs font-medium text-ink-muted">
                    Direct Line
                  </span>
                  <a
                    href={buildTelUrl(settings.phone)}
                    className="mt-2 block text-base font-medium text-ink underline underline-offset-4 hover:opacity-70"
                  >
                    {settings.phone}
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Button variant="outline" asChild>
                    <a
                      href={buildWhatsAppUrl({ phone: settings.whatsapp_number })}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      WhatsApp Studio
                    </a>
                  </Button>
                  <a
                    href={settings.maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-ink underline underline-offset-4 transition-opacity hover:opacity-70"
                  >
                    Open in Maps →
                  </a>
                </div>
              </div>
            </AntiGravity>

            <AntiGravity preset="fade-up" delay={0.08} className="lg:col-span-7">
              <div className="rounded-subtle bg-pure p-card shadow-soft">
                <h3 className="mb-6 font-display text-xl font-medium text-ink">
                  Request Custom Print Pricing
                </h3>
                <InquiryForm />
              </div>
            </AntiGravity>
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} />
    </>
  );
}
