import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getProductBySlug,
  getProducts,
  getStudioSettings,
} from '@/lib/data/repository';
import {
  buildBreadcrumbSchema,
  buildProductSchema,
  resolveAbsoluteUrl,
  serializeJsonLd,
} from '@/lib/seo/structuredData';
import { getSiteUrl } from '@/lib/utils/format';
import { SiteFooter } from '@/components/motif/SiteFooter';
import { SiteHeader } from '@/components/motif/SiteHeader';
import { ProductDetailClient } from '@/components/storefront/ProductDetailClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await context.params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return {
      title: 'Product Not Found | Motif Print Co.',
      robots: { index: false, follow: false },
    };
  }

  const siteUrl = getSiteUrl();
  const canonicalPath = `/products/${product.slug}`;
  const description = product.description || product.subtitle;
  const imageUrl = resolveAbsoluteUrl(product.image_url, siteUrl);

  return {
    title: `${product.title} | Motif Print Co.`,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    ...(product.is_published ? {} : { robots: { index: false, follow: false } }),
    openGraph: {
      title: `${product.title} | Motif Print Co.`,
      description,
      url: `${siteUrl}${canonicalPath}`,
      siteName: 'Motif Print Co.',
      type: 'website',
      images: [
        {
          url: imageUrl,
          alt: product.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.title} | Motif Print Co.`,
      description,
      images: [imageUrl],
    },
  };
}

export default async function ProductPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const [product, allProducts, settings] = await Promise.all([
    getProductBySlug(slug),
    getProducts(),
    getStudioSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const productJsonLd = serializeJsonLd(buildProductSchema(product, siteUrl));
  const breadcrumbJsonLd = serializeJsonLd(
    buildBreadcrumbSchema(product, siteUrl),
  );

  const related = allProducts
    .filter((item) => item.id !== product.id)
    .slice(0, 3);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: productJsonLd }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }}
      />
      <SiteHeader settings={settings} />
      <main className="flex-1">
        <ProductDetailClient
          product={product}
          relatedProducts={related}
          settings={settings}
        />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
