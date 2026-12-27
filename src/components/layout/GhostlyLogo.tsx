import React from 'react';
import { cn } from '@/lib/utils';

interface GhostlyLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  alt?: string;
}

const SIZE_CLASSES: Record<NonNullable<GhostlyLogoProps['size']>, string> = {
  xs: 'h-5 w-5 rounded-[6px]',
  sm: 'h-8 w-8 rounded-[9px]',
  md: 'h-9 w-9 rounded-[10px]',
  lg: 'h-10 w-10 rounded-[12px]',
  xl: 'h-16 w-16 rounded-[18px]',
};

export function GhostlyLogo({
  size = 'md',
  className,
  alt = 'Ghostly',
}: GhostlyLogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/ghostly-icon.png"
      alt={alt}
      width={64}
      height={64}
      className={cn(
        'shrink-0 object-cover select-none ring-1 ring-white/15 shadow-sm',
        SIZE_CLASSES[size],
        className
      )}
    />
  );
}
