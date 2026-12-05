import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const customTwMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['display-xl', 'display-lg', 'display-md', 'label-tech', 'badge'],
      color: [
        'paper',
        'surface',
        'pure',
        'ink',
        'ink-secondary',
        'ink-muted',
        'hairline',
        'attention',
        'studio-success',
        'studio-warning',
        'studio-danger',
      ],
      radius: ['sharp', 'subtle', 'pill'],
      spacing: [
        'gutter',
        'section',
        'section-sm',
        'card',
        'card-sm',
        'header',
        'stage',
        'stage-lg',
        'thumb',
        'swatch',
        'sidebar',
        'sidebar-collapsed',
      ],
    },
  },
});

/**
 * Merges conditional Tailwind class strings safely while preserving all custom
 * Motif Studio typography, color, spacing, and radius tokens.
 */
export function cn(...inputs: ClassValue[]): string {
  return customTwMerge(clsx(inputs));
}
