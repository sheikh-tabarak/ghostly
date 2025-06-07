"use client";

import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { useRouter } from 'next/navigation';

interface User {
  name: string;
  username: string;
  avatar?: string;
  status?: 'online' | 'offline' | 'away';
}

interface Friend extends User {
  id: string;
}

export default function ChatPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedChatUser, setSelectedChatUser] = useState<Friend | null>(null);
  const router = useRouter();

  useEffect(() => {
    const storedUser = localStorage.getItem("whispernet-user");
    if (storedUser) {
      setCurrentUser(JSON.parse(storedUser));
    } else {
      // If no user, redirect to login. This should ideally be handled by a HOC or middleware.
      router.push('/login');
    }
  }, [router]);

  const handleSelectChat = (friend: Friend) => {
    setSelectedChatUser(friend);
  };
  
  // Render loading or null if currentUser is not yet available to prevent flicker or errors
  if (!currentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <p className="text-lg text-primary">Loading WhisperNet...</p>
        {/* Or a spinner component */}
      </div>
    );
  }

  return (
    <AppShell activeChatUser={selectedChatUser} onSelectChat={handleSelectChat}>
      <ChatWindow currentUser={currentUser} selectedChatUser={selectedChatUser} />
    </AppShell>
  );
}
