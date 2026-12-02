import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth/adminSession';
import {
  createInquiry,
  getInquiries,
  getStudioSettings,
  recordProductEvent,
} from '@/lib/data/repository';
import { sendInquiryEmail } from '@/lib/notifications/sendInquiryEmail';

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

    if (!body.customer_name?.trim() || !body.customer_contact?.trim()) {
      return NextResponse.json(
        { error: 'Please share your name and a phone number or email.' },
        { status: 400 },
      );
    }

    if (
      body.customer_name.trim().length > 120 ||
      body.customer_contact.trim().length > 160 ||
      (body.message && body.message.trim().length > 2000)
    ) {
      return NextResponse.json(
        { error: 'One or more fields exceed the allowed character limit.' },
        { status: 400 },
      );
    }

    const inquiry = await createInquiry({
      product_id: body.product_id ?? null,
      product_title: body.product_title ?? null,
      customer_name: body.customer_name,
      customer_contact: body.customer_contact,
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
