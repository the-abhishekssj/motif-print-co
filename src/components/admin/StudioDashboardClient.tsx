'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  ExternalLink,
  Inbox,
  LogOut,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from 'lucide-react';
import { useStudioAdmin, type StudioSessionState } from '@/hooks/useStudioAdmin';
import { cn } from '@/lib/utils/cn';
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

type StudioTab = 'analytics' | 'products' | 'inquiries' | 'settings';

/**
 * Private Motif Studio CMS shell featuring a collapsible desktop sidebar
 * with International Orange attention dots and a mobile-first tab bar.
 */
export function StudioDashboardClient({
  initialSession,
}: StudioDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('analytics');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
  const schemaPending = Boolean(overview?.schema_pending);

  const navItems: Array<{
    id: StudioTab;
    label: string;
    shortLabel: string;
    icon: typeof BarChart3;
    badgeText?: string;
    needsAttention: boolean;
  }> = [
    {
      id: 'analytics',
      label: 'Product Analytics',
      shortLabel: 'Analytics',
      icon: BarChart3,
      needsAttention: schemaPending,
    },
    {
      id: 'products',
      label: 'Products',
      shortLabel: `Products (${products.length})`,
      icon: Package,
      badgeText: String(products.length),
      needsAttention: products.length === 0,
    },
    {
      id: 'inquiries',
      label: 'Inquiries',
      shortLabel: unreadCount > 0 ? `Inquiries (${unreadCount})` : 'Inquiries',
      icon: Inbox,
      badgeText: unreadCount > 0 ? `${unreadCount} New` : undefined,
      needsAttention: unreadCount > 0,
    },
    {
      id: 'settings',
      label: 'Studio Details',
      shortLabel: 'Details',
      icon: Settings,
      needsAttention: schemaPending,
    },
  ];

  const activeNav =
    navItems.find((item) => item.id === activeTab) ?? navItems[0];

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => setActiveTab(value as StudioTab)}
      className="flex min-h-screen w-full flex-col md:flex-row"
    >
      {/* Collapsible Desktop Sidebar */}
      <aside
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 flex-col border-r border-hairline bg-pure transition-all duration-200 md:flex',
          sidebarCollapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
        )}
      >
        {/* Sidebar Header + Collapse Toggle */}
        <div
          className={cn(
            'flex h-header items-center border-b border-hairline',
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-5',
          )}
        >
          {!sidebarCollapsed ? (
            <span className="font-display text-base font-semibold tracking-tight text-ink">
              Motif Studio
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-subtle text-ink-secondary transition-colors hover:bg-surface hover:text-ink"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Sidebar Navigation Links */}
        <nav
          aria-label="Studio navigation"
          className="flex-1 space-y-1.5 overflow-y-auto p-3"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex w-full items-center rounded-subtle text-sm font-medium transition-colors',
                  sidebarCollapsed
                    ? 'h-11 justify-center px-0'
                    : 'justify-between gap-3 px-3.5 py-2.5',
                  isActive
                    ? 'bg-ink text-paper'
                    : 'text-ink-secondary hover:bg-surface hover:text-ink',
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed ? <span>{item.label}</span> : null}
                </span>

                {!sidebarCollapsed ? (
                  <span className="flex items-center gap-2">
                    {item.badgeText ? (
                      <span
                        className={cn(
                          'rounded-pill px-2 py-0.5 text-xs',
                          isActive
                            ? 'bg-paper/20 text-paper'
                            : 'bg-surface text-ink-secondary',
                        )}
                      >
                        {item.badgeText}
                      </span>
                    ) : null}
                    {item.needsAttention ? (
                      <span
                        aria-label="Needs attention"
                        className="h-2 w-2 rounded-pill bg-attention"
                      />
                    ) : null}
                  </span>
                ) : item.needsAttention ? (
                  <span
                    aria-label="Needs attention"
                    className="absolute right-2.5 top-2.5 h-2 w-2 rounded-pill bg-attention"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Account, Storefront & Sign Out */}
        <div className="space-y-3 border-t border-hairline p-3">
          {!sidebarCollapsed ? (
            <div className="rounded-subtle bg-surface/75 px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="default">
                  {session.storageMode === 'supabase'
                    ? 'Supabase'
                    : 'Local'}
                </Badge>
                <Badge variant="muted">
                  {session.authMode === 'supabase' ? 'Auth' : 'Verified'}
                </Badge>
              </div>
              <p className="mt-2 truncate text-xs text-ink-secondary">
                {session.email}
              </p>
            </div>
          ) : null}

          <div
            className={cn(
              'flex gap-1.5',
              sidebarCollapsed ? 'flex-col items-center' : 'flex-col',
            )}
          >
            <Link
              href="/"
              target="_blank"
              title={sidebarCollapsed ? 'View Storefront' : undefined}
              className={cn(
                'inline-flex items-center rounded-subtle text-xs font-medium text-ink-secondary transition-colors hover:bg-surface hover:text-ink',
                sidebarCollapsed
                  ? 'h-10 w-10 justify-center'
                  : 'gap-2.5 px-3 py-2',
              )}
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed ? <span>View Storefront</span> : null}
            </Link>

            <button
              type="button"
              onClick={signOut}
              title={sidebarCollapsed ? 'Sign Out' : undefined}
              aria-label="Sign Out"
              className={cn(
                'inline-flex items-center rounded-subtle text-xs font-medium text-ink-secondary transition-colors hover:bg-surface hover:text-ink',
                sidebarCollapsed
                  ? 'h-10 w-10 justify-center'
                  : 'gap-2.5 px-3 py-2 text-left',
              )}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed ? <span>Sign Out</span> : null}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Canvas */}
      <div className="min-w-0 flex-1 px-gutter pb-24 pt-6 md:py-10">
        <div className="mx-auto max-w-studio">
          {/* Mobile Header */}
          <header className="mb-6 flex items-center justify-between gap-3 border-b border-hairline pb-4 md:hidden">
            <div>
              <h1 className="font-display text-xl font-semibold tracking-tight text-ink">
                {activeNav.label}
              </h1>
              <p className="text-xs text-ink-muted">
                Motif Studio · {session.email}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href="/" target="_blank" aria-label="View Storefront">
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={signOut}
                aria-label="Sign Out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            </div>
          </header>

          {/* Desktop Section Header */}
          <header className="mb-8 hidden items-baseline justify-between border-b border-hairline pb-5 md:flex">
            <div>
              <h1 className="font-display text-display-md font-semibold tracking-tight text-ink">
                {activeNav.label}
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">
                Manage your storefront performance, catalog artwork, client
                inquiries, and studio details.
              </p>
            </div>
          </header>

          {/* Fixed Bottom Mobile Tab Bar */}
          <nav
            aria-label="Mobile studio navigation"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-pure/95 backdrop-blur-md md:hidden"
          >
            <TabsList className="grid h-auto w-full grid-cols-4 rounded-none border-0 bg-transparent px-2 py-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const mobileLabel =
                  item.id === 'analytics'
                    ? 'Analytics'
                    : item.id === 'products'
                      ? 'Products'
                      : item.id === 'inquiries'
                        ? 'Inquiries'
                        : 'Details';
                return (
                  <TabsTrigger
                    key={item.id}
                    value={item.id}
                    className="flex-col gap-1 rounded-subtle px-1 py-2"
                  >
                    <span className="relative inline-flex">
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.needsAttention ? (
                        <span
                          aria-label="Needs attention"
                          className="absolute -right-1.5 -top-1 h-2 w-2 rounded-pill bg-attention"
                        />
                      ) : null}
                    </span>
                    <span className="text-badge leading-none">
                      {mobileLabel}
                    </span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </nav>

          {error ? (
            <div className="mb-6 rounded-subtle border border-studio-danger/25 bg-studio-danger/10 px-4 py-3 text-sm text-studio-danger">
              {error}
            </div>
          ) : null}

          <TabsContent value="analytics" className="mt-0">
            <AnalyticsTab
              overview={overview}
              loading={loading}
              onRefresh={loadDashboardData}
            />
          </TabsContent>

          <TabsContent value="products" className="mt-0">
            <ProductsTab
              products={products}
              onSaveProduct={saveProduct}
              onToggleField={toggleProductField}
              onDeleteProduct={removeProduct}
              onUploadImage={uploadImage}
            />
          </TabsContent>

          <TabsContent value="inquiries" className="mt-0">
            <InquiriesTab
              inquiries={inquiries}
              onUpdateStatus={setInquiryStatus}
              onRefresh={loadDashboardData}
            />
          </TabsContent>

          <TabsContent value="settings" className="mt-0">
            <StudioSettingsTab
              settings={settings}
              storageMode={session.storageMode}
              onSaveSettings={saveSettings}
            />
          </TabsContent>
        </div>
      </div>
    </Tabs>
  );
}
