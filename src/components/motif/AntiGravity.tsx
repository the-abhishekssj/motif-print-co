'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { cn } from '@/lib/utils/cn';

export type AntiGravityPreset = 'fade-up' | 'float' | 'stagger' | 'item';

interface AntiGravityProps {
  children: ReactNode;
  preset?: AntiGravityPreset;
  delay?: number;
  className?: string;
}

const EASE_ARCHITECTURAL = [0.22, 1, 0.36, 1] as const;

const PRESET_VARIANTS: Record<AntiGravityPreset, Variants> = {
  'fade-up': {
    hidden: { opacity: 0, y: 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.65, ease: EASE_ARCHITECTURAL },
    },
  },
  float: {
    hidden: { opacity: 0, y: 28, scale: 0.985 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.8, ease: EASE_ARCHITECTURAL },
    },
  },
  stagger: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  },
  item: {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.55, ease: EASE_ARCHITECTURAL },
    },
  },
};

/**
 * Single reusable Framer Motion wrapper for Motif's anti-gravity scroll and elevation effects.
 * Centralizes motion choreography and honors user reduced-motion settings across all pages.
 */
export function AntiGravity({
  children,
  preset = 'fade-up',
  delay = 0,
  className,
}: AntiGravityProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  if (preset === 'item') {
    return (
      <motion.div
        initial="hidden"
        animate="visible"
        variants={PRESET_VARIANTS.item}
        transition={{ duration: 0.35, delay, ease: EASE_ARCHITECTURAL }}
        className={cn(className)}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 'some' }}
      variants={PRESET_VARIANTS[preset]}
      transition={{ delay }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}
