'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Pipette, X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface ColorPickerFieldProps {
  value?: string;
  onChange: (hex: string) => void;
  label?: string;
}

interface HsvColor {
  h: number;
  s: number;
  v: number;
}

const QUICK_SWATCH_RGB: Array<{ label: string; rgb: [number, number, number] }> =
  [
    { label: 'Crimson Red', rgb: [200, 30, 30] },
    { label: 'Forest Green', rgb: [22, 101, 52] },
    { label: 'Blush Pink', rgb: [219, 39, 119] },
    { label: 'Cobalt Blue', rgb: [29, 78, 216] },
    { label: 'Warm Gold', rgb: [202, 138, 4] },
    { label: 'Terracotta', rgb: [180, 83, 9] },
    { label: 'Burgundy', rgb: [127, 29, 29] },
    { label: 'Matte Black', rgb: [20, 20, 22] },
    { label: 'Cream White', rgb: [245, 243, 236] },
    { label: 'Slate Grey', rgb: [100, 116, 139] },
  ];

function rgbToHex(r: number, g: number, b: number): string {
  const parts = [r, g, b].map((ch) =>
    Math.max(0, Math.min(255, Math.round(ch)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase(),
  );
  return `#${parts.join('')}`;
}

function hexToRgb(hex: string): [number, number, number] | null {
  const cleaned = hex.replace(/^#/, '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return [
      parseInt(cleaned.slice(0, 2), 16),
      parseInt(cleaned.slice(2, 4), 16),
      parseInt(cleaned.slice(4, 6), 16),
    ];
  }
  return null;
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const val = Math.max(0, Math.min(100, v)) / 100;

  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hue < 60) {
    r1 = c;
    g1 = x;
  } else if (hue < 120) {
    r1 = x;
    g1 = c;
  } else if (hue < 180) {
    g1 = c;
    b1 = x;
  } else if (hue < 240) {
    g1 = x;
    b1 = c;
  } else if (hue < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return [
    Math.round((r1 + m) * 255),
    Math.round((g1 + m) * 255),
    Math.round((b1 + m) * 255),
  ];
}

function rgbToHsv(r: number, g: number, b: number): HsvColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = 60 * (((gn - bn) / delta) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / delta + 2);
    else h = 60 * ((rn - gn) / delta + 4);
  }
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : (delta / max) * 100;
  const v = max * 100;

  return { h: Math.round(h), s: Math.round(s), v: Math.round(v) };
}

/**
 * Figma-style swatch trigger and floating 2D saturation/brightness + hue + hex + eyedropper
 * color picker for assigning accurate color previews to product variants.
 */
export function ColorPickerField({
  value = '',
  onChange,
  label = 'Pick swatch color',
}: ColorPickerFieldProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const svAreaRef = useRef<HTMLDivElement>(null);
  const hueBarRef = useRef<HTMLDivElement>(null);

  const initialHsv = useMemo<HsvColor>(() => {
    const parsed = hexToRgb(value);
    return parsed ? rgbToHsv(...parsed) : { h: 0, s: 80, v: 78 };
  }, [value]);

  const [hsv, setHsv] = useState<HsvColor>(initialHsv);
  const [hexDraft, setHexDraft] = useState(value);
  const [supportsEyeDropper, setSupportsEyeDropper] = useState(false);

  useEffect(() => {
    setSupportsEyeDropper(
      typeof window !== 'undefined' && 'EyeDropper' in window,
    );
  }, []);

  useEffect(() => {
    setHexDraft(value);
    const parsed = hexToRgb(value);
    if (parsed) {
      setHsv(rgbToHsv(...parsed));
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function applyHsv(next: HsvColor) {
    setHsv(next);
    const [r, g, b] = hsvToRgb(next.h, next.s, next.v);
    const nextHex = rgbToHex(r, g, b);
    setHexDraft(nextHex);
    onChange(nextHex);
  }

  function updateFromSvPointer(clientX: number, clientY: number) {
    const rect = svAreaRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    applyHsv({
      h: hsv.h,
      s: Math.round(x * 100),
      v: Math.round((1 - y) * 100),
    });
  }

  function updateFromHuePointer(clientX: number) {
    const rect = hueBarRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    applyHsv({
      h: Math.round(x * 360),
      s: hsv.s,
      v: hsv.v,
    });
  }

  function handleSvPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    updateFromSvPointer(event.clientX, event.clientY);
  }

  function handleSvPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.buttons !== 1) return;
    updateFromSvPointer(event.clientX, event.clientY);
  }

  function handleHuePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    updateFromHuePointer(event.clientX);
  }

  function handleHuePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.buttons !== 1) return;
    updateFromHuePointer(event.clientX);
  }

  function handleHexInput(rawValue: string) {
    setHexDraft(rawValue);
    const parsed = hexToRgb(rawValue);
    if (parsed) {
      const normalized = rgbToHex(...parsed);
      setHsv(rgbToHsv(...parsed));
      onChange(normalized);
    }
  }

  async function handleEyeDropper() {
    if (!supportsEyeDropper) return;
    try {
      const ctor = (
        window as unknown as {
          EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> };
        }
      ).EyeDropper;
      const result = await new ctor().open();
      if (result?.sRGBHex) {
        const parsed = hexToRgb(result.sRGBHex);
        if (parsed) {
          const normalized = rgbToHex(...parsed);
          setHexDraft(normalized);
          setHsv(rgbToHsv(...parsed));
          onChange(normalized);
        }
      }
    } catch {
      // User cancelled eyedropper
    }
  }

  const pureHueCss = `hsl(${hsv.h}, 100%, 50%)`;
  const hasColor = Boolean(hexToRgb(value));

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={label}
        title={hasColor ? `${label} (${value})` : label}
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-subtle border border-hairline bg-pure p-1 transition-colors hover:border-ink/40 focus:outline-none focus:ring-2 focus:ring-ink/20',
          open && 'border-ink',
        )}
      >
        {hasColor ? (
          <span
            className="h-full w-full rounded-subtle border border-ink/10"
            style={{ backgroundColor: value }}
          />
        ) : (
          <span className="h-full w-full rounded-subtle border border-dashed border-ink-muted/50 bg-surface" />
        )}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Color swatch picker"
          className="absolute left-0 top-10 z-50 w-64 max-w-[calc(100vw-2rem)] space-y-3 rounded-subtle border border-hairline bg-pure p-3 shadow-elevated"
        >
          {/* 2D Saturation / Brightness Spectrum Area */}
          <div
            ref={svAreaRef}
            onPointerDown={handleSvPointerDown}
            onPointerMove={handleSvPointerMove}
            style={{ backgroundColor: pureHueCss }}
            className="relative h-36 w-full cursor-crosshair touch-none overflow-hidden rounded-subtle border border-hairline"
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(to right, rgb(255 255 255), transparent)',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(to bottom, transparent, rgb(0 0 0))',
              }}
            />
            <span
              className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 border-pure shadow-soft ring-1 ring-ink/30"
              style={{
                left: `${hsv.s}%`,
                top: `${100 - hsv.v}%`,
                backgroundColor: hasColor ? value : pureHueCss,
              }}
            />
          </div>

          {/* 360° Hue Track */}
          <div
            ref={hueBarRef}
            onPointerDown={handleHuePointerDown}
            onPointerMove={handleHuePointerMove}
            className="relative h-3.5 w-full cursor-ew-resize touch-none rounded-pill border border-hairline"
            style={{
              background:
                'linear-gradient(to right, rgb(255 0 0), rgb(255 255 0), rgb(0 255 0), rgb(0 255 255), rgb(0 0 255), rgb(255 0 255), rgb(255 0 0))',
            }}
          >
            <span
              className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 border-pure shadow-soft ring-1 ring-ink/30"
              style={{
                left: `${(hsv.h / 360) * 100}%`,
                backgroundColor: pureHueCss,
              }}
            />
          </div>

          {/* Hex Input, Eyedropper & Clear */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={hexDraft}
              onChange={(e) => handleHexInput(e.target.value)}
              placeholder="Hex code"
              aria-label="Hex color code"
              className="h-8 w-full rounded-subtle border border-hairline bg-surface/50 px-3 font-mono text-xs uppercase text-ink placeholder:text-ink-muted focus:border-ink focus:bg-pure focus:outline-none"
            />
            {supportsEyeDropper ? (
              <button
                type="button"
                onClick={handleEyeDropper}
                title="Sample color from screen"
                aria-label="Sample color from screen"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-subtle border border-hairline bg-pure text-ink-secondary hover:border-ink/40 hover:text-ink"
              >
                <Pipette className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {hasColor ? (
              <button
                type="button"
                onClick={() => {
                  setHexDraft('');
                  onChange('');
                }}
                title="Clear color swatch"
                aria-label="Clear color swatch"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-subtle border border-hairline bg-pure text-ink-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* Curated Studio Ceramic & Object Swatches */}
          <div className="grid grid-cols-5 gap-2 border-t border-hairline pt-3">
            {QUICK_SWATCH_RGB.map((preset) => {
              const presetHex = rgbToHex(...preset.rgb);
              const isSelected = value.toUpperCase() === presetHex;
              return (
                <button
                  key={preset.label}
                  type="button"
                  title={preset.label}
                  aria-label={preset.label}
                  onClick={() => {
                    setHexDraft(presetHex);
                    setHsv(rgbToHsv(...preset.rgb));
                    onChange(presetHex);
                  }}
                  style={{ backgroundColor: presetHex }}
                  className={cn(
                    'h-6 w-full rounded-subtle border transition-transform hover:scale-105',
                    isSelected
                      ? 'border-ink ring-1 ring-ink ring-offset-1 ring-offset-pure'
                      : 'border-ink/15',
                  )}
                />
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
