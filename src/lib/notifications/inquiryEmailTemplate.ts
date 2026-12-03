import type { Inquiry } from '@/lib/data/types';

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

function formatTimestampIST(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return isoDate;
  }
}

/**
 * Renders the Motif Print Co. monochromatic HTML & plain-text inquiry email template.
 * Uses table layout and inline styles for reliable rendering in Zoho Mail, Gmail, and Apple Mail.
 */
export function renderInquiryEmailTemplate(params: {
  inquiry: Inquiry;
  studioName?: string;
  siteUrl?: string;
}): {
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
} {
  const { inquiry } = params;
  const studioName = params.studioName || 'Motif Print Co.';
  const baseUrl = (
    params.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://motifprintco.com'
  ).replace(/\/$/, '');
  const adminUrl = `${baseUrl}/admin`;

  const replyTo = extractEmail(inquiry.customer_contact);
  const phoneDigits = extractPhoneDigits(inquiry.customer_contact);
  const timestamp = formatTimestampIST(inquiry.created_at);

  const subject = inquiry.product_title
    ? `${studioName} Inquiry — ${inquiry.customer_name} (${inquiry.product_title})`
    : `${studioName} Inquiry — ${inquiry.customer_name}`;

  const whatsappReplyUrl = phoneDigits
    ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
        `Hi ${inquiry.customer_name}, thanks for reaching out to ${studioName} regarding ${inquiry.product_title || 'your print inquiry'}.`,
      )}`
    : null;

  const contactHref = replyTo
    ? `mailto:${replyTo}`
    : phoneDigits
      ? `tel:+${phoneDigits}`
      : null;

  const primaryCtaHref = whatsappReplyUrl
    ? whatsappReplyUrl
    : replyTo
      ? `mailto:${replyTo}?subject=${encodeURIComponent(`Re: ${studioName} Inquiry`)}`
      : adminUrl;

  const primaryCtaLabel = whatsappReplyUrl
    ? 'Reply on WhatsApp'
    : replyTo
      ? 'Reply via Email'
      : 'Open Studio Inbox';

  const specRows: Array<{ label: string; value: string; href?: string | null }> = [
    { label: 'Client Name', value: inquiry.customer_name },
    {
      label: 'Contact',
      value: inquiry.customer_contact,
      href: contactHref,
    },
    {
      label: 'Print Surface',
      value: inquiry.product_title || 'General Studio Inquiry',
    },
    ...(inquiry.preferred_finish
      ? [{ label: 'Preferred Finish', value: inquiry.preferred_finish }]
      : []),
    { label: 'Received', value: `${timestamp} IST` },
  ];

  const rowsHtml = specRows
    .map(
      (row) => `
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #DEDBD4; font-size: 13px; color: #8E8B85; width: 36%; vertical-align: top;">
          ${escapeHtml(row.label)}
        </td>
        <td style="padding: 12px 0; border-bottom: 1px solid #DEDBD4; font-size: 14px; color: #0E0E0F; font-weight: 500; text-align: right; vertical-align: top;">
          ${
            row.href
              ? `<a href="${escapeHtml(row.href)}" style="color: #0E0E0F; text-decoration: underline;">${escapeHtml(row.value)}</a>`
              : escapeHtml(row.value)
          }
        </td>
      </tr>`,
    )
    .join('');

  const html = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #FAF9F6; color: #0E0E0F; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #FAF9F6; padding: 36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #FFFFFF; border: 1px solid #DEDBD4; border-radius: 6px;">
            <!-- Header -->
            <tr>
              <td style="padding: 28px 32px 20px 32px; border-bottom: 1px solid #DEDBD4;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="font-size: 15px; font-weight: 600; letter-spacing: -0.02em; color: #0E0E0F;">
                      ${escapeHtml(studioName)}
                    </td>
                    <td align="right">
                      <span style="display: inline-block; background-color: #F2F0EB; color: #585652; font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; padding: 5px 12px; border-radius: 9999px;">
                        New Inquiry
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td style="padding: 32px;">
                <h1 style="margin: 0 0 8px 0; font-size: 24px; line-height: 1.2; font-weight: 600; letter-spacing: -0.025em; color: #0E0E0F;">
                  ${escapeHtml(inquiry.customer_name)} sent a quote request
                </h1>
                <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.5; color: #585652;">
                  A visitor submitted an inquiry from your storefront. All details are summarized below.
                </p>

                <!-- Spec Table -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top: 1px solid #DEDBD4; margin-bottom: 24px;">
                  ${rowsHtml}
                </table>

                <!-- Message Plinth -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F2F0EB; border-radius: 6px; margin-bottom: 28px;">
                  <tr>
                    <td style="padding: 20px 22px;">
                      <div style="font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #8E8B85; margin-bottom: 8px;">
                        Client Notes
                      </div>
                      <div style="font-size: 14px; line-height: 1.65; color: #0E0E0F; white-space: pre-wrap;">${escapeHtml(
                        inquiry.message || 'No additional notes provided.',
                      )}</div>
                    </td>
                  </tr>
                </table>

                <!-- Action Pills -->
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="padding-right: 10px; padding-bottom: 8px;">
                      <a href="${escapeHtml(primaryCtaHref)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #0E0E0F; color: #FAF9F6; font-size: 13px; font-weight: 500; text-decoration: none; padding: 12px 24px; border-radius: 9999px;">
                        ${escapeHtml(primaryCtaLabel)} &rarr;
                      </a>
                    </td>
                    <td style="padding-bottom: 8px;">
                      <a href="${escapeHtml(adminUrl)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #FFFFFF; color: #0E0E0F; border: 1px solid #DEDBD4; font-size: 13px; font-weight: 500; text-decoration: none; padding: 11px 22px; border-radius: 9999px;">
                        View in Studio Inbox
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding: 18px 32px; background-color: #FAF9F6; border-top: 1px solid #DEDBD4; border-bottom-left-radius: 6px; border-bottom-right-radius: 6px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="font-size: 12px; color: #8E8B85;">
                      ${escapeHtml(studioName)} &middot; <a href="${escapeHtml(baseUrl)}" style="color: #585652; text-decoration: none;">${escapeHtml(baseUrl.replace(/^https?:\/\//, ''))}</a>
                    </td>
                    <td align="right" style="font-size: 12px; color: #8E8B85;">
                      Saved to Studio Inbox
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();

  const text = [
    `${studioName} — NEW STUDIO INQUIRY`,
    `====================================`,
    `Client:   ${inquiry.customer_name}`,
    `Contact:  ${inquiry.customer_contact}`,
    `Item:     ${inquiry.product_title || 'General Studio Inquiry'}`,
    inquiry.preferred_finish ? `Finish:   ${inquiry.preferred_finish}` : null,
    `Received: ${timestamp} IST`,
    ``,
    `Notes:`,
    inquiry.message || '(No additional notes provided)',
    ``,
    whatsappReplyUrl ? `Reply on WhatsApp: ${whatsappReplyUrl}` : null,
    `Studio Inbox: ${adminUrl}`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  return {
    subject,
    html,
    text,
    replyTo,
  };
}
