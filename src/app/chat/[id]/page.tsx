
"use client";

import React, { useState, useEffect } from 'react';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, AlertTriangle, MessageSquareOff } from 'lucide-react';
import type { Chat } from '@/types/chat';
import { doc, onSnapshot } from 'firebase/firestore'; // Removed getDoc as onSnapshot is used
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

      return () => unsubscribe(); 

    } else if (!chatId) {
        setSelectedChat(null);
        setChatLoading(false);
    }
  }, [currentUser, userProfile, chatId]);


  if (authLoading || (currentUser && !userProfile && !chatId)) { 
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Loading Ghostly...</p>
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
          className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
        >
          Log Out
        </Button>
      </div>
    );
  }

  if (chatId && chatLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
        <p className="text-md text-primary">Loading chat...</p>
      </div>
    );
  }

  if (chatId && chatError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-background">
        <MessageSquareOff className="w-20 h-20 text-destructive mb-6" />
        <h2 className="text-xl font-headline font-semibold text-destructive mb-2">Chat Error</h2>
        <p className="text-muted-foreground max-w-sm mb-6">{chatError}</p>
        <Button onClick={() => router.push('/chat')} variant="outline" className="border-primary/50 text-primary hover:bg-primary/10">Go to Chats</Button>
      </div>
    );
  }
  
  return (
    <ChatWindow currentUser={userProfile} selectedChat={selectedChat} />
  );
}

    