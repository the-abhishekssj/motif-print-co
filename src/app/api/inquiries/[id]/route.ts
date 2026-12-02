import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth/adminSession';
import { updateInquiryStatus } from '@/lib/data/repository';
import type { InquiryStatus } from '@/lib/data/types';

const ALLOWED_STATUS: ReadonlySet<InquiryStatus> = new Set([
  'new',
  'contacted',
  'archived',
]);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const body = (await request.json()) as { status?: InquiryStatus };
    if (!body.status || !ALLOWED_STATUS.has(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const updated = await updateInquiryStatus(id, body.status);
    if (!updated) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }

    return NextResponse.json({ inquiry: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update inquiry' },
      { status: 500 },
    );
  }
}
