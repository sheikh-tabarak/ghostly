
"use client";

import React from 'react';
import { cn } from '@/lib/utils';
import { Check, CheckCheck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { ChatMessage } from '@/types/chat';
import type { Timestamp } from 'firebase/firestore';

interface MessageBubbleProps {
  message: ChatMessage;
  isCurrentUserSender: boolean;
  currentUserAvatar?: string; // Optional, if senderId is currentUser and avatar is known
  otherUserAvatar?: string; // Optional, for the other user
}

export function MessageBubble({ message, isCurrentUserSender, currentUserAvatar, otherUserAvatar }: MessageBubbleProps) {
  
  const formatTimestamp = (timestamp: Timestamp | Date | string): string => {
    let date: Date;
    if (typeof timestamp === 'string') {
      date = new Date(timestamp);
    } else if (timestamp instanceof Date) {
      date = timestamp;
    } else if (timestamp && typeof timestamp.toDate === 'function') { // Firestore Timestamp
      date = timestamp.toDate();
    } else {
      return 'sending...'; // Fallback for invalid or missing timestamp
    }
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const time = formatTimestamp(message.timestamp);

  // Message status is not directly available in ChatMessage from Firestore for now
  // This would require additional logic if we want to implement read receipts fully.
  // For simplicity, we'll omit the status icon for now or make it basic.
  // const MessageStatusIcon = () => {
  //   if (!isCurrentUserSender || !message.status) return null;
  //   if (message.status === 'seen') return <CheckCheck className="h-4 w-4 text-primary" />;
  //   if (message.status === 'delivered') return <CheckCheck className="h-4 w-4 text-muted-foreground" />;
  //   if (message.status === 'sent') return <Check className="h-4 w-4 text-muted-foreground" />;
  //   return null;
  // };

  const avatarSrc = isCurrentUserSender 
    ? currentUserAvatar 
    : (message.senderAvatar || otherUserAvatar);
  
  const avatarFallback = message.senderName ? message.senderName.charAt(0).toUpperCase() : 'U';

  return (
    <div className={cn("flex mb-3 animate-slide-in-up", isCurrentUserSender ? "justify-end" : "justify-start")}>
      <div className={cn("flex items-end max-w-[75%] md:max-w-[60%]", isCurrentUserSender ? "flex-row-reverse" : "flex-row")}>
        {!isCurrentUserSender && (
          <Avatar className={cn("h-8 w-8 self-end shrink-0", isCurrentUserSender ? "ml-2" : "mr-2")}>
            <AvatarImage src={avatarSrc || `https://placehold.co/32x32.png?text=${avatarFallback}`} alt={message.senderName} data-ai-hint="user avatar small" />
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
            {/* {isCurrentUserSender && <span className="ml-1.5"><MessageStatusIcon /></span>} */}
          </div>
        </div>
      </div>
    </div>
  );
}
