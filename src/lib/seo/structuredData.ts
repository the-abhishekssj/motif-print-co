import type { Product, StudioSettings } from '@/lib/data/types';

/**
 * Resolves a local relative asset path into an absolute public URL for OpenGraph and JSON-LD.
 */
export function resolveAbsoluteUrl(url: string, siteUrl: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return `${siteUrl}/brand/icon-512.png`;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `${siteUrl}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

/**
 * Safely serializes structured data for inline `<script type="application/ld+json">` tags.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function parseStudioAddress(address: string): Record<string, string> {
  const trimmed = address.trim();
  const pinMatch = trimmed.match(/\b(\d{6})\b/);
  const lower = trimmed.toLowerCase();

  let addressLocality: string | undefined;
  let addressRegion: string | undefined;
  if (lower.includes('nashik')) {
    addressLocality = 'Nashik';
    addressRegion = 'Maharashtra';
  } else if (lower.includes('mumbai')) {
    addressLocality = 'Mumbai';
    addressRegion = 'Maharashtra';
  } else if (lower.includes('pune')) {
    addressLocality = 'Pune';
    addressRegion = 'Maharashtra';
  }

  return {
    '@type': 'PostalAddress',
    streetAddress: trimmed,
    ...(addressLocality ? { addressLocality } : {}),
    ...(addressRegion ? { addressRegion } : {}),
    ...(pinMatch ? { postalCode: pinMatch[1] } : {}),
    addressCountry: 'IN',
  };
}

/**
 * Builds dynamic LocalBusiness JSON-LD synced directly to Studio Settings from `/admin`.
 */
export function buildLocalBusinessSchema(
  settings: StudioSettings,
  siteUrl: string,
): Record<string, unknown> {
  const sameAs = [settings.instagram_url].filter((value): value is string =>
    Boolean(value && value.trim().startsWith('http')),
  );

  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: settings.studio_name,
    description: settings.tagline,
    url: siteUrl,
    logo: `${siteUrl}/brand/icon-512.png`,
    image: `${siteUrl}/opengraph-image`,
    telephone: settings.phone,
    email: settings.email,
    priceRange: '₹₹',
    address: parseStudioAddress(settings.address),
    ...(settings.maps_url ? { hasMap: settings.maps_url } : {}),
    ...(settings.hours ? { openingHours: settings.hours } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

/**
 * Builds Product JSON-LD supporting single-price Offers and multi-variant AggregateOffers.
 */
export function buildProductSchema(
  product: Product,
  siteUrl: string,
): Record<string, unknown> {
  const productUrl = `${siteUrl}/products/${product.slug}`;
  const images = [product.image_url, ...(product.gallery_urls ?? [])]
    .filter((value): value is string => Boolean(value && value.trim()))
    .map((url) => resolveAbsoluteUrl(url, siteUrl));
  const uniqueImages = Array.from(new Set(images));

  const variantPrices =
    product.has_variants && product.variants.length > 0
      ? product.variants
          .map((v) => v.price_inr)
          .filter(
            (price): price is number =>
              typeof price === 'number' && Number.isFinite(price) && price > 0,
          )
      : [];

  const allPrices = [product.starting_price_inr, ...variantPrices].filter(
    (price) => Number.isFinite(price) && price > 0,
  );
  const lowPrice = allPrices.length > 0 ? Math.min(...allPrices) : product.starting_price_inr;
  const highPrice = allPrices.length > 0 ? Math.max(...allPrices) : product.starting_price_inr;

  const offers =
    highPrice > lowPrice
      ? {
          '@type': 'AggregateOffer',
          priceCurrency: 'INR',
          lowPrice,
          highPrice,
          offerCount: product.variants.length || 1,
          availability: 'https://schema.org/InStock',
          url: productUrl,
        }
      : {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: product.starting_price_inr,
          availability: 'https://schema.org/InStock',
          url: productUrl,
        };

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description || product.subtitle,
    image: uniqueImages,
    url: productUrl,
    category: product.product_type,
    brand: {
      '@type': 'Brand',
      name: 'Motif Print Co.',
    },
    offers,
  };
}

/**
 * Builds BreadcrumbList JSON-LD for product detail pages.
 */
export function buildBreadcrumbSchema(
  product: Product,
  siteUrl: string,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${siteUrl}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: product.product_type || 'Collection',
        item: `${siteUrl}/#catalog`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.title,
        item: `${siteUrl}/products/${product.slug}`,
      },
    ],
  };
}
