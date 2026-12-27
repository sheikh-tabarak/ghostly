"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  MoreVertical,
  Search,
  UserX,
  UserCheck,
  ShieldAlert,
  Info,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import type { Chat } from '@/types/chat';
import type { UserProfile } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { UserAvatar } from './UserAvatar';
import { formatLastSeen, isUserOnline } from '@/lib/chat-utils';

interface ChatHeaderProps {
  selectedChat: Chat;
  currentUserProfile: UserProfile;
  otherUserProfile: UserProfile | null;
  searchOpen: boolean;
  searchQuery: string;
  searchMatchCount: number;
  onToggleSearch: () => void;
  onSearchChange: (value: string) => void;
  onOpenInfo: () => void;
}

export function ChatHeader({
  selectedChat,
  currentUserProfile,
  otherUserProfile,
  searchOpen,
  searchQuery,
  searchMatchCount,
  onToggleSearch,
  onSearchChange,
  onOpenInfo,
}: ChatHeaderProps) {
  const { toast } = useToast();
  const router = useRouter();

  const otherParticipantUid = selectedChat.participants.find(
    (uid) => uid !== currentUserProfile.uid
  );
  const otherParticipantInfo = otherParticipantUid
    ? selectedChat.participantInfo?.[otherParticipantUid]
    : null;

  const isTyping = !!(
    otherParticipantUid && selectedChat.typingStatus?.[otherParticipantUid]
  );
  const isBlockedByCurrentUser = currentUserProfile.blockedUsers?.includes(
    otherParticipantUid || ''
  );

  const online = otherUserProfile ? isUserOnline(otherUserProfile.lastSeen) : false;
  const presenceLabel = otherUserProfile?.lastSeen
    ? formatLastSeen(otherUserProfile.lastSeen)
    : otherParticipantInfo
    ? `@${otherParticipantInfo.username}`
    : '';

  const handleBlockToggle = async () => {
    if (!otherParticipantUid || !otherParticipantInfo) return;
    const userDocRef = doc(db, 'users', currentUserProfile.uid);

    try {
      if (isBlockedByCurrentUser) {
        await updateDoc(userDocRef, {
          blockedUsers: arrayRemove(otherParticipantUid),
        });
        toast({
          title: `${otherParticipantInfo.name} unblocked`,
          description: `You can message @${otherParticipantInfo.username} again.`,
        });
      } else {
        await updateDoc(userDocRef, {
          blockedUsers: arrayUnion(otherParticipantUid),
        });
        toast({
          title: `${otherParticipantInfo.name} blocked`,
          description: 'They can no longer send messages to you.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error toggling block status:', error);
      toast({
        title: 'Error',
        description: 'Could not update block status.',
        variant: 'destructive',
      });
    }
  };

  const displayName = otherUserProfile?.name || otherParticipantInfo?.name || 'Conversation';
  const displayAvatar = otherUserProfile?.avatar || otherParticipantInfo?.avatar;
  const displayUsername = otherUserProfile?.username || otherParticipantInfo?.username || '';

  return (
    <header className="shrink-0 pt-safe border-b border-border/70 bg-card/85 backdrop-blur-xl z-10">
      <div className="h-16 px-2 sm:px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/chat')}
            className="md:hidden h-10 w-10 rounded-full shrink-0 text-muted-foreground hover:text-foreground active:scale-95"
            aria-label="Back to chats"
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>

          <button
            type="button"
            onClick={onOpenInfo}
            className="flex items-center gap-3 min-w-0 text-left rounded-xl py-1 px-1.5 -ml-1.5 hover:bg-secondary/70 transition-colors"
          >
            <UserAvatar
              name={displayName}
              avatar={displayAvatar}
              seed={otherParticipantUid}
              size="sm"
              online={online && !isBlockedByCurrentUser}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-semibold text-[15px] leading-tight truncate text-foreground">
                  {displayName}
                </h2>
                {isBlockedByCurrentUser && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-destructive/15 text-destructive text-[10px] font-medium shrink-0">
                    <ShieldAlert className="h-3 w-3" />
                    Blocked
                  </span>
                )}
              </div>
              <p className="text-xs leading-tight mt-0.5 truncate">
                {isTyping ? (
                  <span className="text-primary font-medium animate-pulse">typing…</span>
                ) : online && !isBlockedByCurrentUser ? (
                  <span className="text-emerald-500 font-medium">{presenceLabel}</span>
                ) : (
                  <span className="text-muted-foreground">{presenceLabel || `@${displayUsername}`}</span>
                )}
              </p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant={searchOpen ? 'secondary' : 'ghost'}
            size="icon"
            onClick={onToggleSearch}
            className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
            aria-label="Search in conversation"
            title="Search messages"
          >
            <Search className="h-[18px] w-[18px]" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenInfo}
            className="hidden sm:inline-flex h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
            aria-label="Contact info"
            title="Contact info"
          >
            <Info className="h-[18px] w-[18px]" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
                aria-label="Conversation options"
              >
                <MoreVertical className="h-[18px] w-[18px]" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onSelect={onOpenInfo}>
                <Info className="mr-2 h-4 w-4" />
                <span>View profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onToggleSearch}>
                <Search className="mr-2 h-4 w-4" />
                <span>Search messages</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={handleBlockToggle}
                className={
                  isBlockedByCurrentUser
                    ? 'text-emerald-500 focus:text-emerald-500'
                    : 'text-destructive focus:text-destructive'
                }
              >
                {isBlockedByCurrentUser ? (
                  <UserCheck className="mr-2 h-4 w-4" />
                ) : (
                  <UserX className="mr-2 h-4 w-4" />
                )}
                <span>{isBlockedByCurrentUser ? 'Unblock user' : 'Block user'}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* In-chat Search Bar */}
      {searchOpen && (
        <div className="px-4 pb-3 pt-0.5 flex items-center gap-2 animate-fadeIn">
          <div className="relative flex-1">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search messages in this chat…"
              className="h-10 md:h-9 pl-8 pr-20 text-base md:text-sm rounded-full bg-input border-border/70"
            />
            {searchQuery && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground tabular-nums">
                {searchMatchCount} {searchMatchCount === 1 ? 'match' : 'matches'}
              </span>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSearch}
            className="h-8 w-8 rounded-full shrink-0"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
    </header>
  );
}
