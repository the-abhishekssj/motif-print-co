import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth/adminSession';
import {
  createInquiry,
  getInquiries,
  getStudioSettings,
  recordProductEvent,
} from '@/lib/data/repository';
import { sendInquiryEmail } from '@/lib/notifications/sendInquiryEmail';
import {
  validateCustomerName,
  validateInquiryContact,
} from '@/lib/utils/validation';

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const inquiries = await getInquiries();
    return NextResponse.json({ inquiries });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to load inquiries' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      product_id?: string | null;
      product_title?: string | null;
      customer_name?: string;
      customer_contact?: string;
      preferred_finish?: string | null;
      message?: string;
      session_id?: string;
    };

    const nameCheck = validateCustomerName(body.customer_name ?? '');
    if (!nameCheck.valid) {
      return NextResponse.json({ error: nameCheck.error }, { status: 400 });
    }

    const contactCheck = validateInquiryContact(body.customer_contact ?? '');
    if (!contactCheck.valid) {
      return NextResponse.json({ error: contactCheck.error }, { status: 400 });
    }

    if (body.message && body.message.trim().length > 2000) {
      return NextResponse.json(
        { error: 'Notes must be 2,000 characters or fewer.' },
        { status: 400 },
      );
    }

    const inquiry = await createInquiry({
      product_id: body.product_id ?? null,
      product_title: body.product_title ?? null,
      customer_name: nameCheck.value,
      customer_contact: contactCheck.value,
      preferred_finish: body.preferred_finish ?? null,
      message: body.message ?? '',
    });

    if (body.product_id) {
      await recordProductEvent({
        product_id: body.product_id,
        session_id: body.session_id || 'inquiry-direct',
        event_type: 'inquiry_submit',
        duration_seconds: 0,
      });
    }

    const settings = await getStudioSettings().catch(() => null);
    await sendInquiryEmail({
      inquiry,
      fallbackStudioEmail: settings?.email,
    });

    return NextResponse.json({ inquiry }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to submit inquiry' },
      { status: 500 },
    );
  }
}
