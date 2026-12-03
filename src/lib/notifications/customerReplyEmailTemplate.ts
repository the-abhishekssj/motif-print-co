import type { StudioSettings } from '@/lib/data/types';
import { buildTelUrl, buildWhatsAppUrl } from '@/lib/utils/format';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renders the customer-facing Motif Print Co. branded correspondence email template.
 * Built with table markup and inline styles for crisp rendering across Gmail, Zoho, Apple Mail, and Outlook.
 */
export function renderCustomerReplyEmailTemplate(params: {
  customerName: string;
  subject: string;
  message: string;
  productTitle?: string | null;
  preferredFinish?: string | null;
  quoteSummary?: string;
  turnaround?: string;
  settings: StudioSettings;
  siteUrl?: string;
}): {
  subject: string;
  html: string;
  text: string;
} {
  const {
    customerName,
    subject,
    message,
    productTitle,
    preferredFinish,
    quoteSummary,
    turnaround,
    settings,
  } = params;

  const baseUrl = (
    params.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://motifprintco.com'
  ).replace(/\/$/, '');

  const whatsappHref = buildWhatsAppUrl({
    phone: settings.whatsapp_number,
    productTitle: productTitle || undefined,
    finish: preferredFinish || undefined,
  });
  const telHref = buildTelUrl(settings.phone);

  const specRows: Array<{ label: string; value: string }> = [];
  if (productTitle?.trim()) {
    specRows.push({ label: 'Print Surface', value: productTitle.trim() });
  }
  if (preferredFinish?.trim()) {
    specRows.push({ label: 'Finish', value: preferredFinish.trim() });
  }
  if (quoteSummary?.trim()) {
    specRows.push({ label: 'Estimated Quote', value: quoteSummary.trim() });
  }
  if (turnaround?.trim()) {
    specRows.push({ label: 'Turnaround', value: turnaround.trim() });
  }

  const specBlockHtml =
    specRows.length > 0
      ? `
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F2F0EB; border-radius: 6px; margin: 24px 0;">
          <tr>
            <td style="padding: 18px 22px;">
              <div style="font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #8E8B85; margin-bottom: 10px;">
                Studio Specification Summary
              </div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                ${specRows
                  .map(
                    (row, idx) => `
                  <tr>
                    <td style="padding: 8px 0; ${
                      idx > 0 ? 'border-top: 1px solid #DEDBD4;' : ''
                    } font-size: 13px; color: #585652; width: 40%; vertical-align: top;">
                      ${escapeHtml(row.label)}
                    </td>
                    <td style="padding: 8px 0; ${
                      idx > 0 ? 'border-top: 1px solid #DEDBD4;' : ''
                    } font-size: 14px; color: #0E0E0F; font-weight: 500; text-align: right; vertical-align: top;">
                      ${escapeHtml(row.value)}
                    </td>
                  </tr>`,
                  )
                  .join('')}
              </table>
            </td>
          </tr>
        </table>
      `
      : '';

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
                    <td style="font-size: 16px; font-weight: 600; letter-spacing: -0.02em; color: #0E0E0F;">
                      ${escapeHtml(settings.studio_name)}
                    </td>
                    <td align="right" style="font-size: 11px; font-weight: 500; letter-spacing: 0.05em; text-transform: uppercase; color: #8E8B85;">
                      Studio Response
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Letter Body -->
            <tr>
              <td style="padding: 32px;">
                <p style="margin: 0 0 18px 0; font-size: 15px; line-height: 1.65; color: #0E0E0F; font-weight: 500;">
                  Hi ${escapeHtml(customerName)},
                </p>

                <div style="font-size: 15px; line-height: 1.72; color: #262523; white-space: pre-wrap;">${escapeHtml(
                  message.trim(),
                )}</div>

                ${specBlockHtml}

                <!-- Outreach Pill Buttons -->
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top: 26px;">
                  <tr>
                    <td style="padding-right: 10px; padding-bottom: 8px;">
                      <a href="${escapeHtml(whatsappHref)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #0E0E0F; color: #FAF9F6; font-size: 13px; font-weight: 500; text-decoration: none; padding: 12px 24px; border-radius: 9999px;">
                        Continue on WhatsApp &rarr;
                      </a>
                    </td>
                    <td style="padding-bottom: 8px;">
                      <a href="${escapeHtml(telHref)}" style="display: inline-block; background-color: #FFFFFF; color: #0E0E0F; border: 1px solid #DEDBD4; font-size: 13px; font-weight: 500; text-decoration: none; padding: 11px 22px; border-radius: 9999px;">
                        Call ${escapeHtml(settings.phone)}
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin: 28px 0 0 0; font-size: 14px; line-height: 1.6; color: #585652;">
                  Warm regards,<br />
                  <strong style="color: #0E0E0F; font-weight: 600;">${escapeHtml(settings.studio_name)}</strong>
                </p>
              </td>
            </tr>

            <!-- Studio Footer -->
            <tr>
              <td style="padding: 20px 32px; background-color: #FAF9F6; border-top: 1px solid #DEDBD4; border-bottom-left-radius: 6px; border-bottom-right-radius: 6px;">
                <p style="margin: 0 0 6px 0; font-size: 12px; color: #585652;">
                  ${escapeHtml(settings.address)} &middot; ${escapeHtml(settings.hours)}
                </p>
                <p style="margin: 0; font-size: 12px; color: #8E8B85;">
                  <a href="${escapeHtml(baseUrl)}" style="color: #0E0E0F; text-decoration: underline;">${escapeHtml(baseUrl.replace(/^https?:\/\//, ''))}</a>
                  &nbsp;&middot;&nbsp;
                  <a href="${escapeHtml(settings.instagram_url || 'https://instagram.com/motifprintco')}" style="color: #585652; text-decoration: none;">${escapeHtml(settings.instagram_handle || '@motifprintco')}</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();

  const textSpecLines =
    specRows.length > 0
      ? [
          '',
          '--- Studio Specification Summary ---',
          ...specRows.map((r) => `${r.label}: ${r.value}`),
          '',
        ]
      : [''];

  const text = [
    `Hi ${customerName},`,
    '',
    message.trim(),
    ...textSpecLines,
    `Continue on WhatsApp: ${whatsappHref}`,
    `Call Studio: ${settings.phone}`,
    '',
    `Warm regards,`,
    settings.studio_name,
    `${settings.address} · ${settings.hours}`,
    baseUrl,
  ].join('\n');

  return {
    subject,
    html,
    text,
  };
}
