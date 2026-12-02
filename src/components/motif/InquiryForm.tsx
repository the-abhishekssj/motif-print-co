'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Label, Textarea } from '@/components/ui/Input';

interface InquiryFormProps {
  productId?: string | null;
  productTitle?: string | null;
  preferredFinish?: string | null;
  sessionId?: string;
  onSuccess?: () => void;
}

/**
 * Minimal studio quote & inquiry form sending customer leads directly to the Studio Inbox.
 */
export function InquiryForm({
  productId = null,
  productTitle = null,
  preferredFinish = null,
  sessionId,
  onSuccess,
}: InquiryFormProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [message, setMessage] = useState(
    productTitle
      ? `Hi Motif Studio, I'd like to print my photographs on ${productTitle}${preferredFinish ? ` (${preferredFinish})` : ''}.`
      : '',
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: productId,
          product_title: productTitle,
          preferred_finish: preferredFinish,
          customer_name: customerName,
          customer_contact: customerContact,
          message,
          session_id: sessionId,
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Could not submit inquiry.');
      }

      setSubmitted(true);
      setCustomerName('');
      setCustomerContact('');
      setMessage('');
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-subtle border border-hairline bg-surface p-card text-ink">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-studio-success" />
          <div>
            <h4 className="font-display text-base font-semibold">
              Inquiry Sent to the Studio
            </h4>
            <p className="mt-1 text-sm text-ink-secondary">
              Thank you. Our studio print specialist will contact you shortly.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-5"
              onClick={() => setSubmitted(false)}
            >
              Send Another Message
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {productTitle ? (
        <p className="rounded-subtle bg-surface px-4 py-2.5 text-xs text-ink-secondary">
          Item: <span className="font-medium text-ink">{productTitle}</span>
          {preferredFinish ? ` · ${preferredFinish}` : ''}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="inquiry-name">Your Name</Label>
          <Input
            id="inquiry-name"
            required
            placeholder="Rohan Deshmukh"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="inquiry-contact">Phone / WhatsApp or Email</Label>
          <Input
            id="inquiry-contact"
            required
            placeholder="+91 98... or you@email.com"
            value={customerContact}
            onChange={(e) => setCustomerContact(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="inquiry-message">Notes, Quantity or Sizing</Label>
        <Textarea
          id="inquiry-message"
          placeholder="Share what you want printed, approximate sizes, or quantity..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      {error ? (
        <p className="text-xs font-medium text-studio-danger">{error}</p>
      ) : null}

      <Button type="submit" disabled={submitting} size="md">
        {submitting ? 'Sending...' : 'Send Studio Inquiry'}
      </Button>
    </form>
  );
}
