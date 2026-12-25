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

export interface BuiltInModelPreset {
  id: string;
  label: string;
  url: string;
  modelType: ModelType;
  printAspect: number;
  supportsAccentColor: boolean;
  hint: string;
}

export const BUILT_IN_3D_MODELS: readonly BuiltInModelPreset[] = [
  {
    id: 'classic-mug',
    label: 'Classic White Mug (.glb)',
    url: '/models/mug.glb',
    modelType: 'mug',
    printAspect: 2.4955,
    supportsAccentColor: false,
    hint: 'Slots: MugBody, PrintArea',
  },
  {
    id: 'heart-handle-mug',
    label: 'Heart Handle Two-Tone Mug (.glb)',
    url: '/models/mug-heart-handle.glb',
    modelType: 'mug',
    printAspect: 2.8443,
    supportsAccentColor: true,
    hint: 'Slots: MugBody, PrintArea, AccentColor (live-tinted by variant colors)',
  },
  {
    id: 'patch-mug',
    label: 'Color / Black Patch Mug (.glb)',
    url: '/models/mug-patch.glb',
    modelType: 'mug',
    printAspect: 2.4423,
    supportsAccentColor: true,
    hint: 'Slots: PrintArea (white printable patch), AccentColor (base cup, rim & handle)',
  },
];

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

export const DEFAULT_SUBTYPES_BY_TYPE: Record<string, readonly string[]> = {
  mugs: [
    'Classic White',
    'Heart Handle',
    'Two-Tone',
    'Gold Handle',
    'Patch',
    'Black Patch',
    'Frosted',
  ],
  'framed prints': ['Box Frame', 'Floating Frame', 'Matte Border'],
  'textured canvas': ['Gallery Wrapped', 'Floating Framed'],
  'mason jars': ['Frosted Glass', 'Clear Glass'],
  'flasks & bottles': ['Double-Wall Insulated', 'Sports Sipper'],
  'tote bags': ['Heavyweight Canvas', 'Gusset Carry'],
  't-shirts': ['Boxy Oversized', 'Classic Crew'],
  'acrylic keychains': ['Rectangular Cast', 'Custom Die-Cut'],
};

export const DEFAULT_VARIANT_TYPES: readonly string[] = [
  'Color',
  'Finish',
  'Size',
  'Capacity',
  'Rim & Handle Color',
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

/**
 * Collects unique sub-types for a specific Product Type (or across all products),
 * preserving preset ordering when `includePresets` is true.
 */
export function collectSubtypesForType(
  products: Array<{
    product_type?: string | null;
    has_subtype?: boolean;
    product_subtype?: string | null;
    model_type: ModelType;
    slug?: string;
    title?: string;
  }>,
  productType: string,
  includePresets = false,
): string[] {
  const normalizedTarget = productType.trim().toLowerCase();
  const presets =
    normalizedTarget && normalizedTarget !== 'all'
      ? (DEFAULT_SUBTYPES_BY_TYPE[normalizedTarget] ?? [])
      : [];

  const seen = new Map<string, string>();
  if (includePresets) {
    for (const preset of presets) {
      seen.set(preset.toLowerCase(), preset);
    }
  }

  const customSubtypes: string[] = [];
  for (const product of products) {
    if (!product.has_subtype) continue;
    const rawSub = (product.product_subtype ?? '').trim();
    if (!rawSub) continue;

    if (normalizedTarget && normalizedTarget !== 'all') {
      const pType = (
        (product.product_type ?? '').trim() || inferDefaultProductType(product)
      ).toLowerCase();
      if (pType !== normalizedTarget) continue;
    }

    const key = rawSub.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, rawSub);
      const isPreset = presets.some((p) => p.toLowerCase() === key);
      if (!isPreset) {
        customSubtypes.push(rawSub);
      }
    }
  }

  const orderedPresets = presets.filter((p) => seen.has(p.toLowerCase()));
  customSubtypes.sort((a, b) => a.localeCompare(b));
  return [...orderedPresets, ...customSubtypes];
}

/**
 * Formats a concise human-readable variant summary (e.g. "5 Colors", "3 Sizes").
 */
export function formatVariantCount(
  count: number,
  variantType?: string | null,
): string {
  const rawType = (variantType ?? '').trim();
  if (!rawType) {
    return `${count} ${count === 1 ? 'Option' : 'Options'}`;
  }
  if (count === 1) {
    return `1 ${rawType}`;
  }
  const lower = rawType.toLowerCase();
  if (lower.endsWith('s')) {
    return `${count} ${rawType}`;
  }
  if (lower.endsWith('y') && !/[aeiou]y$/i.test(lower)) {
    return `${count} ${rawType.slice(0, -1)}ies`;
  }
  if (lower.endsWith('ch') || lower.endsWith('sh') || lower.endsWith('x')) {
    return `${count} ${rawType}es`;
  }
  return `${count} ${rawType}s`;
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

function channelsToHex(channels: string): string {
  const parts = channels
    .trim()
    .split(/\s+/)
    .map((n) => Math.max(0, Math.min(255, Number(n) || 0)));
  return (
    '#' +
    parts.map((n) => n.toString(16).padStart(2, '0')).join('')
  );
}

/**
 * Returns canonical hex theme colors for web manifest metadata without raw color literals in app files.
 */
export function getStudioThemeHex(): {
  paper: string;
  surface: string;
  ink: string;
  inkSecondary: string;
  hairline: string;
} {
  return {
    paper: channelsToHex(DEFAULT_RGB_CHANNELS.paper),
    surface: channelsToHex(DEFAULT_RGB_CHANNELS.surface),
    ink: channelsToHex(DEFAULT_RGB_CHANNELS.ink),
    inkSecondary: channelsToHex(DEFAULT_RGB_CHANNELS.inkSecondary),
    hairline: channelsToHex(DEFAULT_RGB_CHANNELS.hairline),
  };
}
