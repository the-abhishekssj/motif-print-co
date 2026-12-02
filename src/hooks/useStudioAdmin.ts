'use client';

import { useCallback, useEffect, useState } from 'react';
import type { AdminAuthMode } from '@/lib/auth/adminSession';
import type {
  AnalyticsOverview,
  Inquiry,
  InquiryStatus,
  Product,
  ProductInput,
  StudioSettings,
} from '@/lib/data/types';

export interface StudioSessionState {
  authenticated: boolean;
  email: string | null;
  authMode: AdminAuthMode;
  storageMode: 'supabase' | 'local';
}

/**
 * Encapsulates Studio CMS authentication, analytics polling,
 * product CRUD, media upload, inquiry triage, and settings mutations.
 */
export function useStudioAdmin(initialSession: StudioSessionState) {
  const [session, setSession] = useState<StudioSessionState>(initialSession);
  const [loading, setLoading] = useState<boolean>(initialSession.authenticated);
  const [error, setError] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [settings, setSettings] = useState<StudioSettings | null>(null);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [productsRes, analyticsRes, inquiriesRes, settingsRes] =
        await Promise.all([
          fetch('/api/products?scope=admin', { cache: 'no-store' }),
          fetch('/api/analytics', { cache: 'no-store' }),
          fetch('/api/inquiries', { cache: 'no-store' }),
          fetch('/api/settings', { cache: 'no-store' }),
        ]);

      if (
        productsRes.status === 401 ||
        analyticsRes.status === 401 ||
        inquiriesRes.status === 401
      ) {
        setSession((prev) => ({ ...prev, authenticated: false, email: null }));
        return;
      }

      if (
        !productsRes.ok ||
        !analyticsRes.ok ||
        !inquiriesRes.ok ||
        !settingsRes.ok
      ) {
        throw new Error('Could not load studio dashboard data.');
      }

      const [prodJson, analJson, inqJson, setJson] = (await Promise.all([
        productsRes.json(),
        analyticsRes.json(),
        inquiriesRes.json(),
        settingsRes.json(),
      ])) as [
        { products: Product[] },
        { overview: AnalyticsOverview },
        { inquiries: Inquiry[] },
        { settings: StudioSettings },
      ];

      setProducts(prodJson.products);
      setOverview(analJson.overview);
      setInquiries(inqJson.inquiries);
      setSettings(setJson.settings);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to refresh dashboard.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session.authenticated) {
      loadDashboardData();
    }
  }, [session.authenticated, loadDashboardData]);

  async function signIn(email: string, password: string): Promise<boolean> {
    setError(null);
    const res = await fetch('/api/admin/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = (await res.json()) as {
      error?: string;
      email?: string;
      authMode?: AdminAuthMode;
    };
    if (!res.ok) {
      setError(data.error || 'Authentication failed.');
      return false;
    }
    setSession((prev) => ({
      ...prev,
      authenticated: true,
      email: data.email || email,
      authMode: data.authMode || prev.authMode,
    }));
    return true;
  }

  async function signOut(): Promise<void> {
    await fetch('/api/admin/session', { method: 'DELETE' });
    setSession((prev) => ({ ...prev, authenticated: false, email: null }));
  }

  async function saveProduct(
    input: ProductInput,
    existingId?: string,
  ): Promise<Product> {
    const endpoint = existingId
      ? `/api/products/${existingId}`
      : '/api/products';
    const method = existingId ? 'PATCH' : 'POST';

    const res = await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as { product?: Product; error?: string };
    if (!res.ok || !data.product) {
      throw new Error(data.error || 'Failed to save product.');
    }

    await loadDashboardData();
    return data.product;
  }

  async function toggleProductField(
    productId: string,
    patch: Partial<Pick<Product, 'is_published' | 'is_featured'>>,
  ): Promise<void> {
    const res = await fetch(`/api/products/${productId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      throw new Error('Failed to update product visibility.');
    }
    await loadDashboardData();
  }

  async function removeProduct(productId: string): Promise<void> {
    const res = await fetch(`/api/products/${productId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      throw new Error('Failed to delete product.');
    }
    await loadDashboardData();
  }

  async function uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      throw new Error(data.error || 'Image upload failed.');
    }
    return data.url;
  }

  async function setInquiryStatus(
    inquiryId: string,
    status: InquiryStatus,
  ): Promise<void> {
    const res = await fetch(`/api/inquiries/${inquiryId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      throw new Error('Failed to update inquiry status.');
    }
    await loadDashboardData();
  }

  async function saveSettings(
    patch: Partial<StudioSettings>,
  ): Promise<StudioSettings> {
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as {
      settings?: StudioSettings;
      error?: string;
    };
    if (!res.ok || !data.settings) {
      throw new Error(data.error || 'Failed to save studio settings.');
    }
    setSettings(data.settings);
    return data.settings;
  }

  return {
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
  };
}
