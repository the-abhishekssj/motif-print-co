/**
 * Formats a numeric price in Indian Rupees (or configured currency) using native locale grouping.
 */
export function formatCurrency(amount: number, currency: 'INR' | 'USD' = 'INR'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

/**
 * Formats visitor linger duration in seconds into a readable studio readout (e.g. "1m 42s").
 */
export function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.round(totalSeconds || 0));
  if (safeSeconds < 60) {
    return `${safeSeconds}s`;
  }
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  }
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}

/**
 * Converts a display title into a URL-safe kebab-case slug.
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Builds a pre-filled WhatsApp inquiry link for quick studio outreach.
 */
export function buildWhatsAppUrl(params: {
  phone: string;
  productTitle?: string;
  finish?: string;
  customNote?: string;
}): string {
  const digits = params.phone.replace(/[^\d]/g, '');
  const lines = ['Hello Motif Print Co.,'];
  if (params.productTitle) {
    lines.push(`I am interested in custom photo printing on: ${params.productTitle}`);
  } else {
    lines.push('I would like to inquire about custom printing and framing.');
  }
  if (params.finish) {
    lines.push(`Preferred Finish: ${params.finish}`);
  }
  if (params.customNote) {
    lines.push(params.customNote);
  }
  const encoded = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${digits}?text=${encoded}`;
}

/**
 * Normalizes a phone string into a tel: URI.
 */
export function buildTelUrl(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}

/**
 * Routes remote image URLs through the CORS-safe texture proxy for WebGL 3D previews
 * while passing local /uploads/, blob:, and data: URLs straight through.
 */
export function resolve3DTextureUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('blob:') || url.startsWith('data:') || url.startsWith('/')) {
    return url;
  }
  return `/api/texture-proxy?url=${encodeURIComponent(url)}`;
}

/**
 * Returns the canonical public origin URL for metadata, sitemaps, and structured data.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return 'https://www.motifprintco.com';
  return raw.replace(/\/+$/, '');
}
