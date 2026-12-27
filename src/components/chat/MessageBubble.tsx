"use client";

import React, { useState, useRef } from 'react';
import { cn } from '@/lib/utils';
import {
  Check,
  CheckCheck,
  Reply,
  Copy,
  Pencil,
  Trash2,
  SmilePlus,
  MoreHorizontal,
  Ban,
} from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { UserAvatar } from './UserAvatar';
import type { ChatMessage } from '@/types/chat';
import { formatMessageTime, QUICK_REACTIONS } from '@/lib/chat-utils';

interface MessageBubbleProps {
  message: ChatMessage;
  currentUserId: string;
  isCurrentUserSender: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  otherUserAvatar?: string;
  otherUserName?: string;
  otherUserId?: string;
  searchQuery?: string;
  onReply: (message: ChatMessage) => void;
  onEdit: (message: ChatMessage) => void;
  onDelete: (message: ChatMessage) => void;
  onCopy: (text: string) => void;
  onToggleReaction: (message: ChatMessage, emoji: string) => void;
}

function highlightText(text: string, query?: string) {
  if (!query?.trim()) return text;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === query.trim().toLowerCase() ? (
      <mark key={idx} className="bg-amber-300/80 text-zinc-950 rounded px-0.5">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

const SWIPE_REPLY_THRESHOLD = 58;
const SWIPE_MAX = 78;

export function MessageBubble({
  message,
  currentUserId,
  isCurrentUserSender,
  isFirstInGroup,
  isLastInGroup,
  otherUserAvatar,
  otherUserName,
  otherUserId,
  searchQuery,
  onReply,
  onEdit,
  onDelete,
  onCopy,
  onToggleReaction,
}: MessageBubbleProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [swipeX, setSwipeX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didVibrateRef = useRef(false);
  const lockedAxisRef = useRef<'x' | 'y' | null>(null);

  const time = formatMessageTime(message.timestamp);
  const reactions = message.reactions || {};
  const reactionEntries = Object.entries(reactions).filter(([, uids]) => uids && uids.length > 0);
  const isDeleted = !!message.deleted;

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isDeleted) return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    lockedAxisRef.current = null;
    didVibrateRef.current = false;

    clearLongPress();
    longPressTimerRef.current = setTimeout(() => {
      try {
        navigator.vibrate?.(15);
      } catch {
        // Ignore unsupported vibration API
      }
      setSheetOpen(true);
    }, 420);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || isDeleted) return;
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;

    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      clearLongPress();
    }

    if (!lockedAxisRef.current) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        lockedAxisRef.current = 'x';
      } else if (Math.abs(dy) > 10) {
        lockedAxisRef.current = 'y';
      }
    }

    if (lockedAxisRef.current === 'x' && dx > 0) {
      setIsSwiping(true);
      const damped = Math.min(SWIPE_MAX, dx * 0.72);
      setSwipeX(damped);
      if (damped >= SWIPE_REPLY_THRESHOLD && !didVibrateRef.current) {
        didVibrateRef.current = true;
        try {
          navigator.vibrate?.(10);
        } catch {
          // Ignore
        }
      }
    }
  };

  const handleTouchEnd = () => {
    clearLongPress();
    if (swipeX >= SWIPE_REPLY_THRESHOLD && !isDeleted) {
      onReply(message);
    }
    setIsSwiping(false);
    setSwipeX(0);
    touchStartRef.current = null;
    lockedAxisRef.current = null;
  };

  const bubbleRadius = isCurrentUserSender
    ? cn(
        'rounded-2xl',
        !isFirstInGroup && 'rounded-tr-md',
        !isLastInGroup ? 'rounded-br-md' : 'rounded-br-sm'
      )
    : cn(
        'rounded-2xl',
        !isFirstInGroup && 'rounded-tl-md',
        !isLastInGroup ? 'rounded-bl-md' : 'rounded-bl-sm'
      );

  return (
    <>
      <div
        className={cn(
          'group relative flex flex-col animate-message-in select-text md:select-text',
          isCurrentUserSender ? 'items-end' : 'items-start',
          isLastInGroup ? 'mb-3' : 'mb-1'
        )}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        {/* Swipe-to-Reply indicator (mobile) */}
        {swipeX > 8 && (
          <div
            aria-hidden="true"
            className="md:hidden absolute left-1 top-1/2 -translate-y-1/2 flex items-center justify-center h-8 w-8 rounded-full bg-secondary border border-border/80 text-primary transition-transform pointer-events-none"
            style={{
              opacity: Math.min(1, swipeX / SWIPE_REPLY_THRESHOLD),
              transform: `translateY(-50%) scale(${swipeX >= SWIPE_REPLY_THRESHOLD ? 1.1 : 0.85})`,
            }}
          >
            <Reply className="h-4 w-4" />
          </div>
        )}

        <div
          className={cn(
            'flex items-end gap-2 max-w-[86%] sm:max-w-[74%] md:max-w-[66%]',
            isCurrentUserSender ? 'flex-row-reverse' : 'flex-row',
            !isSwiping && 'transition-transform duration-200 ease-out'
          )}
          style={swipeX > 0 ? { transform: `translateX(${swipeX}px)` } : undefined}
        >
          {/* Incoming avatar aligned to bottom of group */}
          {!isCurrentUserSender && (
            <div className="w-7 shrink-0 flex justify-center">
              {isLastInGroup ? (
                <UserAvatar
                  name={otherUserName || message.senderName || 'User'}
                  avatar={otherUserAvatar || message.senderAvatar}
                  seed={otherUserId || message.senderId}
                  size="xs"
                />
              ) : null}
            </div>
          )}

          <div className="relative flex flex-col min-w-0">
            {/* Bubble */}
            <div
              onContextMenu={(e) => {
                // On touch devices / mobile widths, prefer the native bottom sheet
                if (!isDeleted && typeof window !== 'undefined' && window.innerWidth < 768) {
                  e.preventDefault();
                  setSheetOpen(true);
                }
              }}
              className={cn(
                'px-3.5 py-2 shadow-sm transition-colors break-words',
                bubbleRadius,
                isDeleted
                  ? 'bg-muted/60 border border-border/60 text-muted-foreground italic'
                  : isCurrentUserSender
                  ? 'bg-brand-gradient text-white'
                  : 'bg-bubble-in text-bubble-in-foreground border border-border/60'
              )}
            >
              {/* Quoted Reply Preview */}
              {!isDeleted && message.replyTo && (
                <div
                  className={cn(
                    'mb-1.5 pl-2.5 pr-2 py-1 rounded-lg border-l-2 text-[11.5px] leading-snug max-w-full',
                    isCurrentUserSender
                      ? 'bg-white/12 border-white/60 text-white/90'
                      : 'bg-secondary/80 border-primary/70 text-muted-foreground'
                  )}
                >
                  <p
                    className={cn(
                      'font-semibold text-[11px]',
                      isCurrentUserSender ? 'text-white' : 'text-foreground'
                    )}
                  >
                    {message.replyTo.senderId === currentUserId
                      ? 'You'
                      : message.replyTo.senderName}
                  </p>
                  <p className="truncate opacity-90">{message.replyTo.text}</p>
                </div>
              )}

              {/* Message Text */}
              {isDeleted ? (
                <p className="text-[13px] flex items-center gap-1.5">
                  <Ban className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  This message was deleted
                </p>
              ) : (
                <p className="text-[14.5px] md:text-[14px] leading-relaxed whitespace-pre-wrap break-words">
                  {highlightText(message.text, searchQuery)}
                </p>
              )}

              {/* Meta row: edited + time + receipt */}
              <div
                className={cn(
                  'flex items-center gap-1 mt-1 text-[10.5px] leading-none select-none',
                  isDeleted
                    ? 'text-muted-foreground justify-end'
                    : isCurrentUserSender
                    ? 'text-white/75 justify-end'
                    : 'text-muted-foreground justify-end'
                )}
              >
                {!isDeleted && message.edited && <span className="mr-0.5">edited</span>}
                <span className="tabular-nums">{time}</span>
                {isCurrentUserSender && !isDeleted && (
                  message.status === 'read' ? (
                    <CheckCheck className="h-3.5 w-3.5 text-sky-200 ml-0.5" aria-label="Read" />
                  ) : (
                    <Check className="h-3.5 w-3.5 text-white/70 ml-0.5" aria-label="Sent" />
                  )
                )}
              </div>
            </div>

            {/* Reaction Pills */}
            {reactionEntries.length > 0 && (
              <div
                className={cn(
                  'flex flex-wrap gap-1 mt-1 z-[1]',
                  isCurrentUserSender ? 'justify-end' : 'justify-start'
                )}
              >
                {reactionEntries.map(([emoji, uids]) => {
                  const reactedByMe = uids.includes(currentUserId);
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => onToggleReaction(message, emoji)}
                      className={cn(
                        'inline-flex items-center gap-1 h-6 px-2 rounded-full text-xs border transition-all active:scale-95',
                        reactedByMe
                          ? 'bg-primary/15 border-primary/50 text-foreground font-medium'
                          : 'bg-card border-border/80 text-muted-foreground hover:border-border hover:text-foreground'
                      )}
                    >
                      <span className="leading-none">{emoji}</span>
                      {uids.length > 1 && (
                        <span className="text-[10.5px] tabular-nums">{uids.length}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop Hover Actions Toolbar */}
          {!isDeleted && (
            <div
              className={cn(
                'hidden md:flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0 mb-1',
                isCurrentUserSender ? 'flex-row-reverse' : 'flex-row'
              )}
            >
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/90 transition-colors"
                    aria-label="Add reaction"
                    title="React"
                  >
                    <SmilePlus className="h-3.5 w-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  align={isCurrentUserSender ? 'end' : 'start'}
                  className="w-auto p-1.5 rounded-full flex items-center gap-0.5 bg-popover/95 backdrop-blur-xl border-border/80 shadow-xl"
                >
                  {QUICK_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => onToggleReaction(message, emoji)}
                      className="h-8 w-8 rounded-full flex items-center justify-center text-base hover:bg-secondary hover:scale-125 transition-all"
                    >
                      {emoji}
                    </button>
                  ))}
                </PopoverContent>
              </Popover>

              <button
                type="button"
                onClick={() => onReply(message)}
                className="h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/90 transition-colors"
                aria-label="Reply"
                title="Reply"
              >
                <Reply className="h-3.5 w-3.5" />
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/90 transition-colors"
                    aria-label="More message actions"
                  >
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="top"
                  align={isCurrentUserSender ? 'end' : 'start'}
                  className="w-36"
                >
                  <DropdownMenuItem onSelect={() => onCopy(message.text)}>
                    <Copy className="mr-2 h-3.5 w-3.5" />
                    <span>Copy</span>
                  </DropdownMenuItem>
                  {isCurrentUserSender && (
                    <>
                      <DropdownMenuItem onSelect={() => onEdit(message)}>
                        <Pencil className="mr-2 h-3.5 w-3.5" />
                        <span>Edit</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => onDelete(message)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="mr-2 h-3.5 w-3.5" />
                        <span>Delete</span>
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>

      {/* Native-style Mobile Bottom Action Sheet (long-press) */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="bottom"
          className="md:hidden rounded-t-3xl bg-card border-border/80 px-4 pt-3 pb-safe"
        >
          <div className="w-10 h-1 rounded-full bg-muted-foreground/30 mx-auto mb-3" />
          <SheetHeader className="sr-only">
            <SheetTitle>Message actions</SheetTitle>
            <SheetDescription>React, reply, copy, edit, or delete this message.</SheetDescription>
          </SheetHeader>

          <p className="text-xs text-muted-foreground truncate px-1 mb-3">
            &ldquo;{message.text}&rdquo;
          </p>

          {/* Big Quick Reaction Row */}
          <div className="flex items-center justify-between gap-1 p-2 rounded-2xl bg-secondary/70 border border-border/60 mb-3">
            {QUICK_REACTIONS.map((emoji) => {
              const reactedByMe = (message.reactions?.[emoji] ?? []).includes(currentUserId);
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onToggleReaction(message, emoji);
                    setSheetOpen(false);
                  }}
                  className={cn(
                    'h-11 w-11 rounded-full flex items-center justify-center text-2xl transition-transform active:scale-125',
                    reactedByMe && 'bg-primary/20 ring-1 ring-primary/50'
                  )}
                >
                  {emoji}
                </button>
              );
            })}
          </div>

          {/* Action List */}
          <div className="space-y-1 pb-3">
            <button
              type="button"
              onClick={() => {
                setSheetOpen(false);
                onReply(message);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-[15px] font-medium hover:bg-secondary active:bg-secondary transition-colors text-left"
            >
              <Reply className="h-5 w-5 text-primary" />
              Reply
            </button>
            <button
              type="button"
              onClick={() => {
                setSheetOpen(false);
                onCopy(message.text);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-[15px] font-medium hover:bg-secondary active:bg-secondary transition-colors text-left"
            >
              <Copy className="h-5 w-5 text-muted-foreground" />
              Copy text
            </button>
            {isCurrentUserSender && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSheetOpen(false);
                    onEdit(message);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-[15px] font-medium hover:bg-secondary active:bg-secondary transition-colors text-left"
                >
                  <Pencil className="h-5 w-5 text-muted-foreground" />
                  Edit message
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSheetOpen(false);
                    onDelete(message);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-[15px] font-medium text-destructive hover:bg-destructive/10 active:bg-destructive/15 transition-colors text-left"
                >
                  <Trash2 className="h-5 w-5" />
                  Delete message
                </button>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
