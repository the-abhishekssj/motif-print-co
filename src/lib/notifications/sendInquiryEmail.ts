import type { Inquiry, StudioSettings } from '@/lib/data/types';
import { renderCustomerReplyEmailTemplate } from '@/lib/notifications/customerReplyEmailTemplate';
import { renderInquiryEmailTemplate } from '@/lib/notifications/inquiryEmailTemplate';

export interface EmailConfigStatus {
  apiKeyConfigured: boolean;
  recipient: string;
  fromAddress: string;
}

export interface SendInquiryEmailResult {
  ok: boolean;
  skipped?: boolean;
  id?: string;
  recipient?: string;
  fromAddress?: string;
  error?: string;
}

export function getEmailNotificationConfigStatus(
  fallbackStudioEmail?: string,
): EmailConfigStatus {
  const apiKeyConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
  const recipient = (
    process.env.INQUIRY_NOTIFY_EMAIL ||
    fallbackStudioEmail ||
    ''
  ).trim();
  const fromAddress =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    'Motif Print Co. <onboarding@resend.dev>';

  return {
    apiKeyConfigured,
    recipient,
    fromAddress,
  };
}

/**
 * Sends an instant, branded inquiry alert email via Resend when RESEND_API_KEY is configured.
 * Returns structured status and never throws so customer submissions are always saved.
 */
export async function sendInquiryEmail(params: {
  inquiry: Inquiry;
  fallbackStudioEmail?: string;
}): Promise<SendInquiryEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const { recipient, fromAddress } = getEmailNotificationConfigStatus(
    params.fallbackStudioEmail,
  );

  if (!apiKey) {
    return {
      ok: false,
      skipped: true,
      recipient,
      fromAddress,
      error: 'RESEND_API_KEY is not configured in environment variables.',
    };
  }

  if (!recipient) {
    return {
      ok: false,
      skipped: true,
      recipient,
      fromAddress,
      error: 'INQUIRY_NOTIFY_EMAIL is empty.',
    };
  }

  const { subject, html, text, replyTo } = renderInquiryEmailTemplate({
    inquiry: params.inquiry,
  });

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [recipient],
        subject,
        text,
        html,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
      signal: AbortSignal.timeout(5000),
    });

    const rawBody = await response.text().catch(() => '');
    if (!response.ok) {
      const errorMsg = `Resend error (${response.status}): ${rawBody || response.statusText}`;
      console.error(errorMsg);
      return {
        ok: false,
        recipient,
        fromAddress,
        error: errorMsg,
      };
    }

    let parsedId: string | undefined;
    try {
      const json = JSON.parse(rawBody) as { id?: string };
      parsedId = json.id;
    } catch {
      // ignore non-json
    }

    return {
      ok: true,
      id: parsedId,
      recipient,
      fromAddress,
    };
  } catch (err) {
    const errorMsg =
      err instanceof Error ? err.message : 'Network error calling Resend';
    console.error('Resend notification failed:', errorMsg);
    return {
      ok: false,
      recipient,
      fromAddress,
      error: errorMsg,
    };
  }
}

/**
 * Sends a branded studio response email directly to a customer via Resend,
 * routing any customer replies straight back to the studio's Zoho inbox (reply_to).
 */
export async function sendCustomerReplyEmail(params: {
  toEmail: string;
  customerName: string;
  subject: string;
  message: string;
  productTitle?: string | null;
  preferredFinish?: string | null;
  quoteSummary?: string;
  turnaround?: string;
  settings: StudioSettings;
}): Promise<SendInquiryEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress = (
    process.env.RESEND_REPLY_FROM_EMAIL?.trim() ||
    process.env.RESEND_FROM_EMAIL?.trim() ||
    'Motif Print Co. <onboarding@resend.dev>'
  ).trim();
  const studioReplyTo = (
    process.env.INQUIRY_NOTIFY_EMAIL?.trim() ||
    params.settings.email ||
    ''
  ).trim();

  if (!apiKey) {
    return {
      ok: false,
      skipped: true,
      recipient: params.toEmail,
      fromAddress,
      error: 'RESEND_API_KEY is not configured in environment variables.',
    };
  }

  const { subject, html, text } = renderCustomerReplyEmailTemplate({
    customerName: params.customerName,
    subject: params.subject,
    message: params.message,
    productTitle: params.productTitle,
    preferredFinish: params.preferredFinish,
    quoteSummary: params.quoteSummary,
    turnaround: params.turnaround,
    settings: params.settings,
  });

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [params.toEmail.trim()],
        subject,
        text,
        html,
        ...(studioReplyTo ? { reply_to: studioReplyTo } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });

    const rawBody = await response.text().catch(() => '');
    if (!response.ok) {
      const errorMsg = `Resend error (${response.status}): ${rawBody || response.statusText}`;
      console.error(errorMsg);
      return {
        ok: false,
        recipient: params.toEmail,
        fromAddress,
        error: errorMsg,
      };
    }

    let parsedId: string | undefined;
    try {
      const json = JSON.parse(rawBody) as { id?: string };
      parsedId = json.id;
    } catch {
      // ignore
    }

    return {
      ok: true,
      id: parsedId,
      recipient: params.toEmail,
      fromAddress,
    };
  } catch (err) {
    const errorMsg =
      err instanceof Error ? err.message : 'Network error calling Resend';
    console.error('Customer reply email failed:', errorMsg);
    return {
      ok: false,
      recipient: params.toEmail,
      fromAddress,
      error: errorMsg,
    };
  }
}
