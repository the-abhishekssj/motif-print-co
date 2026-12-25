import * as THREE from 'three';
import { getStudioPalette, type StudioPalette } from '@/lib/theme/tokens';
import { resolve3DTextureUrl } from '@/lib/utils/format';

export interface LoadedArtworkTexture {
  texture: THREE.Texture;
  aspectRatio: number;
}

/**
 * Computes [width, height] inside a printable bounding box while strictly preserving
 * the source image's natural aspect ratio (width / height).
 */
export function fitWithinBounds(
  aspectRatio: number,
  maxWidth: number,
  maxHeight: number,
): [number, number] {
  const safeAspect =
    Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
  if (safeAspect >= maxWidth / maxHeight) {
    return [maxWidth, maxWidth / safeAspect];
  }
  return [maxHeight * safeAspect, maxHeight];
}

/**
 * Computes physical cylindrical wrap height and arc angle (thetaLength in radians)
 * so wrapped artwork on mugs, mason jars, and bottles preserves its true aspect ratio
 * without stretching or colliding with handles.
 */
export function fitCylinderWrap(
  aspectRatio: number,
  radius: number,
  maxHeight: number,
  maxArcRadians: number,
): { height: number; thetaLength: number } {
  const safeAspect =
    Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
  const maxArcWidth = radius * maxArcRadians;
  const widthAtMaxHeight = maxHeight * safeAspect;

  if (widthAtMaxHeight <= maxArcWidth) {
    return {
      height: maxHeight,
      thetaLength: Math.max(0.08, widthAtMaxHeight / radius),
    };
  }

  return {
    height: Math.max(0.35, maxArcWidth / safeAspect),
    thetaLength: maxArcRadians,
  };
}

/**
 * Generates a lightweight procedural linen/paper grain bump map purely in memory
 * for textured canvas and fine-art print surfaces without external texture fetches.
 */
export function createPaperGrainTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const pxIndex = i / 4;
    const x = pxIndex % size;
    const y = Math.floor(pxIndex / size);
    const weave = ((x + y) % 4 === 0 ? 16 : 0) + ((x * 7 + y * 13) % 20);
    const tone = 122 + weave;
    img.data[i] = tone;
    img.data[i + 1] = tone;
    img.data[i + 2] = tone;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  return texture;
}

/**
 * Creates a clean monochrome fallback texture from CSS tokens when an image is loading or unavailable.
 */
export function createFallbackStudioTexture(
  palette: StudioPalette,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, 432, 432);

  ctx.fillStyle = palette.ink;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MOTIF PRINT CO.', 256, 250);

  ctx.fillStyle = palette.inkMuted;
  ctx.font = '15px sans-serif';
  ctx.fillText('STUDIO SAMPLE', 256, 282);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Composites a loaded artwork texture centered inside a fixed-aspect print-area canvas
 * filled with the base object color so GLB UV wraps preserve exact photo aspect ratio
 * without stretching. Uses `flipY = false` to match glTF UV coordinates.
 */
export function createContainedPrintTexture(
  sourceTexture: THREE.Texture | null,
  sourceAspectRatio: number,
  targetAspectRatio: number,
  backgroundColor: string,
  width = 2048,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const safeTargetAspect =
    Number.isFinite(targetAspectRatio) && targetAspectRatio > 0
      ? targetAspectRatio
      : 1;
  const height = Math.max(128, Math.round(width / safeTargetAspect));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, width, height);

  const img = sourceTexture?.image as CanvasImageSource | undefined;
  if (img) {
    const [drawW, drawH] = fitWithinBounds(sourceAspectRatio, width, height);
    const offsetX = (width - drawW) / 2;
    const offsetY = (height - drawH) / 2;
    try {
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    } catch {
      // Keep clean base color if canvas drawing is blocked
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Loads a Texture safely across local /uploads, blob: visitor photos, and proxied URLs,
 * returning both the Three.js Texture and its exact natural aspect ratio (width / height).
 */
export function loadSafeTexture(
  sourceUrl: string,
  onLoaded: (result: LoadedArtworkTexture) => void,
  onFallback: () => void,
): () => void {
  let cancelled = false;
  const resolved = resolve3DTextureUrl(sourceUrl);
  if (!resolved) {
    onFallback();
    return () => {
      cancelled = true;
    };
  }

  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');

  loader.load(
    resolved,
    (loaded) => {
      if (cancelled) {
        loaded.dispose();
        return;
      }
      const img = loaded.image as
        | { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number }
        | undefined;
      const w = img?.naturalWidth || img?.width || 1;
      const h = img?.naturalHeight || img?.height || 1;
      const aspectRatio = h > 0 ? w / h : 1;

      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = 8;
      loaded.wrapS = THREE.ClampToEdgeWrapping;
      loaded.wrapT = THREE.ClampToEdgeWrapping;
      loaded.needsUpdate = true;
      onLoaded({ texture: loaded, aspectRatio });
    },
    undefined,
    () => {
      if (!cancelled) {
        onFallback();
      }
    },
  );

  return () => {
    cancelled = true;
  };
}

export function resolveFinishTone(
  finish: string | undefined,
  palette: StudioPalette,
): { color: string; metalness: number; roughness: number; isCanvas: boolean } {
  const normalized = (finish || '').toLowerCase();
  if (normalized.includes('canvas')) {
    return {
      color: palette.paper,
      metalness: 0.02,
      roughness: 0.88,
      isCanvas: true,
    };
  }
  if (
    normalized.includes('ash') ||
    normalized.includes('wood') ||
    normalized.includes('natural')
  ) {
    return {
      color: palette.hairline,
      metalness: 0.06,
      roughness: 0.68,
      isCanvas: false,
    };
  }
  if (normalized.includes('steel') || normalized.includes('aluminum')) {
    return {
      color: palette.inkMuted,
      metalness: 0.82,
      roughness: 0.24,
      isCanvas: false,
    };
  }
  if (normalized.includes('cream') || normalized.includes('white')) {
    return {
      color: palette.pure,
      metalness: 0.04,
      roughness: 0.38,
      isCanvas: false,
    };
  }
  if (normalized.includes('brass') || normalized.includes('copper')) {
    return {
      color: palette.inkSecondary,
      metalness: 0.78,
      roughness: 0.28,
      isCanvas: false,
    };
  }
  return {
    color: palette.ink,
    metalness: 0.25,
    roughness: 0.42,
    isCanvas: false,
  };
}

export function getPaletteSafe(): StudioPalette {
  return getStudioPalette();
}
