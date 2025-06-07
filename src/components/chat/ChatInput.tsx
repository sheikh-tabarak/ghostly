"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, Smile, Paperclip } from 'lucide-react';

interface ChatInputProps {
  onSendMessage: (messageText: string) => void;
  isBlocked?: boolean;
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
    if (e.key === 'Enter' && !e.shiftKey) {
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
         <div className="text-center text-sm text-muted-foreground p-3 bg-muted rounded-md">
           You cannot send messages to this user as they are blocked or you have blocked them.
         </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex items-end space-x-2">
          {/* Optional: Emoji and Attachment buttons, disabled for MVP
          <Button variant="ghost" size="icon" type="button" disabled>
            <Smile className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" type="button" disabled>
            <Paperclip className="h-5 w-5" />
          </Button>
          */}
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1 resize-none min-h-[40px] max-h-[120px] text-sm py-2 px-3 rounded-lg focus-visible:ring-1"
            rows={1}
          />
          <Button type="submit" size="icon" disabled={!message.trim()}>
            <Send className="h-5 w-5" />
          </Button>
        </form>
      )}
    </div>
  );
}
