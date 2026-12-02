'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { ProductEventType } from '@/lib/data/types';

const SESSION_KEY = 'motif_visitor_session';
const FLUSH_INTERVAL_SECONDS = 10;
const MAX_ACTIVE_SECONDS_PER_VISIT = 1800;

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'ssr-session';
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `sid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    window.sessionStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return `sid-${Date.now()}`;
  }
}

function sendTelemetryBeacon(payload: {
  product_id: string;
  session_id: string;
  event_type: ProductEventType;
  duration_seconds?: number;
}) {
  const body = JSON.stringify(payload);
  try {
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      const sent = navigator.sendBeacon('/api/telemetry', blob);
      if (sent) return;
    }
  } catch {
    // Fallback to keepalive fetch below
  }

  fetch('/api/telemetry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => undefined);
}

/**
 * Tracks product page visits, active visible linger duration, and WhatsApp/Call actions.
 * Pauses timing automatically whenever the browser tab becomes hidden.
 */
export function useProductTelemetry(productId: string) {
  const sessionIdRef = useRef<string>('pending');
  const pendingSecondsRef = useRef<number>(0);
  const totalLoggedRef = useRef<number>(0);

  const flushLinger = useCallback(() => {
    const delta = Math.floor(pendingSecondsRef.current);
    if (delta <= 0 || totalLoggedRef.current >= MAX_ACTIVE_SECONDS_PER_VISIT) {
      pendingSecondsRef.current = 0;
      return;
    }

    const allowedDelta = Math.min(
      delta,
      MAX_ACTIVE_SECONDS_PER_VISIT - totalLoggedRef.current,
    );
    pendingSecondsRef.current = 0;
    totalLoggedRef.current += allowedDelta;

    sendTelemetryBeacon({
      product_id: productId,
      session_id: sessionIdRef.current,
      event_type: 'linger',
      duration_seconds: allowedDelta,
    });
  }, [productId]);

  useEffect(() => {
    if (!productId) return;
    const sid = getOrCreateSessionId();
    sessionIdRef.current = sid;

    sendTelemetryBeacon({
      product_id: productId,
      session_id: sid,
      event_type: 'view',
    });

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        pendingSecondsRef.current += 1;
        if (pendingSecondsRef.current >= FLUSH_INTERVAL_SECONDS) {
          flushLinger();
        }
      }
    }, 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushLinger();
      }
    };

    const handlePageHide = () => {
      flushLinger();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      flushLinger();
    };
  }, [productId, flushLinger]);

  const trackContactClick = useCallback(
    (type: 'whatsapp_click' | 'call_click') => {
      sendTelemetryBeacon({
        product_id: productId,
        session_id: sessionIdRef.current,
        event_type: type,
      });
    },
    [productId],
  );

  return {
    getSessionId: () => sessionIdRef.current,
    trackContactClick,
  };
}
