'use client';

import { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Inbox,
  Mail,
  MessageCircle,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { Inquiry, InquiryStatus } from '@/lib/data/types';
import { cn } from '@/lib/utils/cn';
import { InquiryReplyDialog } from '@/components/admin/InquiryReplyDialog';
import {
  StudioPageShell,
  type StudioHeaderProps,
} from '@/components/admin/StudioPageShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

type InquiryBucket = 'active' | InquiryStatus | 'all';

interface InquiriesTabProps {
  headerProps: StudioHeaderProps;
  inquiries: Inquiry[];
  onUpdateStatus: (inquiryId: string, status: InquiryStatus) => Promise<void>;
  onRefresh: () => void;
}

const STATUS_BADGE: Record<
  InquiryStatus,
  { label: string; variant: 'accent' | 'success' | 'muted' }
> = {
  new: { label: 'New Lead', variant: 'accent' },
  contacted: { label: 'Contacted', variant: 'success' },
  archived: { label: 'Archived', variant: 'muted' },
};

const BUCKET_LABELS: Record<InquiryBucket, string> = {
  active: 'Inbox',
  new: 'New',
  contacted: 'Contacted',
  archived: 'Archived',
  all: 'All',
};

/**
 * Monochrome customer inquiry inbox with bucket filtering, status actions,
 * keyword search, direct WhatsApp outreach, and a branded email reply composer.
 */
export function InquiriesTab({
  headerProps,
  inquiries,
  onUpdateStatus,
  onRefresh,
}: InquiriesTabProps) {
  const [replyingTo, setReplyingTo] = useState<Inquiry | null>(null);
  const [bucket, setBucket] = useState<InquiryBucket>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const counts = useMemo(() => {
    let newCount = 0;
    let contactedCount = 0;
    let archivedCount = 0;

    for (const item of inquiries) {
      if (item.status === 'new') newCount += 1;
      else if (item.status === 'contacted') contactedCount += 1;
      else if (item.status === 'archived') archivedCount += 1;
    }

    return {
      active: newCount + contactedCount,
      new: newCount,
      contacted: contactedCount,
      archived: archivedCount,
      all: inquiries.length,
    };
  }, [inquiries]);

  const visibleInquiries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return inquiries.filter((item) => {
      if (bucket === 'active') {
        if (item.status === 'archived') return false;
      } else if (bucket !== 'all' && item.status !== bucket) {
        return false;
      }

      if (!query) return true;

      return (
        item.customer_name.toLowerCase().includes(query) ||
        item.customer_contact.toLowerCase().includes(query) ||
        (item.product_title ?? '').toLowerCase().includes(query) ||
        (item.preferred_finish ?? '').toLowerCase().includes(query) ||
        item.message.toLowerCase().includes(query) ||
        STATUS_BADGE[item.status].label.toLowerCase().includes(query)
      );
    });
  }, [inquiries, bucket, searchQuery]);

  async function moveInquiry(inquiryId: string, nextStatus: InquiryStatus) {
    setUpdatingId(inquiryId);
    try {
      await onUpdateStatus(inquiryId, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  }

  const bucketOrder: InquiryBucket[] = [
    'active',
    'new',
    'contacted',
    'archived',
    'all',
  ];

  if (inquiries.length === 0) {
    return (
      <StudioPageShell {...headerProps}>
        <div className="rounded-subtle border border-hairline bg-pure p-section-sm text-center text-sm text-ink-secondary">
          No studio inquiries yet. Customer quote requests will appear here.
        </div>
      </StudioPageShell>
    );
  }

  const stickyToolbar = (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div
        role="tablist"
        aria-label="Filter inquiries by status bucket"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
      >
        {bucketOrder.map((key) => {
          const isSelected = bucket === key;
          const showDot = key === 'new' && counts.new > 0;

          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setBucket(key)}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors',
                isSelected
                  ? 'border-ink bg-ink text-paper'
                  : 'border-hairline bg-pure text-ink-secondary hover:text-ink',
              )}
            >
              {showDot ? (
                <span
                  className="h-1.5 w-1.5 rounded-full bg-attention"
                  aria-hidden="true"
                />
              ) : null}
              <span>{BUCKET_LABELS[key]}</span>
              <span
                className={cn(
                  'text-xs',
                  isSelected ? 'text-paper/75' : 'text-ink-muted',
                )}
              >
                {counts[key]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative w-full md:w-64">
        <Search className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter inquiries..."
          aria-label="Filter inquiries by keyword"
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
    </div>
  );

  return (
    <StudioPageShell {...headerProps} stickyToolbar={stickyToolbar}>
      <div className="space-y-4">

      {/* Empty Bucket / Empty Search State */}
      {visibleInquiries.length === 0 ? (
        <div className="rounded-subtle border border-hairline bg-pure p-card text-center text-sm text-ink-secondary">
          {searchQuery ? (
            <div className="space-y-3">
              <p>
                No inquiries match &ldquo;{searchQuery}&rdquo; in{' '}
                {BUCKET_LABELS[bucket]}.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSearchQuery('')}
              >
                Clear search
              </Button>
            </div>
          ) : bucket === 'active' && counts.archived > 0 ? (
            <div className="space-y-3">
              <p>
                Your active inbox is clear. Archived leads are stored in the
                Archived bucket.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setBucket('archived')}
              >
                <Archive className="h-3.5 w-3.5" />
                View Archived ({counts.archived})
              </Button>
            </div>
          ) : (
            <p>No {BUCKET_LABELS[bucket].toLowerCase()} inquiries right now.</p>
          )}
        </div>
      ) : null}

      {/* Inquiry Cards */}
      {visibleInquiries.map((inquiry) => {
        const badge = STATUS_BADGE[inquiry.status];
        const digits = inquiry.customer_contact.replace(/[^\d]/g, '');
        const hasPhone = digits.length >= 8;
        const isUpdating = updatingId === inquiry.id;

        return (
          <div
            key={inquiry.id}
            className="rounded-subtle border border-hairline bg-pure p-card-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-display text-base font-semibold text-ink">
                    {inquiry.customer_name}
                  </h4>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>
                <p className="mt-1 text-xs text-ink-secondary">
                  Contact: {inquiry.customer_contact}
                </p>
              </div>

              {/* Contextual Bucket Actions */}
              <div className="flex flex-wrap items-center gap-2">
                {inquiry.status === 'new' ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUpdating}
                      onClick={() => moveInquiry(inquiry.id, 'contacted')}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Mark Contacted
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isUpdating}
                      onClick={() => moveInquiry(inquiry.id, 'archived')}
                    >
                      <Archive className="h-3.5 w-3.5" />
                      Archive
                    </Button>
                  </>
                ) : null}

                {inquiry.status === 'contacted' ? (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isUpdating}
                      onClick={() => moveInquiry(inquiry.id, 'new')}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reopen as New
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUpdating}
                      onClick={() => moveInquiry(inquiry.id, 'archived')}
                    >
                      <Archive className="h-3.5 w-3.5" />
                      Archive
                    </Button>
                  </>
                ) : null}

                {inquiry.status === 'archived' ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUpdating}
                      onClick={() => moveInquiry(inquiry.id, 'contacted')}
                    >
                      <Inbox className="h-3.5 w-3.5" />
                      Restore to Inbox
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isUpdating}
                      onClick={() => moveInquiry(inquiry.id, 'new')}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Mark New
                    </Button>
                  </>
                ) : null}
              </div>
            </div>

            <div className="mt-4 space-y-2 text-sm text-ink-secondary">
              {inquiry.product_title ? (
                <p className="text-xs">
                  Item:{' '}
                  <span className="font-medium text-ink">
                    {inquiry.product_title}
                  </span>
                  {inquiry.preferred_finish
                    ? ` · ${inquiry.preferred_finish}`
                    : ''}
                </p>
              ) : null}
              <p className="leading-relaxed text-ink">
                {inquiry.message || 'No additional notes provided.'}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3 text-xs text-ink-muted">
              <span>
                Received:{' '}
                {new Date(inquiry.created_at).toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </span>

              <div className="flex flex-wrap items-center gap-3">
                {hasPhone ? (
                  <a
                    href={`https://wa.me/${digits}?text=${encodeURIComponent(
                      `Hi ${inquiry.customer_name}, following up from Motif Print Co. regarding ${inquiry.product_title || 'your print inquiry'}.`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-ink underline underline-offset-4 hover:opacity-70"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Reply on WhatsApp →
                  </a>
                ) : null}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReplyingTo(inquiry)}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Reply with Branded Email
                </Button>
              </div>
            </div>
          </div>
        );
      })}

      <InquiryReplyDialog
        inquiry={replyingTo}
        open={Boolean(replyingTo)}
        onOpenChange={(open) => {
          if (!open) setReplyingTo(null);
        }}
        onSent={onRefresh}
      />
      </div>
    </StudioPageShell>
  );
}
