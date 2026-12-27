"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { SendHorizontal, ShieldAlert, Smile, X, Reply, Pencil, Check } from 'lucide-react';
import { db } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import type { Chat, ChatMessage } from '@/types/chat';
import type { UserProfile } from '@/contexts/AuthContext';
import { EMOJI_CATEGORIES } from '@/lib/chat-utils';
import { cn } from '@/lib/utils';

interface ChatInputProps {
  selectedChat: Chat;
  currentUser: UserProfile;
  otherUserName?: string;
  isBlocked?: boolean;
  isBlockedByOtherUser?: boolean;
  replyTo: ChatMessage | null;
  editingMessage: ChatMessage | null;
  onCancelContext: () => void;
  onSendMessage: (messageText: string, replyTo?: ChatMessage | null) => void;
  onSaveEdit: (message: ChatMessage, newText: string) => void;
}

export function ChatInput({
  selectedChat,
  currentUser,
  otherUserName,
  isBlocked,
  isBlockedByOtherUser,
  replyTo,
  editingMessage,
  onCancelContext,
  onSendMessage,
  onSaveEdit,
}: ChatInputProps) {
  const [message, setMessage] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const messagingDisabled = !!isBlocked || !!isBlockedByOtherUser;

  // Populate composer when entering edit mode, focus when replying/editing
  useEffect(() => {
    if (editingMessage) {
      setMessage(editingMessage.text);
      textareaRef.current?.focus();
    } else if (replyTo) {
      textareaRef.current?.focus();
    }
  }, [editingMessage, replyTo]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const nextHeight = Math.min(textareaRef.current.scrollHeight, 140);
      textareaRef.current.style.height = `${nextHeight}px`;
    }
  }, [message]);

  const setTypingStatus = (isTyping: boolean) => {
    if (isTypingRef.current === isTyping) return;
    isTypingRef.current = isTyping;
    updateDoc(doc(db, 'chats', selectedChat.id), {
      [`typingStatus.${currentUser.uid}`]: isTyping,
    }).catch(() => {});
  };

  // Clear typing indicator when switching chats or unmounting
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (isTypingRef.current) {
        isTypingRef.current = false;
        updateDoc(doc(db, 'chats', selectedChat.id), {
          [`typingStatus.${currentUser.uid}`]: false,
        }).catch(() => {});
      }
    };
  }, [selectedChat.id, currentUser.uid]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setMessage(val);

    if (messagingDisabled || editingMessage) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    if (val.trim()) {
      setTypingStatus(true);
      typingTimeoutRef.current = setTimeout(() => {
        setTypingStatus(false);
      }, 2800);
    } else {
      setTypingStatus(false);
    }
  };

  const handleSubmit = (e?: React.FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || messagingDisabled) return;

    if (editingMessage) {
      if (trimmed !== editingMessage.text) {
        onSaveEdit(editingMessage, trimmed);
      } else {
        onCancelContext();
      }
      setMessage('');
      return;
    }

    onSendMessage(trimmed, replyTo);
    setMessage('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setTypingStatus(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !messagingDisabled) {
      e.preventDefault();
      handleSubmit();
    }
    if (e.key === 'Escape' && (replyTo || editingMessage)) {
      e.preventDefault();
      onCancelContext();
      if (editingMessage) setMessage('');
    }
  };

  const handleInsertEmoji = (emoji: string) => {
    setMessage((prev) => prev + emoji);
    textareaRef.current?.focus();
  };

  const handleCancel = () => {
    if (editingMessage) setMessage('');
    onCancelContext();
  };

  return (
    <div className="shrink-0 px-2.5 sm:px-5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-background via-background/95 to-transparent">
      {isBlocked ? (
        <div className="max-w-3xl mx-auto flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-card border border-border/70 text-sm text-muted-foreground">
          <ShieldAlert className="h-4 w-4 text-destructive shrink-0" />
          <span>You blocked this user. Unblock them to continue messaging.</span>
        </div>
      ) : isBlockedByOtherUser ? (
        <div className="max-w-3xl mx-auto flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-card border border-border/70 text-sm text-muted-foreground">
          <ShieldAlert className="h-4 w-4 text-destructive shrink-0" />
          <span>You can’t message this user right now.</span>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto">
          {/* Reply / Edit Context Bar */}
          {(replyTo || editingMessage) && (
            <div className="mb-1.5 px-3.5 py-2 rounded-xl bg-card border border-border/80 flex items-center gap-3 shadow-sm animate-fadeIn">
              <div className="h-7 w-7 rounded-lg bg-primary/12 text-primary flex items-center justify-center shrink-0">
                {editingMessage ? (
                  <Pencil className="h-3.5 w-3.5" />
                ) : (
                  <Reply className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-semibold text-primary leading-tight">
                  {editingMessage
                    ? 'Editing message'
                    : `Replying to ${
                        replyTo?.senderId === currentUser.uid
                          ? 'yourself'
                          : replyTo?.senderName || otherUserName || 'user'
                      }`}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {editingMessage ? editingMessage.text : replyTo?.text}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleCancel}
                className="h-7 w-7 rounded-full shrink-0 text-muted-foreground hover:text-foreground"
                aria-label="Cancel"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}

          {/* Composer Pill */}
          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-1.5 rounded-3xl bg-card border border-border/80 shadow-soft px-2 py-1.5 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15 transition-all"
          >
            <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 md:h-9 md:w-9 rounded-full shrink-0 text-muted-foreground hover:text-foreground active:scale-95"
                  aria-label="Insert emoji"
                >
                  <Smile className="h-5 w-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                side="top"
                align="start"
                className="w-[300px] p-3 rounded-2xl bg-popover/95 backdrop-blur-xl border-border/80 shadow-2xl"
              >
                <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                  {EMOJI_CATEGORIES.map((category) => (
                    <div key={category.label}>
                      <p className="text-[11px] font-medium text-muted-foreground mb-1.5">
                        {category.label}
                      </p>
                      <div className="grid grid-cols-8 gap-0.5">
                        {category.emojis.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleInsertEmoji(emoji)}
                            className="h-8 w-8 rounded-lg flex items-center justify-center text-lg hover:bg-secondary transition-colors"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <Textarea
              ref={textareaRef}
              value={message}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              enterKeyHint="send"
              placeholder={
                editingMessage
                  ? 'Update your message…'
                  : `Message ${otherUserName ? otherUserName.split(' ')[0] : 'here'}…`
              }
              rows={1}
              className="flex-1 resize-none border-0 bg-transparent shadow-none min-h-[40px] md:min-h-[36px] max-h-[140px] py-2 px-1 text-[16px] md:text-[14px] leading-snug focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/70"
            />

            <Button
              type="submit"
              size="icon"
              disabled={!message.trim()}
              className={cn(
                'h-10 w-10 md:h-9 md:w-9 rounded-full shrink-0 transition-all active:scale-90',
                message.trim()
                  ? 'bg-brand-gradient text-white shadow-sm hover:opacity-95 scale-100'
                  : 'bg-secondary text-muted-foreground opacity-70 scale-95'
              )}
              aria-label={editingMessage ? 'Save edit' : 'Send message'}
            >
              {editingMessage ? (
                <Check className="h-4 w-4" />
              ) : (
                <SendHorizontal className="h-4 w-4" />
              )}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
