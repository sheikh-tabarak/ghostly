"use client";

import React, { useState, useEffect, useRef } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChatHeader } from './ChatHeader';
import { MessageBubble, Message } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { AlertCircle, MessageSquareText } from 'lucide-react'; // Added MessageSquareText
import { Button } from '../ui/button';

interface User {
  name: string;
  username: string;
  avatar?: string;
  status?: 'online' | 'offline' | 'away';
}

interface Friend extends User {
  id: string;
}

interface ChatWindowProps {
  currentUser: User | null; // Current logged-in user
  selectedChatUser: Friend | null; // The friend being chatted with
}

const mockMessages: { [key: string]: Message[] } = {
  '1': [ // Alice Wonderland
    { id: 'm1', senderId: '1', text: 'Hey, how are you?', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), status: 'seen', senderName: 'Alice W.' },
    { id: 'm2', senderId: 'currentUser', text: 'I am good, thanks! You?', timestamp: new Date(Date.now() - 1000 * 60 * 58 * 2).toISOString(), status: 'seen' },
    { id: 'm3', senderId: '1', text: 'Doing great! Working on a new project.', timestamp: new Date(Date.now() - 1000 * 60 * 55 * 2).toISOString(), status: 'seen', senderName: 'Alice W.' },
    { id: 'm4', senderId: 'currentUser', text: 'Oh, exciting! What is it about?', timestamp: new Date(Date.now() - 1000 * 60 * 50 * 2).toISOString(), status: 'delivered' },
  ],
  '2': [ // Bob The Builder
    { id: 'm5', senderId: '2', text: 'Can we build it?', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), status: 'seen', senderName: 'Bob B.' },
    { id: 'm6', senderId: 'currentUser', text: 'Yes, we can!', timestamp: new Date(Date.now() - 1000 * 60 * 58 * 24).toISOString(), status: 'seen' },
  ],
   '4': [ // Diana Prince
    { id: 'm7', senderId: '4', text: 'Themyscira is beautiful this time of year.', timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), status: 'delivered', senderName: 'Diana P.' },
  ],
};


export function ChatWindow({ currentUser, selectedChatUser }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<Set<string>>(new Set());
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedChatUser) {
      setMessages(mockMessages[selectedChatUser.id] || []);
    } else {
      setMessages([]);
    }
     // Scroll to bottom when messages change or chat user changes
     if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
      if (viewport) {
        viewport.scrollTop = viewport.scrollHeight;
      }
    }
  }, [selectedChatUser]);

  useEffect(() => {
    // Scroll to bottom when new message is added
    if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
      if (viewport) {
        viewport.scrollTop = viewport.scrollHeight;
      }
    }
  }, [messages]);

  const handleSendMessage = (messageText: string) => {
    if (!currentUser || !selectedChatUser) return;

    const newMessage: Message = {
      id: `msg_${Date.now()}`,
      senderId: 'currentUser', // Placeholder for current user's ID
      text: messageText,
      timestamp: new Date().toISOString(),
      status: 'sent',
    };
    setMessages(prevMessages => [...prevMessages, newMessage]);

    // Simulate receiving a reply after a short delay
    setTimeout(() => {
      const replyMessage: Message = {
        id: `reply_${Date.now()}`,
        senderId: selectedChatUser.id,
        senderName: selectedChatUser.name,
        senderAvatar: selectedChatUser.avatar,
        text: `Echo: ${messageText}`,
        timestamp: new Date().toISOString(),
      };
       if (!blockedUsers.has(selectedChatUser.id)) { // Don't send reply if user is blocked by current user
        setMessages(prevMessages => [...prevMessages, replyMessage]);
       }
    }, 1500);
  };

  const handleBlockUser = (userId: string) => {
    setBlockedUsers(prev => new Set(prev).add(userId));
  };

  const handleUnblockUser = (userId: string) => {
    setBlockedUsers(prev => {
      const newSet = new Set(prev);
      newSet.delete(userId);
      return newSet;
    });
  };

  const isChattingUserBlocked = selectedChatUser ? blockedUsers.has(selectedChatUser.id) : false;

  if (!selectedChatUser) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-muted/30">
        <MessageSquareText className="w-24 h-24 text-muted-foreground mb-6" />
        <h2 className="text-2xl font-headline font-semibold text-foreground mb-2">Welcome to WhisperNet</h2>
        <p className="text-muted-foreground max-w-sm">
          Select a friend from the sidebar to start a conversation, or search for new friends to connect with.
        </p>
        <Button variant="link" className="mt-4 text-primary">Find Friends</Button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-background overflow-hidden">
      <ChatHeader 
        user={selectedChatUser} 
        onBlockUser={handleBlockUser}
        onUnblockUser={handleUnblockUser}
        isBlocked={isChattingUserBlocked}
      />
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-2">
          {messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isCurrentUserSender={msg.senderId === 'currentUser'}
            />
          ))}
           {/* Typing indicator placeholder */}
           {/* <div className="flex items-center space-x-1 p-2 text-sm text-muted-foreground">
             <span className="animate-pulse">●</span>
             <span className="animate-pulse delay-150">●</span>
             <span className="animate-pulse delay-300">●</span>
             <span>{selectedChatUser.name} is typing...</span>
           </div> */}
        </div>
      </ScrollArea>
      <ChatInput onSendMessage={handleSendMessage} isBlocked={isChattingUserBlocked} />
    </div>
  );
}
