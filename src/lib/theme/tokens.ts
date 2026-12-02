import type {
  ModelType,
  ProductCategory,
  ProductOrientation,
  ProductTone,
} from '@/lib/data/types';

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  'prints-frames': 'Prints & Frames',
  drinkware: 'Drinkware',
  'apparel-carry': 'Apparel & Carry',
  'desk-objects': 'Acrylic & Objects',
};

export const MODEL_TYPE_LABELS: Record<ModelType, string> = {
  'framed-print': 'Framed Print / Canvas',
  mug: 'Ceramic Mug',
  'mason-jar': 'Mason Jar Mug',
  bottle: 'Insulated Bottle',
  'tote-bag': 'Canvas Tote Bag',
  't-shirt': 'Heavyweight T-Shirt',
  keychain: 'Acrylic Keychain',
};

export const ORIENTATION_LABELS: Record<ProductOrientation, string> = {
  portrait: 'Portrait',
  landscape: 'Landscape',
  square: 'Square',
  object: '3D Object',
};

export const TONE_LABELS: Record<ProductTone, string> = {
  warm: 'Warm',
  monochrome: 'Monochrome',
  architectural: 'Architectural',
  vibrant: 'Vivid',
};

export interface StudioPalette {
  paper: string;
  surface: string;
  pure: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  hairline: string;
}

const DEFAULT_RGB_CHANNELS = {
  paper: '250 249 246',
  surface: '242 240 235',
  pure: '255 255 255',
  ink: '14 14 15',
  inkSecondary: '88 86 82',
  inkMuted: '142 139 133',
  hairline: '222 219 212',
} as const;

function rgbTokenToCss(varName: string, fallbackChannels: string): string {
  if (typeof window === 'undefined') {
    return `rgb(${fallbackChannels})`;
  }
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  return `rgb(${value || fallbackChannels})`;
}

/**
 * Reads active CSS custom properties so Three.js WebGL studio materials
 * match the monochromatic light theme without hardcoding hex codes inside components.
 */
export function getStudioPalette(): StudioPalette {
  return {
    paper: rgbTokenToCss('--color-paper', DEFAULT_RGB_CHANNELS.paper),
    surface: rgbTokenToCss('--color-surface', DEFAULT_RGB_CHANNELS.surface),
    pure: rgbTokenToCss('--color-pure', DEFAULT_RGB_CHANNELS.pure),
    ink: rgbTokenToCss('--color-ink', DEFAULT_RGB_CHANNELS.ink),
    inkSecondary: rgbTokenToCss(
      '--color-ink-secondary',
      DEFAULT_RGB_CHANNELS.inkSecondary,
    ),
    inkMuted: rgbTokenToCss('--color-ink-muted', DEFAULT_RGB_CHANNELS.inkMuted),
    hairline: rgbTokenToCss('--color-hairline', DEFAULT_RGB_CHANNELS.hairline),
  };
}
