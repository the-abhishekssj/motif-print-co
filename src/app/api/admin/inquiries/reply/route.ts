import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth/adminSession';
import { getStudioSettings, updateInquiryStatus } from '@/lib/data/repository';
import { sendCustomerReplyEmail } from '@/lib/notifications/sendInquiryEmail';

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      inquiryId?: string;
      toEmail?: string;
      customerName?: string;
      subject?: string;
      message?: string;
      productTitle?: string | null;
      preferredFinish?: string | null;
      quoteSummary?: string;
      turnaround?: string;
    };

    const toEmail = body.toEmail?.trim() || '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail)) {
      return NextResponse.json(
        { error: 'Please enter a valid customer email address.' },
        { status: 400 },
      );
    }

    if (!body.subject?.trim() || !body.message?.trim()) {
      return NextResponse.json(
        { error: 'Subject and reply message are required.' },
        { status: 400 },
      );
    }

    if (
      body.subject.trim().length > 200 ||
      body.message.trim().length > 4000
    ) {
      return NextResponse.json(
        { error: 'Subject or message exceeds maximum length.' },
        { status: 400 },
      );
    }

    const settings = await getStudioSettings();
    const result = await sendCustomerReplyEmail({
      toEmail,
      customerName: body.customerName?.trim() || 'there',
      subject: body.subject.trim(),
      message: body.message.trim(),
      productTitle: body.productTitle ?? null,
      preferredFinish: body.preferredFinish ?? null,
      quoteSummary: body.quoteSummary?.trim() || undefined,
      turnaround: body.turnaround?.trim() || undefined,
      settings,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'Failed to send reply email.' },
        { status: result.skipped ? 400 : 502 },
      );
    }

    if (body.inquiryId) {
      await updateInquiryStatus(body.inquiryId, 'contacted').catch(
        () => undefined,
      );
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: 'Invalid reply request.' },
      { status: 400 },
    );
  }
}
