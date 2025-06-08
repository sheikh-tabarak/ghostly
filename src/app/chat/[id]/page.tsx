
"use client";

import React, { useState, useEffect } from 'react';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { useRouter, useParams }S from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, AlertTriangle, MessageSquareOff } from 'lucide-react';
import type { Chat } from '@/types/chat';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';

export default function ChatIdPage() {
  const { currentUser, userProfile, loading: authLoading, logout } = useAuth();
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [chatLoading, setChatLoading] = useState(true);
  const [chatError, setChatError] = useState<string | null>(null);
  const router = useRouter();
  const params = useParams();
  const chatId = typeof params?.id === 'string' ? params.id : null;

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push('/login');
    }
  }, [currentUser, authLoading, router]);

  useEffect(() => {
    if (currentUser && userProfile && chatId) {
      setChatLoading(true);
      setChatError(null);
      const chatDocRef = doc(db, "chats", chatId);
      
      // Use onSnapshot to listen for real-time updates to the selected chat details
      // e.g. if participantInfo gets updated elsewhere
      const unsubscribe = onSnapshot(chatDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const chatData = docSnap.data();
          if (chatData.participants.includes(currentUser.uid)) {
            setSelectedChat({ id: docSnap.id, ...chatData } as Chat);
            setChatError(null);
          } else {
            setSelectedChat(null);
            setChatError("You are not a participant in this chat.");
          }
        } else {
          setSelectedChat(null);
          setChatError("Chat not found.");
        }
        setChatLoading(false);
      }, (error) => {
        console.error("Error fetching chat by ID:", error);
        setSelectedChat(null);
        setChatError("Failed to load chat.");
        setChatLoading(false);
      });

      return () => unsubscribe(); // Cleanup listener on unmount or if chatId/currentUser changes

    } else if (!chatId) {
        // This case should ideally be handled by redirecting from /chat to a specific chat or showing a base page
        // For now, if no chatId, treat as no selected chat
        setSelectedChat(null);
        setChatLoading(false);
    }
  }, [currentUser, userProfile, chatId]);


  if (authLoading || (currentUser && !userProfile && !chatId)) { // Show main loader if auth is loading or profile is pending AND no specific chat is targeted yet
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Loading WhisperNet...</p>
      </div>
    );
  }
  
  // If auth is resolved, user exists, but profile is missing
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

  // If trying to load a specific chat (chatId exists)
  if (chatId && chatLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-muted/30">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
        <p className="text-md text-primary">Loading chat...</p>
      </div>
    );
  }

  if (chatId && chatError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-muted/30">
        <MessageSquareOff className="w-20 h-20 text-destructive mb-6" />
        <h2 className="text-xl font-headline font-semibold text-destructive mb-2">Chat Error</h2>
        <p className="text-muted-foreground max-w-sm mb-6">{chatError}</p>
        <Button onClick={() => router.push('/chat')} variant="outline">Go to Chats</Button>
      </div>
    );
  }
  
  // This case covers when userProfile is loaded, but no specific chatId is in URL (e.g. landed on /chat directly)
  // The ChatLayout and base /chat/page.tsx will handle this by showing ChatWindow with null selectedChat
  // However, this specific [id]/page.tsx should always have a chatId if it's rendered.
  // If selectedChat is null here (after loading and no error, with a chatId), it implies something went wrong or chat is invalid.
  // The chatError block above should catch most invalid chatId scenarios.

  return (
    <ChatWindow currentUser={userProfile} selectedChat={selectedChat} />
  );
}
