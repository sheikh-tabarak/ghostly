"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Search,
  Settings,
  LogOut,
  SquarePen,
  PanelLeftClose,
  PanelLeftOpen,
  Loader2,
  Volume2,
  VolumeX,
  MessageSquarePlus,
  MoreHorizontal,
  MessageCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useAuth, type UserProfile } from '@/contexts/AuthContext';
import { ChatUIProvider } from '@/contexts/ChatUIContext';
import { ThemeToggle } from './ThemeToggle';
import { GhostlyLogo } from './GhostlyLogo';
import { UserAvatar } from '@/components/chat/UserAvatar';
import { QuickFinder } from '@/components/chat/QuickFinder';
import { db } from '@/lib/firebase';
import {
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import type { Chat, ParticipantInfo } from '@/types/chat';
import {
  formatRelativeTime,
  isUserOnline,
  playNotificationChime,
} from '@/lib/chat-utils';

interface AppShellProps {
  children: React.ReactNode;
  activeChatId?: string | null;
}

type ChatViewFilter = 'all' | 'unread' | 'blocked';

export function AppShell({ children, activeChatId }: AppShellProps) {
  const { currentUser, userProfile, logout, soundEnabled, toggleSound } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [chatConversations, setChatConversations] = useState<Chat[]>([]);
  const [sidebarLoading, setSidebarLoading] = useState(true);
  const [filter, setFilter] = useState<ChatViewFilter>('all');
  const [quickFinderOpen, setQuickFinderOpen] = useState(false);
  const [onlineMap, setOnlineMap] = useState<Record<string, boolean>>({});
  const prevUnreadTotalRef = useRef<number | null>(null);

  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  const isDetailRouteOnMobile = Boolean(activeChatId) || pathname?.startsWith('/chat/settings');

  // Global Cmd/Ctrl + K shortcut for Quick Finder
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickFinderOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Single Firestore listener for conversations
  useEffect(() => {
    if (!currentUser || !userProfile) {
      setChatConversations([]);
      setSidebarLoading(false);
      return;
    }

    setSidebarLoading(true);
    const chatsRef = collection(db, 'chats');
    const q = query(
      chatsRef,
      where('participants', 'array-contains', currentUser.uid),
      orderBy('lastMessageTimestamp', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const convos: Chat[] = [];
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const otherUid = data.participants?.find((uid: string) => uid !== currentUser.uid);
          if (data.participantInfo && otherUid && data.participantInfo[otherUid]) {
            convos.push({ id: docSnap.id, ...data } as Chat);
          }
        });
        setChatConversations(convos);
        setSidebarLoading(false);
      },
      (error) => {
        console.error('Error fetching chat conversations:', error);
        toast({
          title: 'Connection issue',
          description: 'Could not load your conversations.',
          variant: 'destructive',
        });
        setSidebarLoading(false);
      }
    );

    return () => unsubscribe();
  }, [currentUser, userProfile?.uid, toast]);

  // Subtle audio chime when unread count increases
  useEffect(() => {
    if (!currentUser) return;
    const total = chatConversations.reduce((sum, chat) => {
      if (chat.id === activeChatId) return sum;
      const otherUid = chat.participants.find((uid) => uid !== currentUser.uid);
      if (otherUid && userProfile?.blockedUsers?.includes(otherUid)) return sum;
      return sum + (chat.participantInfo?.[currentUser.uid]?.unreadCount ?? 0);
    }, 0);

    if (prevUnreadTotalRef.current !== null && total > prevUnreadTotalRef.current && soundEnabled) {
      playNotificationChime();
    }
    prevUnreadTotalRef.current = total;
  }, [chatConversations, activeChatId, currentUser, userProfile?.blockedUsers, soundEnabled]);

  // Reset unread count for active chat
  useEffect(() => {
    if (!activeChatId || !currentUser || !userProfile) return;
    const activeConvo = chatConversations.find((c) => c.id === activeChatId);
    const unread = activeConvo?.participantInfo?.[currentUser.uid]?.unreadCount ?? 0;
    if (unread > 0) {
      updateDoc(doc(db, 'chats', activeChatId), {
        [`participantInfo.${currentUser.uid}.unreadCount`]: 0,
      }).catch(() => {});
    }
  }, [activeChatId, currentUser, userProfile, chatConversations]);

  // Track online status of recent conversation partners (lightweight)
  const partnerUidsKey = useMemo(() => {
    if (!currentUser) return '';
    return chatConversations
      .slice(0, 20)
      .map((c) => c.participants.find((uid) => uid !== currentUser.uid))
      .filter(Boolean)
      .sort()
      .join(',');
  }, [chatConversations, currentUser]);

  useEffect(() => {
    if (!partnerUidsKey) {
      setOnlineMap({});
      return;
    }
    const uids = partnerUidsKey.split(',').filter(Boolean);
    const unsubs = uids.map((uid) =>
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) {
            const lastSeen = snap.data().lastSeen;
            setOnlineMap((prev) => ({
              ...prev,
              [uid]: isUserOnline(lastSeen),
            }));
          }
        },
        () => {}
      )
    );
    return () => unsubs.forEach((u) => u());
  }, [partnerUidsKey]);

  const getOtherParticipant = useCallback(
    (chat: Chat): { uid: string; info: ParticipantInfo } | null => {
      if (!currentUser || !chat.participants || !chat.participantInfo) return null;
      const otherUid = chat.participants.find((uid) => uid !== currentUser.uid);
      if (!otherUid || !chat.participantInfo[otherUid]) return null;
      return { uid: otherUid, info: chat.participantInfo[otherUid] };
    },
    [currentUser]
  );

  const unreadCountTotal = useMemo(() => {
    if (!currentUser || !userProfile) return 0;
    return chatConversations.reduce((acc, chat) => {
      const other = getOtherParticipant(chat);
      if (!other || userProfile.blockedUsers?.includes(other.uid)) return acc;
      const count = chat.participantInfo?.[currentUser.uid]?.unreadCount ?? 0;
      return acc + (count > 0 ? 1 : 0);
    }, 0);
  }, [chatConversations, currentUser, userProfile, getOtherParticipant]);

  const displayedConversations = useMemo(() => {
    if (!currentUser || !userProfile) return [];
    return chatConversations.filter((chat) => {
      const other = getOtherParticipant(chat);
      if (!other) return false;
      const isBlocked = !!userProfile.blockedUsers?.includes(other.uid);
      const unread = chat.participantInfo?.[currentUser.uid]?.unreadCount ?? 0;

      if (filter === 'blocked') return isBlocked;
      if (filter === 'unread') return !isBlocked && unread > 0;
      return !isBlocked;
    });
  }, [chatConversations, currentUser, userProfile, filter, getOtherParticipant]);

  const handleSelectChat = useCallback(
    (chat: Chat) => {
      router.push(`/chat/${chat.id}`);
    },
    [router]
  );

  const handleStartChat = useCallback(
    async (targetUser: UserProfile) => {
      if (!currentUser || !userProfile) return;
      if (currentUser.uid === targetUser.uid) return;

      if (userProfile.blockedUsers?.includes(targetUser.uid)) {
        toast({
          title: 'User is blocked',
          description: `Unblock @${targetUser.username} first to start messaging.`,
          variant: 'destructive',
        });
        return;
      }

      const chatId = [currentUser.uid, targetUser.uid].sort().join('_');
      const chatDocRef = doc(db, 'chats', chatId);

      try {
        const chatSnap = await getDoc(chatDocRef);
        if (!chatSnap.exists()) {
          const now = serverTimestamp();
          await setDoc(chatDocRef, {
            participants: [currentUser.uid, targetUser.uid].sort(),
            participantInfo: {
              [currentUser.uid]: {
                name: userProfile.name,
                username: userProfile.username,
                avatar: userProfile.avatar || '',
                unreadCount: 0,
              },
              [targetUser.uid]: {
                name: targetUser.name,
                username: targetUser.username,
                avatar: targetUser.avatar || '',
                unreadCount: 0,
              },
            },
            typingStatus: {
              [currentUser.uid]: false,
              [targetUser.uid]: false,
            },
            lastMessageText: '',
            lastMessageTimestamp: now,
            lastMessageSenderId: '',
            createdAt: now,
            updatedAt: now,
          });
        }
        router.push(`/chat/${chatId}`);
      } catch (error) {
        console.error('Error starting chat:', error);
        toast({
          title: 'Could not start chat',
          description: 'Please try again.',
          variant: 'destructive',
        });
      }
    },
    [currentUser, userProfile, router, toast]
  );

  const handleLogout = async () => {
    await logout();
    toast({ title: 'Signed out', description: 'See you next time.' });
  };

  return (
    <TooltipProvider delayDuration={250}>
      <ChatUIProvider openQuickFinder={() => setQuickFinderOpen(true)}>
        <div className="flex h-dvh w-full bg-background text-foreground overflow-hidden">
          {/* Sidebar / Mobile Inbox */}
          <aside
            className={cn(
              'flex flex-col bg-sidebar border-r border-sidebar-border shrink-0 transition-[width] duration-200 ease-out',
              // Mobile: full width inbox when on /chat, hidden on /chat/[id] or /chat/settings
              isDetailRouteOnMobile ? 'hidden md:flex' : 'flex w-full',
              // Desktop width
              isCollapsed ? 'md:w-[74px]' : 'md:w-[320px] lg:w-[340px]'
            )}
          >
            {/* Brand & New Chat */}
            <div
              className={cn(
                'pt-safe shrink-0 border-b border-sidebar-border',
                'bg-sidebar/90 backdrop-blur-xl'
              )}
            >
              <div
                className={cn(
                  'h-16 px-4 flex items-center',
                  isCollapsed ? 'justify-center' : 'justify-between'
                )}
              >
                {!isCollapsed && (
                  <Link href="/chat" className="flex items-center gap-2.5 group">
                    <GhostlyLogo size="sm" className="group-hover:scale-105 transition-transform" />
                    <span className="font-headline font-bold text-xl md:text-lg tracking-tight">Ghostly</span>
                  </Link>
                )}

                <div className={cn('flex items-center gap-1', isCollapsed && 'flex-col gap-1')}>
                  {/* Mobile quick theme & sound toggles */}
                  {!isCollapsed && (
                    <div className="flex md:hidden items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={toggleSound}
                        className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
                        aria-label={soundEnabled ? 'Mute sounds' : 'Enable sounds'}
                      >
                        {soundEnabled ? (
                          <Volume2 className="h-[18px] w-[18px]" />
                        ) : (
                          <VolumeX className="h-[18px] w-[18px]" />
                        )}
                      </Button>
                      <ThemeToggle className="h-9 w-9 rounded-full" />
                    </div>
                  )}

                  {!isCollapsed && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setQuickFinderOpen(true)}
                          className="h-9 w-9 md:h-8 md:w-8 rounded-full md:rounded-lg text-muted-foreground hover:text-foreground hover:bg-sidebar-accent"
                          aria-label="New chat"
                        >
                          <SquarePen className="h-[18px] w-[18px]" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">New chat (⌘K)</TooltipContent>
                    </Tooltip>
                  )}

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsCollapsed((prev) => !prev)}
                        className="hidden md:inline-flex h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-sidebar-accent"
                        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                      >
                        {isCollapsed ? (
                          <PanelLeftOpen className="h-[18px] w-[18px]" />
                        ) : (
                          <PanelLeftClose className="h-[18px] w-[18px]" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      {isCollapsed ? 'Expand' : 'Collapse'}
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </div>

            {/* Search bar trigger + Filters */}
            {!isCollapsed ? (
              <div className="px-3 pt-3 pb-2 space-y-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuickFinderOpen(true)}
                  className="w-full h-10 px-3 rounded-xl bg-background/70 hover:bg-background border border-border/70 flex items-center gap-2.5 text-sm text-muted-foreground transition-colors group"
                >
                  <Search className="h-4 w-4 shrink-0 group-hover:text-foreground transition-colors" />
                  <span className="flex-1 text-left truncate">Search or start chat…</span>
                  <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-muted border border-border/70 rounded text-muted-foreground">
                    ⌘K
                  </kbd>
                </button>

                <div className="flex items-center gap-1 p-1 rounded-xl bg-background/60 border border-border/60">
                  {([
                    { id: 'all', label: 'All' },
                    { id: 'unread', label: 'Unread', badge: unreadCountTotal },
                    { id: 'blocked', label: 'Blocked' },
                  ] as const).map((tab) => {
                    const active = filter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFilter(tab.id)}
                        className={cn(
                          'flex-1 h-7 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5',
                          active
                            ? 'bg-card text-foreground shadow-sm border border-border/70'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {tab.label}
                        {'badge' in tab && tab.badge > 0 && (
                          <span className="min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold inline-flex items-center justify-center">
                            {tab.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-3 flex justify-center shrink-0">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setQuickFinderOpen(true)}
                      className="h-10 w-10 rounded-xl bg-background/70 border border-border/70 text-muted-foreground hover:text-foreground"
                    >
                      <SquarePen className="h-[18px] w-[18px]" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="right">New chat (⌘K)</TooltipContent>
                </Tooltip>
              </div>
            )}

            {/* Conversation List */}
            <ScrollArea className="flex-1 px-2 native-scroll">
              <div className="py-1 space-y-0.5">
                {sidebarLoading && chatConversations.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    {!isCollapsed && <span className="text-xs">Loading chats…</span>}
                  </div>
                ) : displayedConversations.length === 0 ? (
                  !isCollapsed && (
                    <div className="px-4 py-12 text-center">
                      <div className="h-11 w-11 rounded-2xl bg-secondary/80 border border-border/70 flex items-center justify-center mx-auto mb-3">
                        <MessageSquarePlus className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <p className="text-sm font-medium text-foreground mb-1">
                        {filter === 'blocked'
                          ? 'No blocked chats'
                          : filter === 'unread'
                          ? 'You’re all caught up'
                          : 'No conversations yet'}
                      </p>
                      <p className="text-xs text-muted-foreground mb-4">
                        {filter === 'blocked'
                          ? 'People you block will appear here.'
                          : filter === 'unread'
                          ? 'No unread messages right now.'
                          : 'Search by @username to start chatting.'}
                      </p>
                      {filter === 'all' && (
                        <Button
                          size="sm"
                          onClick={() => setQuickFinderOpen(true)}
                          className="rounded-full bg-brand-gradient text-white hover:opacity-95 px-4"
                        >
                          Find someone
                        </Button>
                      )}
                    </div>
                  )
                ) : (
                  displayedConversations.map((chat) => {
                    const other = getOtherParticipant(chat);
                    if (!other) return null;
                    const isSelected = activeChatId === chat.id;
                    const unread =
                      currentUser && !isSelected
                        ? chat.participantInfo?.[currentUser.uid]?.unreadCount ?? 0
                        : 0;
                    const isTyping = !!chat.typingStatus?.[other.uid];
                    const isOnline = !!onlineMap[other.uid];

                    const row = (
                      <button
                        key={chat.id}
                        type="button"
                        onClick={() => handleSelectChat(chat)}
                        className={cn(
                          'w-full flex items-center gap-3 rounded-xl transition-all text-left group relative active:scale-[0.985]',
                          isCollapsed ? 'justify-center p-2' : 'px-3 py-3 md:px-2.5 md:py-2.5 min-h-[68px] md:min-h-0',
                          isSelected
                            ? 'bg-primary/12 dark:bg-primary/15 text-foreground'
                            : 'hover:bg-sidebar-accent/80 active:bg-sidebar-accent text-sidebar-foreground'
                        )}
                      >
                        {isSelected && !isCollapsed && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-7 rounded-r-full bg-primary" />
                        )}

                        <div className="relative">
                          <UserAvatar
                            name={other.info.name}
                            avatar={other.info.avatar}
                            seed={other.uid}
                            size="md"
                            online={isOnline}
                          />
                          {isCollapsed && unread > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-primary border-2 border-sidebar" />
                          )}
                        </div>

                        {!isCollapsed && (
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <span
                                className={cn(
                                  'text-sm truncate',
                                  unread > 0
                                    ? 'font-semibold text-foreground'
                                    : isSelected
                                    ? 'font-semibold text-foreground'
                                    : 'font-medium text-foreground/90'
                                )}
                              >
                                {other.info.name}
                              </span>
                              <span
                                className={cn(
                                  'text-[11px] shrink-0 tabular-nums',
                                  unread > 0 ? 'text-primary font-semibold' : 'text-muted-foreground'
                                )}
                              >
                                {formatRelativeTime(chat.lastMessageTimestamp)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              {isTyping ? (
                                <span className="text-xs font-medium text-primary truncate">
                                  typing…
                                </span>
                              ) : (
                                <p
                                  className={cn(
                                    'text-xs truncate',
                                    unread > 0
                                      ? 'text-foreground/90 font-medium'
                                      : 'text-muted-foreground'
                                  )}
                                >
                                  {chat.lastMessageSenderId === currentUser?.uid &&
                                  chat.lastMessageText
                                    ? `You: ${chat.lastMessageText}`
                                    : chat.lastMessageText || `@${other.info.username}`}
                                </p>
                              )}

                              {unread > 0 && (
                                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center shrink-0">
                                  {unread > 99 ? '99+' : unread}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </button>
                    );

                    if (isCollapsed) {
                      return (
                        <Tooltip key={chat.id}>
                          <TooltipTrigger asChild>{row}</TooltipTrigger>
                          <TooltipContent side="right">
                            <p className="font-medium">{other.info.name}</p>
                            <p className="text-xs text-muted-foreground">@{other.info.username}</p>
                          </TooltipContent>
                        </Tooltip>
                      );
                    }

                    return row;
                  })
                )}
              </div>
            </ScrollArea>

            {/* Mobile Native Bottom Tab Bar */}
            <nav
              aria-label="Primary navigation"
              className="md:hidden shrink-0 border-t border-sidebar-border bg-sidebar/90 backdrop-blur-xl pb-safe"
            >
              <div className="grid grid-cols-3 items-center h-16 px-2">
                <button
                  type="button"
                  onClick={() => {
                    setFilter('all');
                    router.push('/chat');
                  }}
                  className={cn(
                    'flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors active:scale-95 relative',
                    !pathname?.startsWith('/chat/settings')
                      ? 'text-primary'
                      : 'text-muted-foreground'
                  )}
                >
                  <div className="relative">
                    <MessageCircle className="h-[22px] w-[22px]" />
                    {unreadCountTotal > 0 && (
                      <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                        {unreadCountTotal > 9 ? '9+' : unreadCountTotal}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium">Chats</span>
                </button>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setQuickFinderOpen(true)}
                    aria-label="Start new chat"
                    className="h-12 w-12 rounded-2xl bg-brand-gradient text-white shadow-glow flex items-center justify-center active:scale-90 transition-transform"
                  >
                    <SquarePen className="h-5 w-5" />
                  </button>
                </div>

                <Link
                  href="/chat/settings"
                  className={cn(
                    'flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors active:scale-95',
                    pathname?.startsWith('/chat/settings')
                      ? 'text-primary'
                      : 'text-muted-foreground'
                  )}
                >
                  {userProfile ? (
                    <UserAvatar
                      name={userProfile.name}
                      avatar={userProfile.avatar}
                      seed={userProfile.uid}
                      size="xs"
                    />
                  ) : (
                    <Settings className="h-[22px] w-[22px]" />
                  )}
                  <span className="text-[11px] font-medium">Profile</span>
                </Link>
              </div>
            </nav>

            {/* Bottom Profile Dock (Desktop) */}
            {userProfile && (
              <div className="hidden md:block p-2.5 border-t border-sidebar-border shrink-0">
                {isCollapsed ? (
                  <div className="flex flex-col items-center gap-1.5">
                    <ThemeToggle className="h-9 w-9 rounded-lg" />
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          className="rounded-full focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          <UserAvatar
                            name={userProfile.name}
                            avatar={userProfile.avatar}
                            seed={userProfile.uid}
                            size="sm"
                            online
                          />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent side="right" align="end" className="w-56">
                        <DropdownMenuLabel className="font-normal">
                          <p className="font-semibold text-sm">{userProfile.name}</p>
                          <p className="text-xs text-muted-foreground">@{userProfile.username}</p>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={toggleSound}>
                          {soundEnabled ? (
                            <Volume2 className="mr-2 h-4 w-4" />
                          ) : (
                            <VolumeX className="mr-2 h-4 w-4" />
                          )}
                          <span>Sound: {soundEnabled ? 'On' : 'Muted'}</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => router.push('/chat/settings')}>
                          <Settings className="mr-2 h-4 w-4" />
                          <span>Settings</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onSelect={handleLogout}
                          className="text-destructive focus:text-destructive"
                        >
                          <LogOut className="mr-2 h-4 w-4" />
                          <span>Log out</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 p-1.5 rounded-xl bg-background/50 border border-border/60">
                    <button
                      type="button"
                      onClick={() => router.push('/chat/settings')}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-left rounded-lg p-1 hover:bg-sidebar-accent transition-colors"
                    >
                      <UserAvatar
                        name={userProfile.name}
                        avatar={userProfile.avatar}
                        seed={userProfile.uid}
                        size="sm"
                        online
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate text-foreground">
                          {userProfile.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          @{userProfile.username}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={toggleSound}
                            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                            aria-label={soundEnabled ? 'Mute sounds' : 'Enable sounds'}
                          >
                            {soundEnabled ? (
                              <Volume2 className="h-4 w-4" />
                            ) : (
                              <VolumeX className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top">
                          {soundEnabled ? 'Sound on' : 'Sound muted'}
                        </TooltipContent>
                      </Tooltip>

                      <ThemeToggle className="h-8 w-8 rounded-lg" />

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                            aria-label="Account menu"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" side="top" className="w-48">
                          <DropdownMenuItem onSelect={() => router.push('/chat/settings')}>
                            <Settings className="mr-2 h-4 w-4" />
                            <span>Settings</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onSelect={handleLogout}
                            className="text-destructive focus:text-destructive"
                          >
                            <LogOut className="mr-2 h-4 w-4" />
                            <span>Log out</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>

          {/* Main Workspace */}
          <main
            className={cn(
              'flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-background',
              !isDetailRouteOnMobile && 'hidden md:flex'
            )}
          >
            {children}
          </main>
        </div>

        <QuickFinder
          open={quickFinderOpen}
          onOpenChange={setQuickFinderOpen}
          currentUser={userProfile}
          chats={chatConversations}
          onSelectChat={handleSelectChat}
          onStartChat={handleStartChat}
        />
      </ChatUIProvider>
    </TooltipProvider>
  );
}
