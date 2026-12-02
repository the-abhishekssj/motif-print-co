import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth/adminSession';
import { getAnalyticsOverview } from '@/lib/data/repository';

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const overview = await getAnalyticsOverview();
    return NextResponse.json({ overview });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to load analytics' },
      { status: 500 },
    );
  }
}
