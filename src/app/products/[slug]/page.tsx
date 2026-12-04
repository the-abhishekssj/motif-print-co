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

  const rootParentId = product.parent_product_id ?? product.id;

  const variantFamily = allProducts
    .filter(
      (item) =>
        item.id === rootParentId || item.parent_product_id === rootParentId,
    )
    .sort((a, b) => {
      if (a.id === rootParentId) return -1;
      if (b.id === rootParentId) return 1;
      return a.created_at.localeCompare(b.created_at);
    });

  const variantCountMap: Record<string, number> = {};
  for (const item of allProducts) {
    if (item.parent_product_id) {
      variantCountMap[item.parent_product_id] =
        (variantCountMap[item.parent_product_id] ?? 0) + 1;
    }
  }

  const familyIds = new Set(variantFamily.map((item) => item.id));
  const related = allProducts
    .filter(
      (item) =>
        !familyIds.has(item.id) &&
        (!item.parent_product_id || item.show_in_catalog),
    )
    .slice(0, 3);

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="flex-1">
        <ProductDetailClient
          product={product}
          variantFamily={variantFamily.length > 1 ? variantFamily : [product]}
          relatedProducts={related}
          variantCounts={variantCountMap}
          settings={settings}
        />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
