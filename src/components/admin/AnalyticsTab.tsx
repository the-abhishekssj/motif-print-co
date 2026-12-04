'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Clock,
  Download,
  ExternalLink,
  Eye,
  MessageCircle,
  Package,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { AnalyticsOverview } from '@/lib/data/types';
import { CATEGORY_LABELS } from '@/lib/theme/tokens';
import { cn } from '@/lib/utils/cn';
import { formatDuration } from '@/lib/utils/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';

interface AnalyticsTabProps {
  overview: AnalyticsOverview | null;
  loading: boolean;
  onRefresh: () => void;
}

type SortKey = 'views' | 'avg_linger' | 'contacts';

/**
 * Clean light-theme product engagement table showing visits, average active linger time,
 * total dwell time, and direct contact clicks per product.
 */
export function AnalyticsTab({
  overview,
  loading,
  onRefresh,
}: AnalyticsTabProps) {
  const [sortBy, setSortBy] = useState<SortKey>('views');
  const [searchQuery, setSearchQuery] = useState('');

  const sortedProducts = useMemo(() => {
    if (!overview) return [];
    const copy = [...overview.products];
    copy.sort((a, b) => {
      if (sortBy === 'avg_linger') {
        return b.avg_linger_seconds - a.avg_linger_seconds;
      }
      if (sortBy === 'contacts') {
        return b.contact_clicks - a.contact_clicks;
      }
      return b.views - a.views;
    });
    return copy;
  }, [overview, sortBy]);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedProducts;
    return sortedProducts.filter((item) => {
      const catLabel = CATEGORY_LABELS[item.category].toLowerCase();
      const typeLabel = (item.product_type || '').toLowerCase();
      const subLabel = (item.product_subtype || '').toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        catLabel.includes(q) ||
        typeLabel.includes(q) ||
        subLabel.includes(q)
      );
    });
  }, [sortedProducts, searchQuery]);

  function exportCsv() {
    if (!overview) return;
    const headers = [
      'Product',
      'Product Type',
      'Visits',
      'Unique Visitors',
      'Avg Linger (sec)',
      'Total Linger (sec)',
      'WhatsApp Clicks',
      'Call Clicks',
      'Quote Inquiries',
    ];
    const rows = sortedProducts.map((item) => [
      `"${item.title.replace(/"/g, '""')}"`,
      `"${(item.product_type || CATEGORY_LABELS[item.category]).replace(/"/g, '""')}"`,
      item.views,
      item.unique_sessions,
      item.avg_linger_seconds,
      item.total_linger_seconds,
      item.whatsapp_clicks,
      item.call_clicks,
      item.inquiries_count,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `motif-product-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (!overview) {
    return (
      <div className="rounded-subtle border border-hairline bg-pure p-card text-sm text-ink-secondary">
        Loading product engagement metrics...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {overview.schema_pending ? (
        <div className="rounded-subtle border border-studio-warning/30 bg-studio-warning/10 p-4 text-sm text-ink">
          <strong className="font-semibold">One quick step left in Supabase:</strong>{' '}
          Your site sees your Supabase keys, but the database tables don&apos;t
          exist yet. Open your Supabase Dashboard → <strong>SQL Editor</strong>,
          paste the contents of <code className="font-medium">supabase/schema.sql</code>,
          and click <strong>Run</strong> to enable saving edits and live analytics.
        </div>
      ) : null}

      {/* Studio KPI Cards — compact 2x2 grid on mobile, 4-across on desktop */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
        <div className="rounded-subtle border border-hairline bg-pure p-3.5 sm:p-card-sm">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Product Visits</span>
            <Eye className="h-3.5 w-3.5 text-ink-secondary sm:h-4 sm:w-4" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-ink sm:mt-3 sm:text-3xl">
            {overview.total_views}
          </p>
          <span className="mt-0.5 block text-xs text-ink-muted">
            {overview.total_products} catalog items
          </span>
        </div>

        <div className="rounded-subtle border border-hairline bg-pure p-3.5 sm:p-card-sm">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Avg. Linger</span>
            <Clock className="h-3.5 w-3.5 text-ink-secondary sm:h-4 sm:w-4" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-ink sm:mt-3 sm:text-3xl">
            {formatDuration(overview.avg_linger_seconds)}
          </p>
          <span className="mt-0.5 block text-xs text-ink-muted">
            Dwell: {formatDuration(overview.total_linger_seconds)}
          </span>
        </div>

        <div className="rounded-subtle border border-hairline bg-pure p-3.5 sm:p-card-sm">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Contacts</span>
            <MessageCircle className="h-3.5 w-3.5 text-ink-secondary sm:h-4 sm:w-4" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-ink sm:mt-3 sm:text-3xl">
            {overview.total_contact_clicks}
          </p>
          <span className="mt-0.5 block text-xs text-ink-muted">
            {overview.new_inquiries} unread{' '}
            {overview.new_inquiries === 1 ? 'inquiry' : 'inquiries'}
          </span>
        </div>

        <div className="rounded-subtle border border-hairline bg-pure p-3.5 sm:p-card-sm">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Published</span>
            <Package className="h-3.5 w-3.5 text-ink-secondary sm:h-4 sm:w-4" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-ink sm:mt-3 sm:text-3xl">
            {overview.published_products} / {overview.total_products}
          </p>
          <span className="mt-0.5 block text-xs text-ink-muted">
            {overview.storage_mode === 'supabase'
              ? 'Supabase Cloud'
              : 'Local Mode'}
          </span>
        </div>
      </div>

      {/* Search, Sort Dropdown & Action Strip */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:w-64">
          <Search className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter products..."
            aria-label="Filter analytics by keyword"
            className="w-full border-b border-hairline bg-transparent py-2 pl-5 pr-6 text-xs text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search filter"
              className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-2.5 md:justify-end">
          <div className="w-44">
            <Select
              value={sortBy}
              onValueChange={(value) => setSortBy(value as SortKey)}
            >
              <SelectTrigger
                aria-label="Sort analytics"
                className="h-9 rounded-pill px-3.5 text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="views">Sort: Most Visited</SelectItem>
                <SelectItem value="avg_linger">Sort: Longest Linger</SelectItem>
                <SelectItem value="contacts">Sort: Most Contacts</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh analytics"
              title="Refresh analytics"
              className="inline-flex items-center justify-center p-1.5 text-ink-secondary transition-colors hover:text-ink disabled:opacity-40"
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            </button>
          </div>
        </div>
      </div>

      {visibleProducts.length === 0 ? (
        <div className="rounded-subtle border border-hairline bg-pure p-card text-center text-sm text-ink-secondary">
          No products match &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : null}

      {/* Mobile Editorial Scorecards (zero horizontal scrolling) */}
      <div className="space-y-4 md:hidden">
        {visibleProducts.map((item, idx) => (
          <div
            key={item.product_id}
            className="rounded-subtle border border-hairline bg-pure p-4 shadow-soft"
          >
            {/* Card Header: Rank, Thumbnail, Full Title */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-subtle bg-surface">
                  <Image
                    src={item.image_url}
                    alt={item.title}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-ink-muted">
                      #{String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {item.product_type || CATEGORY_LABELS[item.category]}
                      {item.product_subtype ? ` · ${item.product_subtype}` : ''}
                    </span>
                    {!item.is_published ? (
                      <Badge variant="warning">Hidden</Badge>
                    ) : null}
                  </div>
                  <Link
                    href={`/products/${item.slug}`}
                    target="_blank"
                    className="mt-1 inline-flex items-start gap-1.5 font-display text-base font-medium leading-snug text-ink hover:underline"
                  >
                    <span>{item.title}</span>
                    <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-muted" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Primary 2-Column Hero Metrics with Hairline Divider */}
            <div className="mt-4 grid grid-cols-2 divide-x divide-hairline border-y border-hairline py-3">
              <div className="pr-4">
                <span className="block text-xs text-ink-muted">Visits</span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-2xl font-semibold text-ink">
                    {item.views}
                  </span>
                  <span className="text-xs text-ink-secondary">
                    {item.unique_sessions} unique
                  </span>
                </div>
              </div>

              <div className="pl-4">
                <span className="block text-xs text-ink-muted">Avg. Linger</span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-2xl font-semibold text-ink">
                    {formatDuration(item.avg_linger_seconds)}
                  </span>
                  <span className="text-xs text-ink-secondary">
                    {formatDuration(item.total_linger_seconds)} total
                  </span>
                </div>
              </div>
            </div>

            {/* Outreach Pills Footer */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink-muted">
                Outreach
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    'rounded-pill px-2.5 py-1 text-xs font-medium',
                    item.whatsapp_clicks > 0
                      ? 'bg-ink text-paper'
                      : 'bg-surface text-ink-muted',
                  )}
                >
                  WhatsApp · {item.whatsapp_clicks}
                </span>
                <span
                  className={cn(
                    'rounded-pill px-2.5 py-1 text-xs font-medium',
                    item.call_clicks > 0
                      ? 'bg-ink text-paper'
                      : 'bg-surface text-ink-muted',
                  )}
                >
                  Calls · {item.call_clicks}
                </span>
                <span
                  className={cn(
                    'rounded-pill px-2.5 py-1 text-xs font-medium',
                    item.inquiries_count > 0
                      ? 'bg-ink text-paper'
                      : 'bg-surface text-ink-muted',
                  )}
                >
                  Quotes · {item.inquiries_count}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop & Tablet Product Engagement Table */}
      {visibleProducts.length > 0 ? (
        <div className="hidden overflow-x-auto rounded-subtle border border-hairline bg-pure md:block">
          <table className="w-full min-w-max text-left text-sm">
            <thead className="border-b border-hairline bg-surface/65 text-xs font-medium text-ink-secondary">
              <tr>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-5 py-3.5">Visits</th>
                <th className="px-5 py-3.5">Avg. Linger Time</th>
                <th className="px-5 py-3.5">Total Dwell</th>
                <th className="px-5 py-3.5">Outreach</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {visibleProducts.map((item) => (
                <tr
                  key={item.product_id}
                  className="transition-colors hover:bg-surface/35"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3.5">
                      <div className="relative h-12 w-10 shrink-0 overflow-hidden bg-surface">
                        <Image
                          src={item.image_url}
                          alt={item.title}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <Link
                          href={`/products/${item.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1.5 font-display font-medium text-ink hover:underline"
                        >
                          {item.title}
                          <ExternalLink className="h-3 w-3 text-ink-muted" />
                        </Link>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="text-xs text-ink-muted">
                            {item.product_type || CATEGORY_LABELS[item.category]}
                            {item.product_subtype ? ` · ${item.product_subtype}` : ''}
                          </span>
                          {!item.is_published ? (
                            <Badge variant="warning">Hidden</Badge>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span className="font-display text-lg font-semibold text-ink">
                      {item.views}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      {item.unique_sessions} unique
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span className="font-display text-lg font-semibold text-ink">
                      {formatDuration(item.avg_linger_seconds)}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-ink-secondary">
                    {formatDuration(item.total_linger_seconds)}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      <Badge variant="muted">WA: {item.whatsapp_clicks}</Badge>
                      <Badge variant="muted">Call: {item.call_clicks}</Badge>
                      <Badge variant="default">
                        Quote: {item.inquiries_count}
                      </Badge>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
