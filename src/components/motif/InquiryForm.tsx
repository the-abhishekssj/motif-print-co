'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import {
  validateCustomerName,
  validateInquiryContact,
} from '@/lib/utils/validation';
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
  const [fieldErrors, setFieldErrors] = useState<{
    customerName?: string;
    customerContact?: string;
  }>({});
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const nameCheck = validateCustomerName(customerName);
    const contactCheck = validateInquiryContact(customerContact);

    if (!nameCheck.valid || !contactCheck.valid) {
      setFieldErrors({
        customerName: nameCheck.valid ? undefined : nameCheck.error,
        customerContact: contactCheck.valid ? undefined : contactCheck.error,
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: productId,
          product_title: productTitle,
          preferred_finish: preferredFinish,
          customer_name: nameCheck.value,
          customer_contact: contactCheck.value,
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
      setFieldErrors({});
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
          <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-studio-success" />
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
              className="mt-4"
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
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {productTitle ? (
        <p className="rounded-subtle bg-surface px-4 py-2 text-xs text-ink-secondary">
          Item: <span className="font-medium text-ink">{productTitle}</span>
          {preferredFinish ? ` · ${preferredFinish}` : ''}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="inquiry-name">Your Name</Label>
          <Input
            id="inquiry-name"
            required
            maxLength={120}
            autoComplete="name"
            placeholder="Rohan Deshmukh"
            value={customerName}
            aria-invalid={Boolean(fieldErrors.customerName)}
            className={cn(fieldErrors.customerName && 'border-studio-danger focus:border-studio-danger')}
            onChange={(e) => {
              const nextValue = e.target.value;
              setCustomerName(nextValue);
              if (fieldErrors.customerName) {
                const check = validateCustomerName(nextValue);
                setFieldErrors((prev) => ({
                  ...prev,
                  customerName: check.valid ? undefined : prev.customerName,
                }));
              }
            }}
            onBlur={() => {
              if (!customerName.trim()) return;
              const check = validateCustomerName(customerName);
              setFieldErrors((prev) => ({
                ...prev,
                customerName: check.valid ? undefined : check.error,
              }));
            }}
          />
          {fieldErrors.customerName ? (
            <p className="text-xs text-studio-danger">
              {fieldErrors.customerName}
            </p>
          ) : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="inquiry-contact">Phone / WhatsApp or Email</Label>
          <Input
            id="inquiry-contact"
            required
            maxLength={160}
            placeholder="+91 98200 41200 or you@email.com"
            value={customerContact}
            aria-invalid={Boolean(fieldErrors.customerContact)}
            className={cn(fieldErrors.customerContact && 'border-studio-danger focus:border-studio-danger')}
            onChange={(e) => {
              const nextValue = e.target.value;
              setCustomerContact(nextValue);
              if (fieldErrors.customerContact) {
                const check = validateInquiryContact(nextValue);
                setFieldErrors((prev) => ({
                  ...prev,
                  customerContact: check.valid ? undefined : prev.customerContact,
                }));
              }
            }}
            onBlur={() => {
              if (!customerContact.trim()) return;
              const check = validateInquiryContact(customerContact);
              setFieldErrors((prev) => ({
                ...prev,
                customerContact: check.valid ? undefined : check.error,
              }));
            }}
          />
          {fieldErrors.customerContact ? (
            <p className="text-xs text-studio-danger">
              {fieldErrors.customerContact}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="inquiry-message">Notes, Quantity or Sizing</Label>
        <Textarea
          id="inquiry-message"
          maxLength={2000}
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
