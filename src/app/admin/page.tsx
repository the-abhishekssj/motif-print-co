import type { Metadata } from 'next';
import { getAdminAuthSession } from '@/lib/auth/adminSession';
import { getStorageMode } from '@/lib/data/repository';
import { StudioDashboardClient } from '@/components/admin/StudioDashboardClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Studio Dashboard — Motif Print Co.',
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const [authSession, storageMode] = await Promise.all([
    getAdminAuthSession(),
    Promise.resolve(getStorageMode()),
  ]);

  return (
    <main className="flex-1">
      <StudioDashboardClient
        initialSession={{
          authenticated: authSession.authenticated,
          email: authSession.email,
          authMode: authSession.authMode,
          storageMode,
        }}
      />
    </main>
  );
}
