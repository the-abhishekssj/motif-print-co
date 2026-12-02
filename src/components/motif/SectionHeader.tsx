import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/**
 * Clean editorial section heading with deliberate breathing room and zero eyebrow clutter.
 */
export function SectionHeader({
  title,
  description,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        'mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end',
        className,
      )}
    >
      <div className="max-w-prose-studio">
        <h2 className="font-display text-display-lg font-medium tracking-tight text-ink">
          {title}
        </h2>
        {description ? (
          <p className="mt-4 text-base leading-relaxed text-ink-secondary">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
