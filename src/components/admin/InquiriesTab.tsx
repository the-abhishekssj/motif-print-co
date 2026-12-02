'use client';

import { MessageCircle } from 'lucide-react';
import type { Inquiry, InquiryStatus } from '@/lib/data/types';
import { cn } from '@/lib/utils/cn';
import { Badge } from '@/components/ui/Badge';

interface InquiriesTabProps {
  inquiries: Inquiry[];
  onUpdateStatus: (inquiryId: string, status: InquiryStatus) => Promise<void>;
}

const STATUS_BADGE: Record<
  InquiryStatus,
  { label: string; variant: 'accent' | 'success' | 'muted' }
> = {
  new: { label: 'New Lead', variant: 'accent' },
  contacted: { label: 'Contacted', variant: 'success' },
  archived: { label: 'Archived', variant: 'muted' },
};

/**
 * Monochrome customer inquiry inbox capturing quote requests from the storefront and product modals.
 */
export function InquiriesTab({ inquiries, onUpdateStatus }: InquiriesTabProps) {
  if (inquiries.length === 0) {
    return (
      <div className="rounded-subtle border border-hairline bg-pure p-section-sm text-center text-sm text-ink-secondary">
        No studio inquiries yet. Customer quote requests will appear here.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {inquiries.map((inquiry) => {
        const badge = STATUS_BADGE[inquiry.status];
        const digits = inquiry.customer_contact.replace(/[^\d]/g, '');
        const hasPhone = digits.length >= 8;

        return (
          <div
            key={inquiry.id}
            className="rounded-subtle border border-hairline bg-pure p-card-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h4 className="font-display text-base font-medium text-ink">
                    {inquiry.customer_name}
                  </h4>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>
                <p className="mt-1 text-xs text-ink-secondary">
                  Contact: {inquiry.customer_contact}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['new', 'contacted', 'archived'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateStatus(inquiry.id, st)}
                    className={cn(
                      'rounded-pill px-3 py-1 text-xs font-medium capitalize transition-colors',
                      inquiry.status === st
                        ? 'bg-ink text-paper'
                        : 'border border-hairline bg-paper text-ink-secondary hover:text-ink',
                    )}
                  >
                    {st}
                  </button>
                ))}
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
            </div>
          </div>
        );
      })}
    </div>
  );
}
