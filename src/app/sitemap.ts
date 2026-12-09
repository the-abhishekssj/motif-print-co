import type { MetadataRoute } from 'next';
import { getProducts } from '@/lib/data/repository';
import { getSiteUrl } from '@/lib/utils/format';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const baseEntries: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      changeFrequency: 'weekly',
      priority: 1,
    },
  ];

  try {
    const products = await getProducts();
    const productEntries: MetadataRoute.Sitemap = products
      .filter((product) => product.is_published)
      .map((product) => ({
        url: `${siteUrl}/products/${product.slug}`,
        changeFrequency: 'weekly',
        priority: 0.8,
      }));

    return [...baseEntries, ...productEntries];
  } catch {
    return baseEntries;
  }
}
