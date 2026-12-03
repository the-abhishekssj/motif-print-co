'use client';

import Link from 'next/link';
import {
  BarChart3,
  ExternalLink,
  Inbox,
  LogOut,
  Package,
  Settings,
} from 'lucide-react';
import { useStudioAdmin, type StudioSessionState } from '@/hooks/useStudioAdmin';
import { AdminLoginCard } from '@/components/admin/AdminLoginCard';
import { AnalyticsTab } from '@/components/admin/AnalyticsTab';
import { InquiriesTab } from '@/components/admin/InquiriesTab';
import { ProductsTab } from '@/components/admin/ProductsTab';
import { StudioSettingsTab } from '@/components/admin/StudioSettingsTab';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';

interface StudioDashboardClientProps {
  initialSession: StudioSessionState;
}

/**
 * Private Motif Studio CMS shell uniting product analytics, catalog management,
 * customer inquiries, and contact configuration in a serene light monochrome workspace.
 */
export function StudioDashboardClient({
  initialSession,
}: StudioDashboardClientProps) {
  const {
    session,
    loading,
    error,
    products,
    overview,
    inquiries,
    settings,
    loadDashboardData,
    signIn,
    signOut,
    saveProduct,
    toggleProductField,
    removeProduct,
    uploadImage,
    setInquiryStatus,
    saveSettings,
  } = useStudioAdmin(initialSession);

  if (!session.authenticated) {
    return (
      <AdminLoginCard
        authMode={session.authMode}
        error={error}
        onSignIn={signIn}
      />
    );
  }

  const unreadCount = inquiries.filter((inq) => inq.status === 'new').length;

  return (
    <div className="mx-auto w-full max-w-studio px-gutter py-section-sm">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-display-md font-semibold tracking-tight text-ink">
              Studio Dashboard
            </h1>
            <Badge variant="default">
              {session.storageMode === 'supabase'
                ? 'Supabase Cloud'
                : 'Local Storage'}
            </Badge>
            <Badge variant="muted">
              {session.authMode === 'supabase' ? 'Supabase Auth' : 'Verified Session'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-ink-secondary">
            Signed in as <span className="font-medium text-ink">{session.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link href="/" target="_blank">
              View Storefront
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </Button>
        </div>
      </header>

      {error ? (
        <div className="mb-6 rounded-subtle border border-studio-danger/25 bg-studio-danger/10 px-4 py-3 text-sm text-studio-danger">
          {error}
        </div>
      ) : null}

      <Tabs defaultValue="analytics">
        <TabsList>
          <TabsTrigger value="analytics">
            <BarChart3 className="h-3.5 w-3.5" />
            Product Analytics
          </TabsTrigger>
          <TabsTrigger value="products">
            <Package className="h-3.5 w-3.5" />
            Products ({products.length})
          </TabsTrigger>
          <TabsTrigger value="inquiries">
            <Inbox className="h-3.5 w-3.5" />
            Inquiries ({unreadCount} New)
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="h-3.5 w-3.5" />
            Studio Details
          </TabsTrigger>
        </TabsList>

        <TabsContent value="analytics">
          <AnalyticsTab
            overview={overview}
            loading={loading}
            onRefresh={loadDashboardData}
          />
        </TabsContent>

        <TabsContent value="products">
          <ProductsTab
            products={products}
            onSaveProduct={saveProduct}
            onToggleField={toggleProductField}
            onDeleteProduct={removeProduct}
            onUploadImage={uploadImage}
          />
        </TabsContent>

        <TabsContent value="inquiries">
          <InquiriesTab
            inquiries={inquiries}
            onUpdateStatus={setInquiryStatus}
            onRefresh={loadDashboardData}
          />
        </TabsContent>

        <TabsContent value="settings">
          <StudioSettingsTab
            settings={settings}
            storageMode={session.storageMode}
            onSaveSettings={saveSettings}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
