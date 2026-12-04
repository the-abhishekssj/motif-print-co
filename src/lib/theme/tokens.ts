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

export const DEFAULT_PRODUCT_TYPES: readonly string[] = [
  'Framed Prints',
  'Textured Canvas',
  'Mugs',
  'Mason Jars',
  'Flasks & Bottles',
  'Tote Bags',
  'T-Shirts',
  'Acrylic Keychains',
];

/**
 * Infers a clean segregated product type label for legacy records
 * that predate custom product_type classification.
 */
export function inferDefaultProductType(item: {
  model_type: ModelType;
  slug?: string;
  title?: string;
}): string {
  const labelText = `${item.slug ?? ''} ${item.title ?? ''}`.toLowerCase();
  if (item.model_type === 'framed-print') {
    if (labelText.includes('canvas') && !labelText.includes('framed')) {
      return 'Textured Canvas';
    }
    return 'Framed Prints';
  }
  switch (item.model_type) {
    case 'mug':
      return 'Mugs';
    case 'mason-jar':
      return 'Mason Jars';
    case 'bottle':
      return 'Flasks & Bottles';
    case 'tote-bag':
      return 'Tote Bags';
    case 't-shirt':
      return 'T-Shirts';
    case 'keychain':
      return 'Acrylic Keychains';
    default:
      return 'Framed Prints';
  }
}

/**
 * Collects unique product types in consistent editorial order
 * (curated presets first, followed alphabetically by studio-created custom types).
 */
export function collectProductTypes(
  products: Array<{
    product_type?: string | null;
    model_type: ModelType;
    slug?: string;
    title?: string;
  }>,
  includePresets = true,
): string[] {
  const seen = new Map<string, string>();

  if (includePresets) {
    for (const preset of DEFAULT_PRODUCT_TYPES) {
      seen.set(preset.toLowerCase(), preset);
    }
  }

  const customTypes: string[] = [];
  for (const product of products) {
    const raw =
      (product.product_type ?? '').trim() || inferDefaultProductType(product);
    const key = raw.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, raw);
      const isPreset = DEFAULT_PRODUCT_TYPES.some(
        (preset) => preset.toLowerCase() === key,
      );
      if (!isPreset) {
        customTypes.push(raw);
      }
    }
  }

  const orderedPresets = DEFAULT_PRODUCT_TYPES.filter((preset) =>
    seen.has(preset.toLowerCase()),
  );
  customTypes.sort((a, b) => a.localeCompare(b));
  return [...orderedPresets, ...customTypes];
}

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
