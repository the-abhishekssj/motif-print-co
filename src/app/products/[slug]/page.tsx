import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getProductBySlug,
  getProducts,
  getStudioSettings,
} from '@/lib/data/repository';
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
    return { title: 'Product Not Found — Motif Print Co.' };
  }
  return {
    title: `${product.title} — Motif Print Co.`,
    description: product.description || product.subtitle,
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

  const related = allProducts
    .filter((item) => item.id !== product.id)
    .slice(0, 3);

  return (
    <>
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
