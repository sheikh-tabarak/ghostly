"use client";

import React from 'react';
import { cn } from '@/lib/utils';
import { Check, CheckCheck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: string; // Or Date object
  status?: 'sent' | 'delivered' | 'seen'; // For sent messages
  senderName?: string; // Optional, for group chats or if needed
  senderAvatar?: string; // Optional
}

interface MessageBubbleProps {
  message: Message;
  isCurrentUserSender: boolean;
}

export function MessageBubble({ message, isCurrentUserSender }: MessageBubbleProps) {
  const time = new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const MessageStatusIcon = () => {
    if (!isCurrentUserSender || !message.status) return null;
    if (message.status === 'seen') return <CheckCheck className="h-4 w-4 text-primary" />;
    if (message.status === 'delivered') return <CheckCheck className="h-4 w-4 text-muted-foreground" />;
    if (message.status === 'sent') return <Check className="h-4 w-4 text-muted-foreground" />;
    return null;
  };

  return (
    <div className={cn("flex mb-3 animate-slide-in-up", isCurrentUserSender ? "justify-end" : "justify-start")}>
      <div className={cn("flex items-end max-w-[75%] md:max-w-[60%]", isCurrentUserSender ? "flex-row-reverse" : "flex-row")}>
        {!isCurrentUserSender && (
          <Avatar className={cn("h-8 w-8 self-end shrink-0", isCurrentUserSender ? "ml-2" : "mr-2")}>
            <AvatarImage src={message.senderAvatar || `https://placehold.co/32x32.png?text=${message.senderName ? message.senderName.charAt(0) : 'U'}`} alt={message.senderName} data-ai-hint="user avatar small" />
            <AvatarFallback>{message.senderName ? message.senderName.charAt(0) : 'U'}</AvatarFallback>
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
            {isCurrentUserSender && <span className="ml-1.5"><MessageStatusIcon /></span>}
          </div>
        </div>
      </div>
    </div>
  );
}
