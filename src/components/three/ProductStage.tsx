'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { ImagePlus, Pause, Play, RotateCcw } from 'lucide-react';
import type { ModelType } from '@/lib/data/types';
import { MODEL_TYPE_LABELS } from '@/lib/theme/tokens';
import { cn } from '@/lib/utils/cn';
import { Button } from '@/components/ui/Button';
import { ViewInRoomPreview } from '@/components/three/ViewInRoomPreview';

const Product3DCanvas = dynamic(
  () =>
    import('@/components/three/Product3DCanvas').then(
      (mod) => mod.Product3DCanvas,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-surface text-xs text-ink-muted">
        Loading 3D studio...
      </div>
    ),
  },
);

interface ProductStageProps {
  title: string;
  modelType: ModelType;
  defaultImageUrl: string;
  galleryUrls: string[];
  selectedFinish?: string;
  allowRoomView?: boolean;
  compact?: boolean;
}

type StageViewMode = '3d' | 'room' | 'artwork';

/**
 * Gallery-clean 3D inspection plinth with floating pill mode switches,
 * sample artwork swatches, and instant browser-local "Try Your Own Photo" preview.
 */
export function ProductStage({
  title,
  modelType,
  defaultImageUrl,
  galleryUrls,
  selectedFinish,
  allowRoomView = false,
  compact = false,
}: ProductStageProps) {
  const [viewMode, setViewMode] = useState<StageViewMode>('3d');
  const [activeImage, setActiveImage] = useState(defaultImageUrl);
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setActiveImage(defaultImageUrl);
  }, [defaultImageUrl]);

  useEffect(() => {
    return () => {
      if (customPhotoUrl) {
        URL.revokeObjectURL(customPhotoUrl);
      }
    };
  }, [customPhotoUrl]);

  function handleVisitorPhotoSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (customPhotoUrl) {
      URL.revokeObjectURL(customPhotoUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setCustomPhotoUrl(objectUrl);
    setActiveImage(objectUrl);
    setViewMode('3d');
  }

  function handleResetToSample() {
    if (customPhotoUrl) {
      URL.revokeObjectURL(customPhotoUrl);
      setCustomPhotoUrl(null);
    }
    setActiveImage(defaultImageUrl);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  const samples = galleryUrls.length > 0 ? galleryUrls : [defaultImageUrl];

  return (
    <div className="flex flex-col">
      {/* Main Light Stone Plinth Stage */}
      <div
        className={cn(
          'relative w-full overflow-hidden rounded-subtle bg-surface',
          compact ? 'h-stage' : 'h-stage sm:h-stage-lg',
        )}
      >
        {/* Floating Mode Pills Top Left */}
        <div className="absolute left-4 top-4 z-20 flex items-center gap-1 rounded-pill bg-pure/90 p-1 shadow-soft backdrop-blur-md">
          <button
            type="button"
            onClick={() => setViewMode('3d')}
            className={cn(
              'rounded-pill px-3.5 py-1.5 text-xs font-medium transition-colors',
              viewMode === '3d'
                ? 'bg-ink text-paper'
                : 'text-ink-secondary hover:text-ink',
            )}
          >
            3D Object
          </button>
          {allowRoomView ? (
            <button
              type="button"
              onClick={() => setViewMode('room')}
              className={cn(
                'rounded-pill px-3.5 py-1.5 text-xs font-medium transition-colors',
                viewMode === 'room'
                  ? 'bg-ink text-paper'
                  : 'text-ink-secondary hover:text-ink',
              )}
            >
              In Room
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setViewMode('artwork')}
            className={cn(
              'rounded-pill px-3.5 py-1.5 text-xs font-medium transition-colors',
              viewMode === 'artwork'
                ? 'bg-ink text-paper'
                : 'text-ink-secondary hover:text-ink',
            )}
          >
            2D Print
          </button>
        </div>

        {/* Floating Rotation Pill Top Right */}
        {viewMode === '3d' ? (
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            aria-label={autoRotate ? 'Pause 3D rotation' : 'Play 3D rotation'}
            className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-pill bg-pure/90 text-ink shadow-soft backdrop-blur-md transition-transform hover:scale-105"
          >
            {autoRotate ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
          </button>
        ) : null}

        {viewMode === '3d' ? (
          <>
            <Product3DCanvas
              modelType={modelType}
              imageUrl={activeImage}
              selectedFinish={selectedFinish}
              autoRotate={autoRotate}
              className="h-full w-full"
            />
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-ink-muted">
              <span>{MODEL_TYPE_LABELS[modelType]} · Drag to rotate</span>
              {customPhotoUrl ? (
                <span className="rounded-pill bg-ink px-3 py-1 text-xs font-medium text-paper">
                  Previewing your photo
                </span>
              ) : null}
            </div>
          </>
        ) : null}

        {viewMode === 'room' && allowRoomView ? (
          <ViewInRoomPreview
            imageUrl={activeImage}
            title={title}
            selectedFinish={selectedFinish}
          />
        ) : null}

        {viewMode === 'artwork' ? (
          <div className="relative h-full w-full p-card">
            <div className="relative h-full w-full">
              <Image
                src={activeImage}
                alt={title}
                fill
                unoptimized={Boolean(customPhotoUrl)}
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-contain"
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Controls Strip Below Plinth */}
      <div className="mt-4 flex flex-col items-start gap-3.5">
        <div className="flex items-center gap-2.5">
          <span className="text-xs text-ink-muted">Sample print:</span>
          <div className="flex items-center gap-2">
            {samples.map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => {
                  setCustomPhotoUrl(null);
                  setActiveImage(url);
                }}
                aria-label={`Select studio placeholder image ${idx + 1}`}
                className={cn(
                  'relative h-9 w-9 overflow-hidden rounded-pill transition-all',
                  activeImage === url && !customPhotoUrl
                    ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper'
                    : 'opacity-55 hover:opacity-100',
                )}
              >
                <Image
                  src={url}
                  alt={`Studio sample ${idx + 1}`}
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleVisitorPhotoSelect}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus className="h-3.5 w-3.5" />
            Try Your Own Photo
          </Button>
          {customPhotoUrl ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetToSample}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
