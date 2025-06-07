
"use client";

import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import type { Chat } from '@/types/chat'; // Import Chat type

export default function ChatPage() {
  const { currentUser, userProfile, loading: authLoading } = useAuth();
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null); // Changed from selectedChatUser
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push('/login');
    }
  }, [currentUser, authLoading, router]);

  const handleSelectChat = (chat: Chat) => { // Parameter type changed
    setSelectedChat(chat);
  };
  
  if (authLoading || !userProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Loading WhisperNet...</p>
      </div>
    );
  }

  return (
    <AppShell selectedChat={selectedChat} onSelectChat={handleSelectChat}>
      <ChatWindow currentUser={userProfile} selectedChat={selectedChat} />
    </AppShell>
  );
}
