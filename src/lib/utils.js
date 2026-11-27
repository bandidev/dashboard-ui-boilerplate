import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: {
    conflictingClassGroups: {
      // Match Metronic / tailwind-merge v3.4 behavior so font-size overrides
      // (e.g. `<Label className="text-xs">` or `<CardTitle className="text-2sm">`)
      // also reset default `leading-none` to the target text scale's line-height.
      'font-size': ['leading'],
    },
  },
});

/**
 * Merges Tailwind class names, resolving any conflicts.
 *
 * @param inputs - An array of class names to merge.
 * @returns A string of merged and optimized class names.
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
