import { NextRequest, NextResponse } from 'next/server';
import { recordProductEvent } from '@/lib/data/repository';
import type { ProductEventType } from '@/lib/data/types';

const ALLOWED_EVENTS: ReadonlySet<ProductEventType> = new Set([
  'view',
  'linger',
  'whatsapp_click',
  'call_click',
  'inquiry_submit',
]);

export async function POST(request: NextRequest) {
  try {
    const raw = await request.text();
    if (!raw) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const payload = JSON.parse(raw) as {
      product_id?: string;
      session_id?: string;
      event_type?: ProductEventType;
      duration_seconds?: number;
    };

    if (
      !payload.product_id ||
      !payload.session_id ||
      !payload.event_type ||
      !ALLOWED_EVENTS.has(payload.event_type)
    ) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    await recordProductEvent({
      product_id: payload.product_id,
      session_id: payload.session_id,
      event_type: payload.event_type,
      duration_seconds: payload.duration_seconds,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
