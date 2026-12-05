'use client';

import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-pill border border-hairline bg-surface transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-ink data-[state=checked]:bg-ink',
      className,
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      className={cn(
        'pointer-events-none block h-4 w-4 translate-x-1 rounded-pill bg-ink-muted transition-transform data-[state=checked]:translate-x-5 data-[state=checked]:bg-paper',
      )}
    />
  </SwitchPrimitive.Root>
));
Switch.displayName = SwitchPrimitive.Root.displayName;

/**
 * Compact sliding toggle switch with an open/closed eye icon built inside the thumb
 * for toggling storefront visibility cleanly without extra text labels.
 */
export const VisibilitySwitch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, checked, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    checked={checked}
    className={cn(
      'peer inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-pill border border-hairline bg-surface transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-ink data-[state=checked]:bg-ink',
      className,
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      className={cn(
        'pointer-events-none flex h-5 w-5 translate-x-0.5 items-center justify-center rounded-pill bg-pure text-ink-secondary shadow-soft transition-transform data-[state=checked]:translate-x-6 data-[state=checked]:text-ink',
      )}
    >
      {checked ? (
        <Eye className="h-3 w-3" aria-hidden="true" />
      ) : (
        <EyeOff className="h-3 w-3" aria-hidden="true" />
      )}
    </SwitchPrimitive.Thumb>
  </SwitchPrimitive.Root>
));
VisibilitySwitch.displayName = 'VisibilitySwitch';
