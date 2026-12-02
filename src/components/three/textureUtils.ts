import * as THREE from 'three';
import { getStudioPalette, type StudioPalette } from '@/lib/theme/tokens';
import { resolve3DTextureUrl } from '@/lib/utils/format';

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
export function createFallbackStudioTexture(palette: StudioPalette): THREE.CanvasTexture | null {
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
 * Loads a Texture safely across local /uploads, blob: visitor photos, and proxied URLs.
 */
export function loadSafeTexture(
  sourceUrl: string,
  onLoaded: (texture: THREE.Texture) => void,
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
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = 8;
      loaded.wrapS = THREE.ClampToEdgeWrapping;
      loaded.wrapT = THREE.ClampToEdgeWrapping;
      loaded.needsUpdate = true;
      onLoaded(loaded);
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
  if (normalized.includes('ash') || normalized.includes('wood') || normalized.includes('natural')) {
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
