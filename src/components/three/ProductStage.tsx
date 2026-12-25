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
  modelUrl?: string;
  modelPrintAspect?: number | null;
  is3DEnabled?: boolean;
  defaultImageUrl: string;
  galleryUrls: string[];
  selectedFinish?: string;
  selectedColorHex?: string;
  selectedVariantName?: string;
  allowRoomView?: boolean;
  compact?: boolean;
}

type StageViewMode = '3d' | 'gallery' | 'room' | 'artwork';

/**
 * Gallery inspection plinth that switches cleanly between interactive WebGL 3D
 * and high-res photo gallery + 2D photo upload preview depending on `is3DEnabled`.
 */
export function ProductStage({
  title,
  modelType,
  modelUrl,
  modelPrintAspect,
  is3DEnabled = true,
  defaultImageUrl,
  galleryUrls,
  selectedFinish,
  selectedColorHex,
  selectedVariantName,
  allowRoomView = false,
  compact = false,
}: ProductStageProps) {
  const [viewMode, setViewMode] = useState<StageViewMode>(
    is3DEnabled ? '3d' : 'gallery',
  );
  const [activeImage, setActiveImage] = useState(defaultImageUrl);
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setActiveImage(defaultImageUrl);
  }, [defaultImageUrl]);

  useEffect(() => {
    setViewMode((current) => {
      if (!is3DEnabled && current === '3d') return 'gallery';
      if (is3DEnabled && current === 'gallery') return '3d';
      if (!allowRoomView && current === 'room') {
        return is3DEnabled ? '3d' : 'gallery';
      }
      return current;
    });
  }, [is3DEnabled, allowRoomView]);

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
    setViewMode(is3DEnabled ? '3d' : 'artwork');
  }

  function handleResetToSample() {
    if (customPhotoUrl) {
      URL.revokeObjectURL(customPhotoUrl);
      setCustomPhotoUrl(null);
    }
    setActiveImage(defaultImageUrl);
    setViewMode(is3DEnabled ? '3d' : 'gallery');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  const samples = galleryUrls.length > 0 ? galleryUrls : [defaultImageUrl];
  const stageImage = customPhotoUrl || activeImage;

  return (
    <div className="flex flex-col gap-4">
      {/* Main Light Stone Plinth Stage */}
      <div
        className={cn(
          'relative w-full overflow-hidden rounded-subtle bg-surface',
          compact ? 'h-stage' : 'h-stage sm:h-stage-lg',
        )}
      >
        {/* Floating Mode Pills Top Left */}
        <div className="absolute left-4 top-4 z-20 flex items-center gap-1 rounded-pill bg-pure/90 p-1 shadow-soft backdrop-blur-md">
          {is3DEnabled ? (
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={cn(
                'rounded-pill px-3 py-1 text-xs font-medium transition-colors',
                viewMode === '3d'
                  ? 'bg-ink text-paper'
                  : 'text-ink-secondary hover:text-ink',
              )}
            >
              3D Object
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setViewMode('gallery')}
              className={cn(
                'rounded-pill px-3 py-1 text-xs font-medium transition-colors',
                viewMode === 'gallery'
                  ? 'bg-ink text-paper'
                  : 'text-ink-secondary hover:text-ink',
              )}
            >
              Photos
            </button>
          )}

          {allowRoomView ? (
            <button
              type="button"
              onClick={() => setViewMode('room')}
              className={cn(
                'rounded-pill px-3 py-1 text-xs font-medium transition-colors',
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
              'rounded-pill px-3 py-1 text-xs font-medium transition-colors',
              viewMode === 'artwork'
                ? 'bg-ink text-paper'
                : 'text-ink-secondary hover:text-ink',
            )}
          >
            2D Print
          </button>
        </div>

        {/* Floating Rotation Pill Top Right (3D Mode Only) */}
        {is3DEnabled && viewMode === '3d' ? (
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            aria-label={autoRotate ? 'Pause 3D rotation' : 'Play 3D rotation'}
            className="absolute right-4 top-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-pill bg-pure/90 text-ink shadow-soft backdrop-blur-md transition-transform hover:scale-105"
          >
            {autoRotate ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
          </button>
        ) : null}

        {is3DEnabled && viewMode === '3d' ? (
          <>
            <Product3DCanvas
              modelType={modelType}
              modelUrl={modelUrl}
              modelPrintAspect={modelPrintAspect}
              imageUrl={stageImage}
              selectedFinish={selectedFinish}
              selectedColorHex={selectedColorHex}
              selectedVariantName={selectedVariantName}
              autoRotate={autoRotate}
              className="h-full w-full"
            />
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 text-xs text-ink-muted">
              <span>{MODEL_TYPE_LABELS[modelType]} · Drag to rotate</span>
              {customPhotoUrl ? (
                <span className="rounded-pill bg-ink px-3 py-1 text-xs font-medium text-paper">
                  Previewing your photo
                </span>
              ) : null}
            </div>
          </>
        ) : null}

        {viewMode === 'gallery' ? (
          <div className="relative h-full w-full px-8 pb-12 pt-16">
            <div className="relative h-full w-full">
              <Image
                src={activeImage}
                alt={title}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-contain"
              />
            </div>
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 text-xs text-ink-muted">
              <span>Studio Product Gallery</span>
              {selectedFinish ? (
                <span className="rounded-pill bg-pure/90 px-3 py-1 text-xs font-medium text-ink shadow-soft backdrop-blur-sm">
                  {selectedFinish}
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        {viewMode === 'room' && allowRoomView ? (
          <ViewInRoomPreview
            imageUrl={stageImage}
            title={title}
            selectedFinish={selectedFinish}
          />
        ) : null}

        {viewMode === 'artwork' ? (
          <div className="relative h-full w-full px-8 pb-12 pt-16">
            <div className="relative h-full w-full">
              <Image
                src={stageImage}
                alt={title}
                fill
                unoptimized={Boolean(customPhotoUrl)}
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-contain"
              />
            </div>
            {customPhotoUrl ? (
              <div className="pointer-events-none absolute bottom-4 right-4">
                <span className="rounded-pill bg-ink px-3 py-1 text-xs font-medium text-paper">
                  Previewing your photo (2D)
                </span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Controls Strip Below Plinth */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="shrink-0 whitespace-nowrap text-xs text-ink-muted">
            {is3DEnabled ? 'Sample print:' : 'Product views:'}
          </span>
          <div className="flex items-center gap-2">
            {samples.map((url, idx) => {
              const isSelectedSample =
                activeImage === url && (viewMode === 'gallery' || !customPhotoUrl);
              return (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (!is3DEnabled) {
                      setViewMode('gallery');
                    } else if (customPhotoUrl) {
                      setCustomPhotoUrl(null);
                    }
                    setActiveImage(url);
                  }}
                  aria-label={`Select studio image ${idx + 1}`}
                  className={cn(
                    'h-9 w-9 shrink-0 rounded-pill border p-1 transition-all',
                    isSelectedSample
                      ? 'border-ink opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-100',
                  )}
                >
                  <span className="relative block h-full w-full overflow-hidden rounded-pill">
                    <Image
                      src={url}
                      alt={`Studio view ${idx + 1}`}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  </span>
                </button>
              );
            })}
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
