"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ChatHeader } from './ChatHeader';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { ContactInfoSheet } from './ContactInfoSheet';
import { UserAvatar } from './UserAvatar';
import { GhostlyLogo } from '@/components/layout/GhostlyLogo';
import { GhostlyLoader } from '@/components/layout/GhostlyLoader';
import { Button } from '@/components/ui/button';
import { ArrowDown, Search, Sparkles } from 'lucide-react';
import type { ChatMessage, Chat } from '@/types/chat';
import type { UserProfile } from '@/contexts/AuthContext';
import { useChatUI } from '@/contexts/ChatUIContext';
import { db } from '@/lib/firebase';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  increment,
  writeBatch,
  arrayUnion,
  arrayRemove,
  type FieldValue,
} from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { formatDateSeparator, isSameDay, toDate } from '@/lib/chat-utils';

interface ChatWindowProps {
  currentUser: UserProfile | null;
  selectedChat: Chat | null;
}

export function ChatWindow({ currentUser, selectedChat }: ChatWindowProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [otherUserProfile, setOtherUserProfile] = useState<UserProfile | null>(null);
  const [loadingOtherProfile, setLoadingOtherProfile] = useState(false);

  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [infoOpen, setInfoOpen] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomAnchorRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const { toast } = useToast();
  const { openQuickFinder } = useChatUI();

  const otherParticipantUid = selectedChat?.participants.find(
    (uid) => uid !== currentUser?.uid
  ) || null;
  const otherParticipantInfo =
    otherParticipantUid && selectedChat?.participantInfo
      ? selectedChat.participantInfo[otherParticipantUid]
      : null;

  const isBlockedByCurrentUser = !!(
    otherParticipantUid && currentUser?.blockedUsers?.includes(otherParticipantUid)
  );
  const isBlockedByOtherUser = !!(
    currentUser && otherUserProfile?.blockedUsers?.includes(currentUser.uid)
  );
  const isOtherTyping = !!(
    otherParticipantUid && selectedChat?.typingStatus?.[otherParticipantUid]
  );

  // Reset contextual state when chat changes
  useEffect(() => {
    setReplyTo(null);
    setEditingMessage(null);
    setSearchOpen(false);
    setSearchQuery('');
    setInfoOpen(false);
    isNearBottomRef.current = true;
  }, [selectedChat?.id]);

  // Listen for messages and other user's profile (for block + live presence)
  useEffect(() => {
    if (!selectedChat || !currentUser) {
      setMessages([]);
      setOtherUserProfile(null);
      setLoadingMessages(false);
      setLoadingOtherProfile(false);
      return;
    }

    setLoadingMessages(true);
    setLoadingOtherProfile(true);

    const messagesRef = collection(db, 'chats', selectedChat.id, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    const unsubMessages = onSnapshot(
      q,
      (snapshot) => {
        const fetched: ChatMessage[] = [];
        snapshot.forEach((docSnap) => {
          fetched.push({ id: docSnap.id, ...docSnap.data() } as ChatMessage);
        });
        setMessages(fetched);
        setLoadingMessages(false);
      },
      (error) => {
        console.error('Error fetching messages:', error);
        toast({
          title: 'Error',
          description: 'Could not load messages.',
          variant: 'destructive',
        });
        setLoadingMessages(false);
      }
    );

    let unsubOther: (() => void) | undefined;
    if (otherParticipantUid) {
      unsubOther = onSnapshot(
        doc(db, 'users', otherParticipantUid),
        (docSnap) => {
          if (docSnap.exists()) {
            setOtherUserProfile({ uid: docSnap.id, ...docSnap.data() } as UserProfile);
          } else {
            setOtherUserProfile(null);
          }
          setLoadingOtherProfile(false);
        },
        (error) => {
          console.error('Error fetching other user:', error);
          setOtherUserProfile(null);
          setLoadingOtherProfile(false);
        }
      );
    } else {
      setLoadingOtherProfile(false);
    }

    return () => {
      unsubMessages();
      unsubOther?.();
    };
  }, [selectedChat?.id, currentUser?.uid, otherParticipantUid, toast]);

  // Mark incoming messages as read when visible
  useEffect(() => {
    if (!selectedChat || !currentUser || messages.length === 0) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

    const batch = writeBatch(db);
    let hasUpdates = false;
    messages.forEach((msg) => {
      if (msg.senderId !== currentUser.uid && msg.status !== 'read') {
        batch.update(doc(db, 'chats', selectedChat.id, 'messages', msg.id), {
          status: 'read',
        });
        hasUpdates = true;
      }
    });

    if (hasUpdates) {
      batch.commit().catch(() => {});
    }
  }, [messages, selectedChat?.id, currentUser?.uid]);

  const scrollToBottom = useCallback((smooth = true) => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  // Scroll down when messages load or new message arrives near bottom
  useEffect(() => {
    if (!loadingMessages && isNearBottomRef.current) {
      scrollToBottom(messages.length > 1);
    }
  }, [messages.length, isOtherTyping, loadingMessages, scrollToBottom]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 140;
    isNearBottomRef.current = nearBottom;
    setShowScrollDown(!nearBottom);
  };

  const visibleMessages = useMemo(() => {
    if (!searchQuery.trim()) return messages;
    const needle = searchQuery.trim().toLowerCase();
    return messages.filter(
      (msg) => !msg.deleted && msg.text.toLowerCase().includes(needle)
    );
  }, [messages, searchQuery]);

  const handleSendMessage = async (messageText: string, replyTarget?: ChatMessage | null) => {
    if (!currentUser || !selectedChat || !messageText.trim()) return;

    if (isBlockedByCurrentUser) {
      toast({
        title: 'User is blocked',
        description: 'Unblock them to send a message.',
        variant: 'destructive',
      });
      return;
    }

    if (isBlockedByOtherUser) {
      toast({
        title: 'Unable to send',
        description: 'You cannot send messages to this user.',
        variant: 'destructive',
      });
      return;
    }

    const payload: Record<string, unknown> = {
      senderId: currentUser.uid,
      text: messageText,
      timestamp: serverTimestamp(),
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar || '',
      status: 'sent',
    };

    if (replyTarget) {
      payload.replyTo = {
        id: replyTarget.id,
        senderId: replyTarget.senderId,
        senderName:
          replyTarget.senderName ||
          otherUserProfile?.name ||
          otherParticipantInfo?.name ||
          'User',
        text: replyTarget.text.slice(0, 140),
      };
    }

    setReplyTo(null);
    isNearBottomRef.current = true;

    try {
      await addDoc(collection(db, 'chats', selectedChat.id, 'messages'), payload);

      const updateData: Record<string, FieldValue | string | number | boolean | null | undefined> = {
        lastMessageText: messageText,
        lastMessageTimestamp: serverTimestamp(),
        lastMessageSenderId: currentUser.uid,
        updatedAt: serverTimestamp(),
        [`participantInfo.${currentUser.uid}.name`]: currentUser.name,
        [`participantInfo.${currentUser.uid}.username`]: currentUser.username,
        [`participantInfo.${currentUser.uid}.avatar`]: currentUser.avatar || '',
        [`typingStatus.${currentUser.uid}`]: false,
      };

      if (otherParticipantUid) {
        updateData[`participantInfo.${otherParticipantUid}.unreadCount`] = increment(1);
        const targetName = otherUserProfile?.name || otherParticipantInfo?.name;
        const targetUsername = otherUserProfile?.username || otherParticipantInfo?.username;
        const targetAvatar = otherUserProfile?.avatar ?? otherParticipantInfo?.avatar ?? '';
        if (targetName) updateData[`participantInfo.${otherParticipantUid}.name`] = targetName;
        if (targetUsername) updateData[`participantInfo.${otherParticipantUid}.username`] = targetUsername;
        updateData[`participantInfo.${otherParticipantUid}.avatar`] = targetAvatar;
      }

      await updateDoc(doc(db, 'chats', selectedChat.id), updateData);
      scrollToBottom(true);
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: 'Message failed',
        description: 'Could not send your message. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleSaveEdit = async (msg: ChatMessage, newText: string) => {
    if (!selectedChat || !currentUser) return;
    setEditingMessage(null);
    try {
      await updateDoc(doc(db, 'chats', selectedChat.id, 'messages', msg.id), {
        text: newText,
        edited: true,
      });
      // Update sidebar preview if this was the last message
      const isLast = messages[messages.length - 1]?.id === msg.id;
      if (isLast) {
        await updateDoc(doc(db, 'chats', selectedChat.id), {
          lastMessageText: newText,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    } catch (error) {
      console.error('Error editing message:', error);
      toast({ title: 'Could not edit message', variant: 'destructive' });
    }
  };

  const handleDeleteMessage = async (msg: ChatMessage) => {
    if (!selectedChat || !currentUser) return;
    try {
      await updateDoc(doc(db, 'chats', selectedChat.id, 'messages', msg.id), {
        text: '',
        deleted: true,
      });
      const isLast = messages[messages.length - 1]?.id === msg.id;
      if (isLast) {
        await updateDoc(doc(db, 'chats', selectedChat.id), {
          lastMessageText: 'Message deleted',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    } catch (error) {
      console.error('Error deleting message:', error);
      toast({ title: 'Could not delete message', variant: 'destructive' });
    }
  };

  const handleCopyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: 'Copied to clipboard' });
    } catch {
      toast({ title: 'Could not copy text', variant: 'destructive' });
    }
  };

  const handleToggleReaction = async (msg: ChatMessage, emoji: string) => {
    if (!selectedChat || !currentUser) return;
    const current = msg.reactions?.[emoji] ?? [];
    const alreadyReacted = current.includes(currentUser.uid);
    const ref = doc(db, 'chats', selectedChat.id, 'messages', msg.id);

    try {
      await updateDoc(ref, {
        [`reactions.${emoji}`]: alreadyReacted
          ? arrayRemove(currentUser.uid)
          : arrayUnion(currentUser.uid),
      });
    } catch (error) {
      console.error('Error toggling reaction:', error);
    }
  };

  // Empty state (no chat selected on desktop)
  if (!selectedChat || !currentUser) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center chat-canvas-pattern">
        <div className="max-w-sm animate-fadeIn">
          <GhostlyLogo size="xl" className="mx-auto mb-5 shadow-glow animate-float-slow" />
          <h2 className="font-headline text-2xl font-bold tracking-tight mb-2">
            Your space is quiet
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-6">
            Select a conversation from the left or start a new chat by searching any @username.
          </p>
          <Button
            onClick={openQuickFinder}
            className="rounded-full bg-brand-gradient text-white hover:opacity-95 px-6 h-10 shadow-sm"
          >
            <Search className="mr-2 h-4 w-4" />
            Find someone
            <kbd className="ml-2.5 px-1.5 py-0.5 text-[10px] rounded bg-white/20 text-white font-code">
              ⌘K
            </kbd>
          </Button>
        </div>
      </div>
    );
  }

  const otherName = otherUserProfile?.name || otherParticipantInfo?.name || 'User';
  const otherAvatar = otherUserProfile?.avatar || otherParticipantInfo?.avatar;

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 overflow-hidden bg-background relative">
      <ChatHeader
        selectedChat={selectedChat}
        currentUserProfile={currentUser}
        otherUserProfile={otherUserProfile}
        searchOpen={searchOpen}
        searchQuery={searchQuery}
        searchMatchCount={visibleMessages.length}
        onToggleSearch={() => {
          setSearchOpen((prev) => {
            if (prev) setSearchQuery('');
            return !prev;
          });
        }}
        onSearchChange={setSearchQuery}
        onOpenInfo={() => setInfoOpen(true)}
      />

      {/* Message Stream */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto native-scroll chat-canvas-pattern px-2.5 sm:px-5 py-4"
      >
        <div className="max-w-3xl mx-auto flex flex-col min-h-full justify-end">
          {loadingMessages || loadingOtherProfile ? (
            <GhostlyLoader size="md" label="Loading messages…" />
          ) : visibleMessages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center py-16 animate-fadeIn">
              {searchQuery ? (
                <>
                  <Search className="h-8 w-8 text-muted-foreground/60 mb-3" />
                  <p className="text-sm font-medium text-foreground">No matching messages</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Try a different keyword.
                  </p>
                </>
              ) : (
                <>
                  <UserAvatar
                    name={otherName}
                    avatar={otherAvatar}
                    seed={otherParticipantUid || undefined}
                    size="lg"
                    className="mb-3"
                  />
                  <h3 className="font-headline text-lg font-semibold text-foreground">
                    Say hi to {otherName}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 mb-4">
                    @{otherUserProfile?.username || otherParticipantInfo?.username}
                    {otherUserProfile?.statusMessage
                      ? ` · ${otherUserProfile.statusMessage}`
                      : ''}
                  </p>
                  {!isBlockedByCurrentUser && !isBlockedByOtherUser && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSendMessage('Hey! 👋')}
                      className="rounded-full bg-card/90 border-border/80 hover:bg-secondary"
                    >
                      <Sparkles className="mr-1.5 h-3.5 w-3.5 text-primary" />
                      Send &ldquo;Hey! 👋&rdquo;
                    </Button>
                  )}
                </>
              )}
            </div>
          ) : (
            visibleMessages.map((msg, idx) => {
              const prev = visibleMessages[idx - 1];
              const next = visibleMessages[idx + 1];

              const msgDate = toDate(msg.timestamp);
              const prevDate = prev ? toDate(prev.timestamp) : null;
              const nextDate = next ? toDate(next.timestamp) : null;

              const showDateDivider =
                !prev || (msgDate && prevDate && !isSameDay(msgDate, prevDate));

              const sameSenderAsPrev =
                prev &&
                prev.senderId === msg.senderId &&
                !showDateDivider &&
                msgDate &&
                prevDate &&
                msgDate.getTime() - prevDate.getTime() < 5 * 60 * 1000;

              const sameSenderAsNext =
                next &&
                next.senderId === msg.senderId &&
                nextDate &&
                msgDate &&
                isSameDay(msgDate, nextDate) &&
                nextDate.getTime() - msgDate.getTime() < 5 * 60 * 1000;

              return (
                <React.Fragment key={msg.id}>
                  {showDateDivider && (
                    <div className="flex justify-center my-4">
                      <span className="text-[11px] font-medium text-muted-foreground px-3 py-1 rounded-full bg-card/90 backdrop-blur-sm border border-border/60 shadow-sm">
                        {formatDateSeparator(msg.timestamp)}
                      </span>
                    </div>
                  )}

                  <MessageBubble
                    message={msg}
                    currentUserId={currentUser.uid}
                    isCurrentUserSender={msg.senderId === currentUser.uid}
                    isFirstInGroup={!sameSenderAsPrev}
                    isLastInGroup={!sameSenderAsNext}
                    otherUserAvatar={otherAvatar}
                    otherUserName={otherName}
                    otherUserId={otherParticipantUid || undefined}
                    searchQuery={searchQuery}
                    onReply={(m) => {
                      setEditingMessage(null);
                      setReplyTo(m);
                    }}
                    onEdit={(m) => {
                      setReplyTo(null);
                      setEditingMessage(m);
                    }}
                    onDelete={handleDeleteMessage}
                    onCopy={handleCopyMessage}
                    onToggleReaction={handleToggleReaction}
                  />
                </React.Fragment>
              );
            })
          )}

          {/* Animated typing bubble */}
          {isOtherTyping && !searchQuery && (
            <div className="flex items-end gap-2 mt-1 mb-2 animate-message-in">
              <UserAvatar
                name={otherName}
                avatar={otherAvatar}
                seed={otherParticipantUid || undefined}
                size="xs"
              />
              <div className="rounded-2xl rounded-bl-sm bg-bubble-in border border-border/60 px-3.5 py-3 shadow-sm inline-flex items-center gap-1">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-typing-dot"
                  style={{ animationDelay: '0ms' }}
                />
                <span
                  className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-typing-dot"
                  style={{ animationDelay: '160ms' }}
                />
                <span
                  className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-typing-dot"
                  style={{ animationDelay: '320ms' }}
                />
              </div>
            </div>
          )}

          <div ref={bottomAnchorRef} className="h-px" />
        </div>
      </div>

      {/* Floating Scroll to Bottom Button */}
      {showScrollDown && (
        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={() => scrollToBottom(true)}
          className="absolute bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-24 right-4 sm:right-5 h-10 w-10 md:h-9 md:w-9 rounded-full shadow-lg border border-border/80 bg-card/95 backdrop-blur-md hover:bg-secondary z-20 animate-fadeIn active:scale-90"
          aria-label="Scroll to latest message"
        >
          <ArrowDown className="h-4 w-4" />
        </Button>
      )}

      <ChatInput
        selectedChat={selectedChat}
        currentUser={currentUser}
        otherUserName={otherName}
        isBlocked={isBlockedByCurrentUser}
        isBlockedByOtherUser={isBlockedByOtherUser}
        replyTo={replyTo}
        editingMessage={editingMessage}
        onCancelContext={() => {
          setReplyTo(null);
          setEditingMessage(null);
        }}
        onSendMessage={handleSendMessage}
        onSaveEdit={handleSaveEdit}
      />

      <ContactInfoSheet
        open={infoOpen}
        onOpenChange={setInfoOpen}
        currentUser={currentUser}
        otherUid={otherParticipantUid}
        otherProfile={otherUserProfile}
        otherInfo={otherParticipantInfo}
        messageCount={messages.filter((m) => !m.deleted).length}
      />
    </div>
  );
}
