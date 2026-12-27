"use client";

import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { getAvatarGradient, getAvatarPreset, getInitials } from '@/lib/chat-utils';

interface UserAvatarProps {
  name?: string;
  avatar?: string;
  seed?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
};

const EMOJI_SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'text-sm',
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-2xl',
  xl: 'text-4xl',
};

const DOT_SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'h-2 w-2 border',
  sm: 'h-2.5 w-2.5 border-2',
  md: 'h-2.5 w-2.5 border-2',
  lg: 'h-3.5 w-3.5 border-2',
  xl: 'h-4 w-4 border-2',
};

export function UserAvatar({
  name = 'User',
  avatar,
  seed,
  size = 'md',
  online,
  className,
}: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatar]);

  const preset = getAvatarPreset(avatar);
  const isImageUrl = !!avatar && !preset && !imgFailed && (avatar.startsWith('http://') || avatar.startsWith('https://') || avatar.startsWith('data:'));
  const gradient = preset ? preset.gradient : getAvatarGradient(seed || name);

  return (
    <div className={cn('relative inline-flex shrink-0 select-none', className)}>
      <div
        className={cn(
          'rounded-full overflow-hidden flex items-center justify-center font-semibold text-white ring-1 ring-white/10 shadow-sm',
          !isImageUrl && `bg-gradient-to-br ${gradient}`,
          SIZE_CLASSES[size]
        )}
      >
        {isImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt={name}
            className="h-full w-full object-cover"
            onError={() => setImgFailed(true)}
          />
        ) : preset ? (
          <span className={cn('leading-none', EMOJI_SIZE_CLASSES[size])} role="img" aria-label={preset.label}>
            {preset.emoji}
          </span>
        ) : (
          <span className="leading-none tracking-tight">{getInitials(name)}</span>
        )}
      </div>

      {online !== undefined && online && (
        <span
          className={cn(
            'absolute -bottom-0.5 -right-0.5 rounded-full bg-emerald-500 border-background',
            DOT_SIZE_CLASSES[size]
          )}
          title="Active now"
        />
      )}
    </div>
  );
}
