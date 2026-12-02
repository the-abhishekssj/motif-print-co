import type { Metadata } from 'next';
import {
  isAdminAuthenticated,
  isDefaultLocalPasscodeActive,
} from '@/lib/auth/adminSession';
import { getStorageMode } from '@/lib/data/repository';
import { StudioDashboardClient } from '@/components/admin/StudioDashboardClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Studio Dashboard — Motif Print Co.',
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const [authenticated, storageMode, defaultLocalPasscodeActive] =
    await Promise.all([
      isAdminAuthenticated(),
      Promise.resolve(getStorageMode()),
      Promise.resolve(isDefaultLocalPasscodeActive()),
    ]);

  return (
    <main className="flex-1">
      <StudioDashboardClient
        initialSession={{
          authenticated,
          storageMode,
          defaultLocalPasscodeActive,
        }}
      />
    </main>
  );
}
