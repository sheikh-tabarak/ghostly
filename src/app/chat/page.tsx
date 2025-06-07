
"use client";

import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, AlertTriangle } from 'lucide-react';
import type { Chat } from '@/types/chat'; // Import Chat type
import { Button } from '@/components/ui/button';

export default function ChatPage() {
  const { currentUser, userProfile, loading: authLoading, logout } = useAuth();
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push('/login');
    }
  }, [currentUser, authLoading, router]);

  const handleSelectChat = (chat: Chat) => {
    setSelectedChat(chat);
  };
  
  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Loading WhisperNet...</p>
      </div>
    );
  }

  // After authLoading is false, if currentUser exists but userProfile doesn't, profile is missing
  if (currentUser && !userProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-6 text-center">
        <AlertTriangle className="h-16 w-16 text-destructive mb-6" />
        <h2 className="text-2xl font-headline font-semibold text-destructive mb-3">Profile Not Found</h2>
        <p className="text-muted-foreground mb-6 max-w-md">
          Your user profile could not be loaded. This might be due to a temporary issue or incomplete sign-up.
        </p>
        <p className="text-sm text-muted-foreground mb-8">
          Please try logging out and signing back in. If the problem persists, you might need to sign up again.
        </p>
        <Button 
          onClick={async () => {
            await logout();
            // router.push('/login'); // AuthContext logout already handles redirect
          }}
          variant="destructive"
          size="lg"
        >
          Log Out
        </Button>
      </div>
    );
  }

  // If userProfile is still null here, it means currentUser was also null and redirect should have happened
  // or the above block for missing profile was hit.
  // This is a fallback / defensive check, ideally covered by above conditions.
  if (!userProfile) {
     return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Preparing your session...</p>
      </div>
    );
  }


  return (
    <AppShell selectedChat={selectedChat} onSelectChat={handleSelectChat}>
      <ChatWindow currentUser={userProfile} selectedChat={selectedChat} />
    </AppShell>
  );
}
