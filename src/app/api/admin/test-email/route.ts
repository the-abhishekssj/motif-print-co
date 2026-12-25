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
      product_id: 'prod-ceramic-mug',
      product_title: 'Monolith 360° Ceramic Photo Mug',
      customer_name: 'Rohan Deshmukh (Sample)',
      customer_contact: '+91 98200 41200',
      preferred_finish: '330ml Gloss Ceramic',
      message:
        'Hi Motif team, looking for 12 custom wrapped ceramic mugs with our studio photography. Could you share turnaround time and pricing?',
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
