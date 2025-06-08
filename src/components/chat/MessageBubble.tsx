
"use client";

import React from 'react';
import { cn } from '@/lib/utils';
// import { Check, CheckCheck } from 'lucide-react'; // Status icons removed for simplicity
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { ChatMessage } from '@/types/chat';
import { Timestamp, type FieldValue } from 'firebase/firestore'; // Added Timestamp import

interface MessageBubbleProps {
  message: ChatMessage;
  isCurrentUserSender: boolean;
  currentUserAvatar?: string; 
  otherUserAvatar?: string; 
}

export function MessageBubble({ message, isCurrentUserSender, currentUserAvatar, otherUserAvatar }: MessageBubbleProps) {
  
  const formatTimestamp = (timestampField: Timestamp | Date | string | FieldValue | undefined | null): string => {
    if (!timestampField) return 'sending...';

    let date: Date | null = null;

    if (timestampField instanceof Timestamp) { // Firestore Timestamp
      date = timestampField.toDate();
    } else if (timestampField instanceof Date) { // JavaScript Date
      date = timestampField;
    } else if (typeof timestampField === 'string') { // ISO string
      date = new Date(timestampField);
    }
    // FieldValue (e.g., serverTimestamp()) won't have toDate until resolved by Firestore.
    // For optimistic UI, it might appear as 'sending...' or we can show a placeholder.
    
    if (!date || isNaN(date.getTime())) { // Check for invalid date
        return 'sending...';
    }
    
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const time = formatTimestamp(message.timestamp);

  const avatarSrc = isCurrentUserSender 
    ? currentUserAvatar 
    : (message.senderAvatar || otherUserAvatar);
  
  const avatarFallback = message.senderName ? message.senderName.charAt(0).toUpperCase() : 'U';

  return (
    <div className={cn("flex mb-3 animate-slide-in-up", isCurrentUserSender ? "justify-end" : "justify-start")}>
      <div className={cn("flex items-end max-w-[75%] md:max-w-[60%]", isCurrentUserSender ? "flex-row-reverse" : "flex-row")}>
        {!isCurrentUserSender && (
          <Avatar className={cn("h-8 w-8 self-end shrink-0", isCurrentUserSender ? "ml-2" : "mr-2")}>
            <AvatarImage src={avatarSrc || `https://placehold.co/32x32.png?text=${avatarFallback}`} alt={message.senderName || 'User'} data-ai-hint="user avatar small" />
            <AvatarFallback>{avatarFallback}</AvatarFallback>
          </Avatar>
        )}
        <div
          className={cn(
            "py-2 px-4 rounded-xl shadow",
            isCurrentUserSender
              ? "bg-primary text-primary-foreground rounded-br-none"
              : "bg-card text-card-foreground rounded-bl-none"
          )}
        >
          <p className="text-sm whitespace-pre-wrap break-words">{message.text}</p>
          <div className={cn("text-xs mt-1 flex items-center", isCurrentUserSender ? "text-primary-foreground/80 justify-end" : "text-muted-foreground justify-start")}>
            {time}
          </div>
        </div>
      </div>
    </div>
  );
}
