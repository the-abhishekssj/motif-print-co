import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-pill border px-2 py-0.5 text-badge font-medium leading-none',
  {
    variants: {
      variant: {
        default: 'border-hairline bg-surface text-ink-secondary',
        accent: 'border-ink/20 bg-ink text-paper',
        success: 'border-studio-success/25 bg-studio-success/10 text-studio-success',
        warning: 'border-studio-warning/25 bg-studio-warning/10 text-studio-warning',
        muted: 'border-hairline bg-pure text-ink-muted',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
