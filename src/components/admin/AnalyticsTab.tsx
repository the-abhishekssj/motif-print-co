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

  const maxMetric = useMemo(() => {
    if (sortedProducts.length === 0) return 1;
    if (sortBy === 'avg_linger') {
      return Math.max(1, ...sortedProducts.map((p) => p.avg_linger_seconds));
    }
    if (sortBy === 'contacts') {
      return Math.max(1, ...sortedProducts.map((p) => p.contact_clicks));
    }
    return Math.max(1, ...sortedProducts.map((p) => p.views));
  }, [sortedProducts, sortBy]);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedProducts;
    return sortedProducts.filter((item) => {
      const catLabel = CATEGORY_LABELS[item.category].toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        catLabel.includes(q)
      );
    });
  }, [sortedProducts, searchQuery]);

  const barHeaderLabel =
    sortBy === 'avg_linger'
      ? 'vs. Top Linger'
      : sortBy === 'contacts'
        ? 'vs. Top Outreach'
        : 'vs. Top Visits';

  function exportCsv() {
    if (!overview) return;
    const headers = [
      'Product',
      'Category',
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
      CATEGORY_LABELS[item.category],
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

      {/* Search, Sort & Action Strip */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter products..."
              aria-label="Filter analytics by keyword"
              className="w-full border-b border-hairline bg-transparent py-1.5 pl-5 pr-6 text-xs text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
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

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="mr-1 text-xs font-medium text-ink-muted">
              Sort:
            </span>
            {(
              [
                { id: 'views', label: 'Most Visited' },
                { id: 'avg_linger', label: 'Longest Linger' },
                { id: 'contacts', label: 'Most Contacts' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={cn(
                  'rounded-pill px-3 py-1.5 text-xs font-medium transition-colors sm:px-3.5',
                  sortBy === opt.id
                    ? 'bg-ink text-paper'
                    : 'border border-hairline bg-pure text-ink-secondary hover:text-ink',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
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

      {visibleProducts.length === 0 ? (
        <div className="rounded-subtle border border-hairline bg-pure p-card text-center text-sm text-ink-secondary">
          No products match &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : null}

      {/* Mobile Cards View (zero horizontal scrolling) */}
      <div className="space-y-3 md:hidden">
        {visibleProducts.map((item) => {
          const currentMetric =
            sortBy === 'avg_linger'
              ? item.avg_linger_seconds
              : sortBy === 'contacts'
                ? item.contact_clicks
                : item.views;
          const barPercent =
            currentMetric === 0 ? 0 : Math.round((currentMetric / maxMetric) * 100);

          return (
            <div
              key={item.product_id}
              className="rounded-subtle border border-hairline bg-pure p-3.5"
            >
              <div className="flex items-start gap-3">
                <div className="relative h-12 w-10 shrink-0 overflow-hidden bg-surface">
                  <Image
                    src={item.image_url}
                    alt={item.title}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${item.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 font-display text-sm font-medium text-ink hover:underline"
                  >
                    <span className="truncate">{item.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-ink-muted" />
                  </Link>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-ink-muted">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                    {!item.is_published ? (
                      <Badge variant="warning">Hidden</Badge>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-subtle bg-surface/65 p-2.5 text-center">
                <div>
                  <span className="block text-xs text-ink-muted">Visits</span>
                  <span className="font-display text-base font-semibold text-ink">
                    {item.views}
                  </span>
                  <span className="block text-xs text-ink-muted">
                    {item.unique_sessions} uniq
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-ink-muted">Avg Linger</span>
                  <span className="font-display text-base font-semibold text-ink">
                    {formatDuration(item.avg_linger_seconds)}
                  </span>
                  <span className="block text-xs text-ink-muted">
                    {formatDuration(item.total_linger_seconds)} tot
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-ink-muted">Outreach</span>
                  <span className="font-display text-base font-semibold text-ink">
                    {item.contact_clicks}
                  </span>
                  <span className="block text-xs text-ink-muted">
                    W:{item.whatsapp_clicks} C:{item.call_clicks} Q:{item.inquiries_count}
                  </span>
                </div>
              </div>

              <div className="mt-3 space-y-1">
                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span>{barHeaderLabel}</span>
                  <span className="font-medium text-ink">{barPercent}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-pill bg-surface">
                  <div
                    className="h-full rounded-pill bg-ink transition-all duration-500"
                    style={{
                      width: `${currentMetric === 0 ? 0 : Math.max(4, barPercent)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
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
                <th className="px-5 py-3.5">{barHeaderLabel}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {visibleProducts.map((item) => {
                const currentMetric =
                  sortBy === 'avg_linger'
                    ? item.avg_linger_seconds
                    : sortBy === 'contacts'
                      ? item.contact_clicks
                      : item.views;
                const barPercent =
                  currentMetric === 0
                    ? 0
                    : Math.round((currentMetric / maxMetric) * 100);

                return (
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
                              {CATEGORY_LABELS[item.category]}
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

                    <td className="w-48 px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-pill bg-surface">
                          <div
                            className="h-full rounded-pill bg-ink transition-all duration-500"
                            style={{
                              width: `${currentMetric === 0 ? 0 : Math.max(4, barPercent)}%`,
                            }}
                          />
                        </div>
                        <span className="w-10 text-right text-xs font-medium text-ink-secondary">
                          {barPercent}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
