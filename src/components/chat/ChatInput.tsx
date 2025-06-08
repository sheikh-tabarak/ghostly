
"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, ShieldAlert } from 'lucide-react';
import { db } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import type { Chat } from '@/types/chat';
import type { UserProfile } from '@/contexts/AuthContext';

interface ChatInputProps {
  selectedChat: Chat | null;
  currentUser: UserProfile | null;
  onSendMessage: (messageText: string) => void;
  isBlocked?: boolean; 
  isBlockedByOtherUser?: boolean; 
}

export function ChatInput({ selectedChat, currentUser, onSendMessage, isBlocked, isBlockedByOtherUser }: ChatInputProps) {
  const [message, setMessage] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const messagingDisabled = isBlocked || isBlockedByOtherUser;

  const updateTypingStatus = async (isTyping: boolean) => {
    if (selectedChat && currentUser) {
      const chatDocRef = doc(db, "chats", selectedChat.id);
      try {
        await updateDoc(chatDocRef, {
          [`typingStatus.${currentUser.uid}`]: isTyping
        });
      } catch (error) {
        console.error("Error updating typing status:", error);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    if (!messagingDisabled) {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (e.target.value.trim() !== '') {
        updateTypingStatus(true); // User is typing
        typingTimeoutRef.current = setTimeout(() => {
          updateTypingStatus(false); // User stopped typing
        }, 3000); // 3 seconds timeout
      } else {
        updateTypingStatus(false); // Cleared input, so not typing
      }
    }
  };
  
  const handleSubmit = (e?: React.FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (message.trim() && !messagingDisabled) {
      onSendMessage(message.trim());
      setMessage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'; 
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      updateTypingStatus(false); // Message sent, so not typing
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !messagingDisabled) {
      e.preventDefault();
      handleSubmit();
    }
  };
  
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [message]);

  useEffect(() => {
    // Cleanup timeout on unmount or when chat changes
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      // Optionally, set typing to false if component unmounts while user was "typing"
      // This depends on desired behavior if user navigates away mid-type
      if(message.trim() !== '' && selectedChat && currentUser) {
         // updateTypingStatus(false); // Consider if this is needed
      }
    };
  }, [selectedChat, currentUser, message]);


  return (
    <div className="p-4 border-t border-border/50 bg-card/80 backdrop-blur-lg shadow-md">
      {isBlocked ? (
         <div className="text-center text-sm text-muted-foreground p-3 bg-muted/50 rounded-md flex items-center justify-center">
           <ShieldAlert className="h-4 w-4 mr-2 text-destructive" />
           You have blocked this user. Unblock them to send messages.
         </div>
      ) : isBlockedByOtherUser ? (
         <div className="text-center text-sm text-muted-foreground p-3 bg-muted/50 rounded-md flex items-center justify-center">
           <ShieldAlert className="h-4 w-4 mr-2 text-destructive" />
           You cannot send messages as you have been blocked by this user.
         </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex items-end space-x-2">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Whisper something..."
            className="flex-1 resize-none min-h-[40px] max-h-[120px] text-sm py-2 px-3 rounded-lg focus-visible:ring-1 bg-input/70 backdrop-blur-sm border-border/50 focus:ring-primary/60 focus:border-primary/60"
            rows={1}
            disabled={messagingDisabled}
          />
          <Button type="submit" size="icon" disabled={!message.trim() || messagingDisabled} className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg">
            <Send className="h-5 w-5" />
          </Button>
        </form>
      )}
    </div>
  );
}

    