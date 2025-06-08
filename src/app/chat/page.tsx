
"use client";

import React, { useEffect } from 'react';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

// This is the page for the base /chat route
export default function BaseChatPage() {
  const { currentUser, userProfile, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push('/login');
    }
  }, [currentUser, authLoading, router]);

  // Loading states and profile checks, similar to the dynamic chat page
  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Loading WhisperNet...</p>
      </div>
    );
  }

  if (currentUser && !userProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-6 text-center">
        <AlertTriangle className="h-16 w-16 text-destructive mb-6" />
        <h2 className="text-2xl font-headline font-semibold text-destructive mb-3">Profile Not Found</h2>
        <p className="text-muted-foreground mb-6 max-w-md">
          Your user profile could not be loaded. This might be due to a temporary issue or incomplete sign-up.
        </p>
        <Button 
          onClick={async () => { await logout(); }}
          variant="destructive"
          size="lg"
        >
          Log Out
        </Button>
      </div>
    );
  }

  if (!userProfile && currentUser) { // Still waiting for profile after auth is resolved for a logged-in user
     return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Preparing your session...</p>
      </div>
    );
  }
  
  // For the base /chat route, there is no selected chat by default.
  // ChatWindow will show its default "Welcome to WhisperNet" message.
  return (
    <ChatWindow currentUser={userProfile} selectedChat={null} />
  );
}
