
"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, ShieldAlert } from 'lucide-react'; // Smile, Paperclip removed

interface ChatInputProps {
  onSendMessage: (messageText: string) => void;
  isBlocked?: boolean; // True if the current user has blocked the other participant
}

export function ChatInput({ onSendMessage, isBlocked }: ChatInputProps) {
  const [message, setMessage] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e?: React.FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (message.trim() && !isBlocked) {
      onSendMessage(message.trim());
      setMessage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'; // Reset height after sending
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isBlocked) {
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


  return (
    <div className="p-4 border-t bg-card shadow-sm">
      {isBlocked ? (
         <div className="text-center text-sm text-muted-foreground p-3 bg-muted rounded-md flex items-center justify-center">
           <ShieldAlert className="h-4 w-4 mr-2 text-destructive" />
           You have blocked this user. Unblock them to send messages.
         </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex items-end space-x-2">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1 resize-none min-h-[40px] max-h-[120px] text-sm py-2 px-3 rounded-lg focus-visible:ring-1"
            rows={1}
            disabled={isBlocked}
          />
          <Button type="submit" size="icon" disabled={!message.trim() || isBlocked}>
            <Send className="h-5 w-5" />
          </Button>
        </form>
      )}
    </div>
  );
}
