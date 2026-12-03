import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth/adminSession';
import { getStudioSettings } from '@/lib/data/repository';
import {
  getEmailNotificationConfigStatus,
  sendInquiryEmail,
} from '@/lib/notifications/sendInquiryEmail';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const settings = await getStudioSettings().catch(() => null);
  return NextResponse.json({
    status: getEmailNotificationConfigStatus(settings?.email),
  });
}

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const settings = await getStudioSettings().catch(() => null);
  const result = await sendInquiryEmail({
    inquiry: {
      id: 'test-diagnostic',
      product_id: null,
      product_title: 'Studio Diagnostic Test',
      customer_name: 'Motif Studio Check',
      customer_contact: settings?.email || 'enquiries@motifprintco.com',
      preferred_finish: 'Test Alert',
      message:
        'This is a test alert triggered from your Motif Studio Dashboard to verify Resend delivery.',
      status: 'new',
      created_at: new Date().toISOString(),
    },
    fallbackStudioEmail: settings?.email,
  });

  if (!result.ok) {
    return NextResponse.json(result, { status: result.skipped ? 400 : 502 });
  }

  return NextResponse.json(result);
}
