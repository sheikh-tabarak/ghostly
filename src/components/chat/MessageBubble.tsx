
"use client";

import React from 'react';
import { cn } from '@/lib/utils';
import { Check, CheckCheck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { ChatMessage } from '@/types/chat';
import { Timestamp, type FieldValue } from 'firebase/firestore';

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

    if (timestampField instanceof Timestamp) { 
      date = timestampField.toDate();
    } else if (timestampField instanceof Date) { 
      date = timestampField;
    } else if (typeof timestampField === 'string') { 
      date = new Date(timestampField);
    }
    
    if (!date || isNaN(date.getTime())) { 
        return 'sending...';
    }
    
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const time = formatTimestamp(message.timestamp);

  const avatarSrc = isCurrentUserSender 
    ? currentUserAvatar 
    : (message.senderAvatar || otherUserAvatar);
  
  const avatarFallback = message.senderName ? message.senderName.charAt(0).toUpperCase() : 'U';

  const ReadReceiptIcon = () => {
    if (!isCurrentUserSender) return null;
    if (message.status === 'read') {
      return <CheckCheck className="h-4 w-4 text-accent ml-1" />;
    }
    if (message.status === 'sent') {
      return <Check className="h-4 w-4 text-muted-foreground/70 ml-1" />;
    }
    return null; // Or a clock icon for 'sending'
  };

  return (
    <div className={cn("flex mb-3 animate-slide-in-up", isCurrentUserSender ? "justify-end" : "justify-start")}>
      <div className={cn("flex items-end max-w-[75%] md:max-w-[60%]", isCurrentUserSender ? "flex-row-reverse" : "flex-row")}>
        {!isCurrentUserSender && (
          <Avatar className={cn("h-8 w-8 self-end shrink-0 border border-border/30", isCurrentUserSender ? "ml-2" : "mr-2")}>
            <AvatarImage src={avatarSrc || `https://placehold.co/32x32.png?text=${avatarFallback}`} alt={message.senderName || 'User'} data-ai-hint="user avatar small" />
            <AvatarFallback>{avatarFallback}</AvatarFallback>
          </Avatar>
        )}
        <div
          className={cn(
            "py-2 px-4 rounded-xl shadow-lg",
            isCurrentUserSender
              ? "bg-gradient-to-br from-primary to-accent text-primary-foreground rounded-br-none"
              : "bg-card/80 backdrop-blur-md text-card-foreground rounded-bl-none border border-border/30"
          )}
        >
          <p className="text-sm whitespace-pre-wrap break-words">{message.text}</p>
          <div className={cn("text-xs mt-1 flex items-center", isCurrentUserSender ? "text-primary-foreground/80 justify-end" : "text-muted-foreground justify-start")}>
            {time}
            {isCurrentUserSender && <ReadReceiptIcon />}
          </div>
        </div>
      </div>
    </div>
  );
}

    