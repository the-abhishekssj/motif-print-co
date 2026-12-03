'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import type { Inquiry } from '@/lib/data/types';
import { cn } from '@/lib/utils/cn';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input, Label, Textarea } from '@/components/ui/Input';

interface InquiryReplyDialogProps {
  inquiry: Inquiry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSent: () => void;
}

type ReplyPresetId = 'quote' | 'photo-check' | 'production';

function buildPresetContent(
  preset: ReplyPresetId,
  inquiry: Inquiry,
): { subject: string; message: string; quoteSummary: string; turnaround: string } {
  const itemLabel = inquiry.product_title || 'your custom print order';

  if (preset === 'photo-check') {
    return {
      subject: `Photo Resolution Check — ${itemLabel} | Motif Print Co.`,
      message: `Thank you for reaching out about ${itemLabel}. Before we send anything to press, our studio inspects every photograph for resolution, tone, and crop margins.\n\nCould you reply directly to this email (or message us on WhatsApp) with the full-resolution image file(s) and your preferred dimensions? We will share a complimentary proof check right away.`,
      quoteSummary: 'Complimentary resolution & crop check',
      turnaround: 'Proof within 24 hours',
    };
  }

  if (preset === 'production') {
    return {
      subject: `Ready for Production — ${itemLabel} | Motif Print Co.`,
      message: `Your print specifications for ${itemLabel} look great and are ready to enter production.\n\nLet us know if you would like to confirm quantities or stop by the studio to inspect physical material and finish samples in person before we start printing.`,
      quoteSummary: 'Confirmed studio specification',
      turnaround: '3–5 business days after confirmation',
    };
  }

  return {
    subject: `Your Custom Quote — ${itemLabel} | Motif Print Co.`,
    message: `Thank you for your inquiry regarding ${itemLabel}.\n\nBased on your notes, we have outlined indicative studio pricing and turnaround below. Every piece is individually calibrated for archival color fidelity and finish quality.\n\nReply directly to this email or continue with us on WhatsApp to share your photographs or finalize quantities.`,
    quoteSummary: 'Custom studio pricing (INR)',
    turnaround: '3–5 business days',
  };
}

/**
 * Branded email reply modal allowing the studio owner to pick a preset template,
 * enter pricing/turnaround details, and send Motif-styled correspondence directly to clients.
 */
export function InquiryReplyDialog({
  inquiry,
  open,
  onOpenChange,
  onSent,
}: InquiryReplyDialogProps) {
  const [preset, setPreset] = useState<ReplyPresetId>('quote');
  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [quoteSummary, setQuoteSummary] = useState('');
  const [turnaround, setTurnaround] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState(false);

  useEffect(() => {
    if (!inquiry || !open) return;
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      inquiry.customer_contact.trim(),
    );
    setToEmail(isEmail ? inquiry.customer_contact.trim() : '');
    const initial = buildPresetContent('quote', inquiry);
    setPreset('quote');
    setSubject(initial.subject);
    setQuoteSummary(initial.quoteSummary);
    setTurnaround(initial.turnaround);
    setMessage(initial.message);
    setError(null);
    setSentNotice(false);
  }, [inquiry, open]);

  if (!inquiry) return null;

  function applyPreset(nextPreset: ReplyPresetId) {
    if (!inquiry) return;
    setPreset(nextPreset);
    const next = buildPresetContent(nextPreset, inquiry);
    setSubject(next.subject);
    setQuoteSummary(next.quoteSummary);
    setTurnaround(next.turnaround);
    setMessage(next.message);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!inquiry) return;
    setSending(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/inquiries/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: inquiry.id,
          toEmail,
          customerName: inquiry.customer_name,
          subject,
          message,
          productTitle: inquiry.product_title,
          preferredFinish: inquiry.preferred_finish,
          quoteSummary,
          turnaround,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not send branded reply.');
      }

      setSentNotice(true);
      onSent();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reply.');
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Reply with Branded Studio Email</DialogTitle>
          <DialogDescription>
            Sends a formatted Motif Print Co. response to{' '}
            <strong className="text-ink">{inquiry.customer_name}</strong> and
            routes any customer replies straight to your Zoho inbox.
          </DialogDescription>
        </DialogHeader>

        {sentNotice ? (
          <div className="space-y-4 rounded-subtle bg-surface p-card text-ink">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-studio-success" />
              <div>
                <h4 className="font-display text-base font-semibold">
                  Branded Reply Sent to {toEmail}
                </h4>
                <p className="mt-1 text-sm text-ink-secondary">
                  This inquiry has automatically been marked as{' '}
                  <strong className="text-ink">Contacted</strong>.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Quick Template Presets */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-ink-muted">
                Choose a Studio Template
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'quote', label: 'Custom Quote' },
                    { id: 'photo-check', label: 'Photo Resolution Check' },
                    { id: 'production', label: 'Ready for Production' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applyPreset(item.id)}
                    className={cn(
                      'rounded-pill px-3.5 py-1.5 text-xs font-medium transition-colors',
                      preset === item.id
                        ? 'bg-ink text-paper'
                        : 'border border-hairline bg-paper text-ink-secondary hover:text-ink',
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="reply-to-email">Client Email *</Label>
                <Input
                  id="reply-to-email"
                  type="email"
                  required
                  placeholder="client@email.com"
                  value={toEmail}
                  onChange={(e) => setToEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reply-subject">Email Subject *</Label>
                <Input
                  id="reply-subject"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="reply-quote">
                  Estimated Quote (Optional Spec Row)
                </Label>
                <Input
                  id="reply-quote"
                  placeholder="e.g. ₹649 / mug (12+ batch discount)"
                  value={quoteSummary}
                  onChange={(e) => setQuoteSummary(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reply-turnaround">
                  Turnaround (Optional Spec Row)
                </Label>
                <Input
                  id="reply-turnaround"
                  placeholder="e.g. 3–4 business days"
                  value={turnaround}
                  onChange={(e) => setTurnaround(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reply-message">Message *</Label>
              <Textarea
                id="reply-message"
                required
                className="min-h-36"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            {error ? (
              <p className="text-xs font-medium text-studio-danger">{error}</p>
            ) : null}

            <div className="flex items-center justify-end gap-3 border-t border-hairline pt-4">
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={sending}>
                <Send className="h-3.5 w-3.5" />
                {sending ? 'Sending Branded Email...' : 'Send Branded Reply'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
