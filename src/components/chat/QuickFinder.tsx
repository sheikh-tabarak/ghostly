"use client";

import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Search, Loader2, MessageSquarePlus, ArrowRight, Users, Clock } from 'lucide-react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserProfile } from '@/contexts/AuthContext';
import type { Chat } from '@/types/chat';
import { UserAvatar } from './UserAvatar';
import { formatRelativeTime } from '@/lib/chat-utils';
import { cn } from '@/lib/utils';

interface QuickFinderProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUser: UserProfile | null;
  chats: Chat[];
  onSelectChat: (chat: Chat) => void;
  onStartChat: (user: UserProfile) => Promise<void>;
}

export function QuickFinder({
  open,
  onOpenChange,
  currentUser,
  chats,
  onSelectChat,
  onStartChat,
}: QuickFinderProps) {
  const [term, setTerm] = useState('');
  const [directoryUsers, setDirectoryUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [startingUid, setStartingUid] = useState<string | null>(null);

  // Reset search when closed
  useEffect(() => {
    if (!open) {
      setTerm('');
      setStartingUid(null);
    }
  }, [open]);

  // Fetch user directory once per open so search works case-insensitively
  // even for legacy Firestore user docs without usernameLower
  useEffect(() => {
    if (!open || !currentUser) return;
    let cancelled = false;

    const loadDirectory = async () => {
      setLoadingUsers(true);
      try {
        const usersSnap = await getDocs(query(collection(db, 'users'), limit(100)));
        if (cancelled) return;
        const users: UserProfile[] = [];
        usersSnap.forEach((docSnap) => {
          if (docSnap.id === currentUser.uid) return;
          if (currentUser.blockedUsers?.includes(docSnap.id)) return;
          users.push({ uid: docSnap.id, ...docSnap.data() } as UserProfile);
        });
        setDirectoryUsers(users);
      } catch (err) {
        console.error('Error loading user directory:', err);
      } finally {
        if (!cancelled) setLoadingUsers(false);
      }
    };

    loadDirectory();
    return () => {
      cancelled = true;
    };
  }, [open, currentUser]);

  const normalizedTerm = term.trim().toLowerCase().replace(/^@/, '');

  const matchingChats = useMemo(() => {
    if (!currentUser) return [];
    return chats
      .filter((chat) => {
        const otherUid = chat.participants.find((uid) => uid !== currentUser.uid);
        if (!otherUid) return false;
        if (currentUser.blockedUsers?.includes(otherUid)) return false;
        if (!normalizedTerm) return true;
        const info = chat.participantInfo?.[otherUid];
        if (!info) return false;
        return (
          info.name?.toLowerCase().includes(normalizedTerm) ||
          info.username?.toLowerCase().includes(normalizedTerm) ||
          chat.lastMessageText?.toLowerCase().includes(normalizedTerm)
        );
      })
      .slice(0, normalizedTerm ? 8 : 5);
  }, [chats, currentUser, normalizedTerm]);

  const matchingUsers = useMemo(() => {
    if (!currentUser) return [];
    const existingUids = new Set(
      chats
        .map((c) => c.participants.find((uid) => uid !== currentUser.uid))
        .filter(Boolean) as string[]
    );

    const filtered = directoryUsers.filter((user) => {
      if (!normalizedTerm) return !existingUids.has(user.uid);
      return (
        user.username?.toLowerCase().includes(normalizedTerm) ||
        user.name?.toLowerCase().includes(normalizedTerm)
      );
    });

    return filtered.slice(0, 12);
  }, [directoryUsers, chats, currentUser, normalizedTerm]);

  const handlePickUser = async (user: UserProfile) => {
    setStartingUid(user.uid);
    try {
      await onStartChat(user);
      onOpenChange(false);
    } finally {
      setStartingUid(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] w-[calc(100%-1.5rem)] top-[10%] translate-y-0 sm:top-[50%] sm:translate-y-[-50%] p-0 gap-0 rounded-2xl overflow-hidden bg-popover/95 backdrop-blur-2xl border-border/80 shadow-2xl">
        <DialogHeader className="sr-only">
          <DialogTitle>New Chat or Quick Jump</DialogTitle>
          <DialogDescription>Search existing conversations or start a new chat by username.</DialogDescription>
        </DialogHeader>

        <div className="flex items-center px-4 border-b border-border/70">
          <Search className="h-4 w-4 text-muted-foreground shrink-0 mr-3" />
          <Input
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search people by @username or jump to a chat…"
            className="h-14 border-0 bg-transparent px-0 text-[16px] md:text-[15px] shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/70"
          />
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground bg-muted rounded border border-border/70">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55dvh] sm:max-h-[400px] overflow-y-auto native-scroll p-2 space-y-3">
          {matchingChats.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <Clock className="h-3 w-3" />
                Recent Chats
              </div>
              <div className="space-y-0.5">
                {matchingChats.map((chat) => {
                  const otherUid = chat.participants.find((uid) => uid !== currentUser?.uid);
                  const info = otherUid ? chat.participantInfo?.[otherUid] : null;
                  if (!info) return null;
                  return (
                    <button
                      key={chat.id}
                      type="button"
                      onClick={() => {
                        onSelectChat(chat);
                        onOpenChange(false);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-secondary/80 transition-colors group"
                    >
                      <UserAvatar name={info.name} avatar={info.avatar} seed={otherUid} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-sm truncate text-foreground">{info.name}</span>
                          <span className="text-[11px] text-muted-foreground shrink-0">
                            {formatRelativeTime(chat.lastMessageTimestamp)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {chat.lastMessageText || `@${info.username}`}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <Users className="h-3 w-3" />
              {normalizedTerm ? 'People' : 'Discover People'}
            </div>

            {loadingUsers ? (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2 text-primary" />
                Searching directory…
              </div>
            ) : matchingUsers.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                {normalizedTerm ? `No people match "${term}".` : 'No new people found yet.'}
              </div>
            ) : (
              <div className="space-y-0.5">
                {matchingUsers.map((user) => {
                  const isBusy = startingUid === user.uid;
                  return (
                    <button
                      key={user.uid}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handlePickUser(user)}
                      className={cn(
                        'w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-secondary/80 transition-colors group',
                        isBusy && 'opacity-70'
                      )}
                    >
                      <UserAvatar name={user.name} avatar={user.avatar} seed={user.uid} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate text-foreground">{user.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          @{user.username}
                          {user.statusMessage ? ` · ${user.statusMessage}` : ''}
                        </p>
                      </div>
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          Chat
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
