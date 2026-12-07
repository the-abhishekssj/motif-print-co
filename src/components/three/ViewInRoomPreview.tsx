'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils/cn';

interface ViewInRoomPreviewProps {
  imageUrl: string;
  title: string;
  selectedFinish?: string;
}

const SCALE_PRESETS = [
  { id: 'A3', label: 'A3 · 30 × 42 cm', baseMaxClass: 'max-w-32 max-h-40' },
  { id: 'A2', label: 'A2 · 42 × 59 cm', baseMaxClass: 'max-w-44 max-h-52' },
  { id: 'A1', label: 'A1 · 59 × 84 cm', baseMaxClass: 'max-w-56 max-h-64' },
] as const;

/**
 * Light architectural wall-scale visualizer comparing framed print sizes
 * while adapting frame proportions to the photo's natural aspect ratio.
 */
export function ViewInRoomPreview({
  imageUrl,
  title,
  selectedFinish,
}: ViewInRoomPreviewProps) {
  const [scaleId, setScaleId] = useState<'A3' | 'A2' | 'A1'>('A2');
  const [aspectRatio, setAspectRatio] = useState<number>(0.75);

  const activeScale =
    SCALE_PRESETS.find((s) => s.id === scaleId) ?? SCALE_PRESETS[1];

  const finishLower = (selectedFinish || '').toLowerCase();
  const isAsh = finishLower.includes('ash');
  const isCanvas = finishLower.includes('canvas');
  const isSteel =
    finishLower.includes('steel') || finishLower.includes('aluminum');

  const isWide = aspectRatio >= 1.1;

  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-surface px-8 pb-6 pt-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="text-xs font-medium text-ink-secondary">
          Wall Scale Reference · 2.4m Gallery Elevation
        </span>

        <div className="flex items-center gap-1 rounded-pill bg-pure p-1 shadow-soft">
          {SCALE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setScaleId(preset.id)}
              className={cn(
                'rounded-pill px-3 py-1 text-xs font-medium transition-colors',
                scaleId === preset.id
                  ? 'bg-ink text-paper'
                  : 'text-ink-secondary hover:text-ink',
              )}
            >
              {preset.id}
            </button>
          ))}
        </div>
      </div>

      <div className="relative my-auto flex flex-col items-center justify-center py-4">
        <div
          className={cn(
            'relative inline-flex items-center justify-center transition-all duration-300 shadow-gallery',
            isCanvas
              ? 'border border-hairline p-0'
              : isAsh
                ? 'border-4 border-hairline bg-pure p-3'
                : isSteel
                  ? 'border-4 border-ink-muted bg-pure p-3'
                  : 'border-4 border-ink bg-pure p-3',
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={imageUrl}
            src={imageUrl}
            alt={title}
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                setAspectRatio(img.naturalWidth / img.naturalHeight);
              }
            }}
            className={cn(
              'block object-contain transition-all duration-300',
              isWide
                ? scaleId === 'A3'
                  ? 'max-h-36 max-w-44'
                  : scaleId === 'A2'
                    ? 'max-h-44 max-w-56'
                    : 'max-h-52 max-w-64'
                : activeScale.baseMaxClass,
            )}
          />
        </div>

        <span className="mt-4 text-xs font-medium text-ink-secondary">
          {activeScale.label}
        </span>

        {/* Minimal Gallery Plinth / Credenza Reference */}
        <div className="mt-6 flex w-full max-w-md flex-col items-center">
          <div className="h-2 w-full bg-hairline" />
          <div className="grid w-11/12 grid-cols-3 gap-1 border-x border-b border-hairline bg-paper p-2">
            <div className="h-12 bg-surface" />
            <div className="h-12 bg-surface" />
            <div className="h-12 bg-surface" />
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-ink-muted">
        Proportioned against a 140 cm architectural credenza
      </div>
    </div>
  );
}
