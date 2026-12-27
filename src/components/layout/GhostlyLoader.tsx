import React from 'react';
import { cn } from '@/lib/utils';
import { GhostlyLogo } from './GhostlyLogo';

interface GhostlyLoaderProps {
  label?: string;
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const RING_SIZES = {
  sm: { ring: 'h-12 w-12', logo: 'sm' as const },
  md: { ring: 'h-16 w-16', logo: 'lg' as const },
  lg: { ring: 'h-24 w-24', logo: 'xl' as const },
};

export function GhostlyLoader({
  label,
  fullScreen = false,
  size = 'md',
  className,
}: GhostlyLoaderProps) {
  const cfg = RING_SIZES[size];

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center gap-4 select-none',
        fullScreen ? 'min-h-dvh w-full bg-background' : 'flex-1 py-16 w-full',
        className
      )}
    >
      <div className="relative flex items-center justify-center">
        {/* Soft ambient glow */}
        <div
          aria-hidden="true"
          className={cn(
            'absolute rounded-full bg-primary/25 blur-xl animate-pulse',
            cfg.ring
          )}
        />

        {/* Crisp orbital progress ring */}
        <div
          aria-hidden="true"
          className={cn(
            'rounded-full border-2 border-primary/15 border-t-primary border-r-violet-500 animate-spin',
            cfg.ring
          )}
        />

        {/* Centered floating Ghostly icon */}
        <div className="absolute flex items-center justify-center animate-float-slow">
          <GhostlyLogo size={cfg.logo} className="shadow-md" />
        </div>
      </div>

      {label ? (
        <p className="text-sm font-medium text-muted-foreground tracking-tight animate-pulse">
          {label}
        </p>
      ) : (
        <span className="sr-only">Loading…</span>
      )}
    </div>
  );
}
