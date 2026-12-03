import type { Inquiry } from '@/lib/data/types';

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

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractEmail(contact: string): string | undefined {
  const trimmed = contact.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

function extractPhoneDigits(contact: string): string | null {
  const digits = contact.replace(/[^\d]/g, '');
  return digits.length >= 8 ? digits : null;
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
 * Sends an instant inquiry alert email via Resend when RESEND_API_KEY is configured.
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

  const { inquiry } = params;
  const replyTo = extractEmail(inquiry.customer_contact);
  const phoneDigits = extractPhoneDigits(inquiry.customer_contact);

  const subject = inquiry.product_title
    ? `New Studio Inquiry: ${inquiry.customer_name} — ${inquiry.product_title}`
    : `New Studio Inquiry from ${inquiry.customer_name}`;

  const whatsappReplyUrl = phoneDigits
    ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
        `Hi ${inquiry.customer_name}, thanks for reaching out to Motif Print Co. regarding ${inquiry.product_title || 'your print inquiry'}.`,
      )}`
    : null;

  const textLines = [
    `New Inquiry — Motif Print Co.`,
    ``,
    `Name: ${inquiry.customer_name}`,
    `Contact: ${inquiry.customer_contact}`,
    inquiry.product_title ? `Product: ${inquiry.product_title}` : null,
    inquiry.preferred_finish
      ? `Preferred Finish: ${inquiry.preferred_finish}`
      : null,
    ``,
    `Message:`,
    inquiry.message || '(No additional notes)',
    ``,
    whatsappReplyUrl ? `Reply on WhatsApp: ${whatsappReplyUrl}` : null,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; line-height: 1.6;">
      <h2 style="margin: 0 0 8px 0; font-size: 20px;">New Studio Inquiry</h2>
      <p style="margin: 0 0 20px 0; font-size: 14px; opacity: 0.75;">
        Submitted on Motif Print Co.
      </p>
      <hr style="border: none; border-top: 1px solid currentColor; opacity: 0.15; margin: 16px 0;" />
      <p style="margin: 8px 0;"><strong>Name:</strong> ${escapeHtml(inquiry.customer_name)}</p>
      <p style="margin: 8px 0;"><strong>Contact:</strong> ${escapeHtml(inquiry.customer_contact)}</p>
      ${
        inquiry.product_title
          ? `<p style="margin: 8px 0;"><strong>Item:</strong> ${escapeHtml(inquiry.product_title)}</p>`
          : ''
      }
      ${
        inquiry.preferred_finish
          ? `<p style="margin: 8px 0;"><strong>Preferred Finish:</strong> ${escapeHtml(inquiry.preferred_finish)}</p>`
          : ''
      }
      <p style="margin: 16px 0 6px 0;"><strong>Message:</strong></p>
      <p style="margin: 0 0 20px 0; white-space: pre-wrap;">${escapeHtml(
        inquiry.message || '(No additional notes provided)',
      )}</p>
      ${
        whatsappReplyUrl
          ? `<p style="margin: 20px 0;"><a href="${whatsappReplyUrl}">Reply on WhatsApp →</a></p>`
          : ''
      }
    </div>
  `.trim();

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
        text: textLines,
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
