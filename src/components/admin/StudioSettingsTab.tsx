'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Cloud, HardDrive, Mail, Save, Send } from 'lucide-react';
import type { StudioSettings } from '@/lib/data/types';
import type {
  EmailConfigStatus,
  SendInquiryEmailResult,
} from '@/lib/notifications/sendInquiryEmail';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Label, Textarea } from '@/components/ui/Input';

interface StudioSettingsTabProps {
  settings: StudioSettings | null;
  storageMode: 'supabase' | 'local';
  onSaveSettings: (patch: Partial<StudioSettings>) => Promise<StudioSettings>;
}

/**
 * Editable studio phone, WhatsApp, walk-in address, hours, and cloud storage guide.
 */
export function StudioSettingsTab({
  settings,
  storageMode,
  onSaveSettings,
}: StudioSettingsTabProps) {
  const [form, setForm] = useState<Partial<StudioSettings>>({});
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [emailStatus, setEmailStatus] = useState<EmailConfigStatus | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testResult, setTestResult] = useState<SendInquiryEmailResult | null>(
    null,
  );

  useEffect(() => {
    if (settings) {
      setForm(settings);
    }
  }, [settings]);

  useEffect(() => {
    fetch('/api/admin/test-email', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { status?: EmailConfigStatus } | null) => {
        if (data?.status) setEmailStatus(data.status);
      })
      .catch(() => undefined);
  }, [savedNotice]);

  async function handleSendTestEmail() {
    setTestingEmail(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/admin/test-email', { method: 'POST' });
      const data = (await res.json()) as SendInquiryEmailResult;
      setTestResult(data);
    } catch {
      setTestResult({ ok: false, error: 'Could not reach server.' });
    } finally {
      setTestingEmail(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveSettings(form);
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-subtle border border-hairline bg-pure p-card lg:col-span-7"
      >
        <div className="border-b border-hairline pb-4">
          <h3 className="font-display text-lg font-semibold text-ink">
            Contact, WhatsApp &amp; Walk-In Details
          </h3>
          <p className="mt-1 text-xs text-ink-secondary">
            Updates apply immediately across the website header, footer, and
            product outreach links.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="set-name">Studio Name</Label>
            <Input
              id="set-name"
              value={form.studio_name || ''}
              onChange={(e) =>
                setForm({ ...form, studio_name: e.target.value })
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="set-email">Studio Email</Label>
            <Input
              id="set-email"
              value={form.email || ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="set-tagline">Studio Tagline</Label>
          <Input
            id="set-tagline"
            value={form.tagline || ''}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="set-phone">Display Phone Number</Label>
            <Input
              id="set-phone"
              value={form.phone || ''}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="set-wa">
              WhatsApp Number (Country Code + Digits)
            </Label>
            <Input
              id="set-wa"
              placeholder="919820041200"
              value={form.whatsapp_number || ''}
              onChange={(e) =>
                setForm({ ...form, whatsapp_number: e.target.value })
              }
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="set-address">Walk-In Address</Label>
          <Textarea
            id="set-address"
            value={form.address || ''}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="set-hours">Opening Hours</Label>
            <Input
              id="set-hours"
              value={form.hours || ''}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="set-maps">Google Maps Link</Label>
            <Input
              id="set-maps"
              value={form.maps_url || ''}
              onChange={(e) => setForm({ ...form, maps_url: e.target.value })}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="set-ig-handle">Instagram Handle</Label>
            <Input
              id="set-ig-handle"
              placeholder="@motifprint.co"
              value={form.instagram_handle || ''}
              onChange={(e) =>
                setForm({ ...form, instagram_handle: e.target.value })
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="set-ig-url">Instagram Profile URL</Label>
            <Input
              id="set-ig-url"
              placeholder="https://instagram.com/motifprint.co"
              value={form.instagram_url || ''}
              onChange={(e) =>
                setForm({ ...form, instagram_url: e.target.value })
              }
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-studio-success">
              <CheckCircle2 className="h-4 w-4" />
              Studio details saved
            </span>
          ) : (
            <span />
          )}

          <Button type="submit" disabled={saving}>
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Studio Details'}
          </Button>
        </div>
      </form>

      {/* Storage Status & Free Cloud Guide */}
      <div className="space-y-4 rounded-subtle border border-hairline bg-pure p-card lg:col-span-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-ink-muted">
            Storage Mode
          </span>
          {storageMode === 'supabase' ? (
            <Badge variant="success">
              <Cloud className="h-3 w-3" /> Supabase Cloud
            </Badge>
          ) : (
            <Badge variant="default">
              <HardDrive className="h-3 w-3" /> Local Instant Mode
            </Badge>
          )}
        </div>

        <h3 className="font-display text-lg font-semibold text-ink">
          {storageMode === 'supabase'
            ? 'Connected to Free-Tier Supabase'
            : 'Running Locally with Zero Cloud Setup'}
        </h3>

        <p className="text-sm leading-relaxed text-ink-secondary">
          {storageMode === 'supabase'
            ? 'Your products, uploaded artwork, visitor analytics, and customer inquiries are saved in your Supabase cloud database.'
            : 'Edits, uploaded images, and analytics are stored locally on your machine. When you deploy online for $0/month, connect Supabase in 3 steps:'}
        </p>

        {storageMode === 'local' ? (
          <ol className="space-y-3 border-t border-hairline pt-4 text-xs leading-relaxed text-ink-secondary">
            <li>
              <strong className="text-ink">1. Create a free Supabase project</strong>{' '}
              at supabase.com (500 MB database + 1 GB image storage free).
            </li>
            <li>
              <strong className="text-ink">2. Run the database script</strong>{' '}
              from <code className="font-medium text-ink">supabase/schema.sql</code>{' '}
              inside Supabase&apos;s SQL Editor.
            </li>
            <li>
              <strong className="text-ink">3. Add your two free keys</strong>{' '}
              into <code className="font-medium text-ink">.env.local</code> (or
              Vercel Environment Variables) and restart—cloud mode activates
              automatically.
            </li>
          </ol>
        ) : null}

        {/* Resend Email Alert Diagnostics */}
        <div className="mt-4 space-y-3 border-t border-hairline pt-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
              <Mail className="h-3.5 w-3.5" /> Email Alerts (Resend)
            </span>
            {emailStatus?.apiKeyConfigured ? (
              <Badge variant="success">Key Loaded</Badge>
            ) : (
              <Badge variant="warning">Missing Key</Badge>
            )}
          </div>

          {emailStatus ? (
            <div className="space-y-1 text-xs text-ink-secondary">
              <p>
                Sending from:{' '}
                <span className="font-medium text-ink">
                  {emailStatus.fromAddress}
                </span>
              </p>
              <p>
                Delivering to:{' '}
                <span className="font-medium text-ink">
                  {emailStatus.recipient || 'Not set'}
                </span>
              </p>
            </div>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSendTestEmail}
            disabled={testingEmail}
          >
            <Send className="h-3.5 w-3.5" />
            {testingEmail ? 'Sending Test...' : 'Send Test Alert Email'}
          </Button>

          {testResult ? (
            <div
              className={
                testResult.ok
                  ? 'rounded-subtle bg-studio-success/10 p-3 text-xs text-studio-success'
                  : 'rounded-subtle bg-studio-danger/10 p-3 text-xs text-studio-danger'
              }
            >
              {testResult.ok
                ? `Test email accepted by Resend for ${testResult.recipient} (ID: ${testResult.id || 'ok'}). Check your Zoho Inbox & Spam.`
                : testResult.error}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
