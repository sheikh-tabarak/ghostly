"use client";

import React, { useState, useEffect } from 'react';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { MessageSquareOff } from 'lucide-react';
import { GhostlyLoader } from '@/components/layout/GhostlyLoader';
import type { Chat } from '@/types/chat';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';

export default function ChatIdPage() {
  const { currentUser, userProfile, loading: authLoading } = useAuth();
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
      const chatDocRef = doc(db, 'chats', chatId);

      const unsubscribe = onSnapshot(
        chatDocRef,
        (docSnap) => {
          if (docSnap.exists()) {
            const chatData = docSnap.data();
            if (chatData.participants?.includes(currentUser.uid)) {
              setSelectedChat({ id: docSnap.id, ...chatData } as Chat);
              setChatError(null);
            } else {
              setSelectedChat(null);
              setChatError('You don’t have access to this conversation.');
            }
          } else {
            setSelectedChat(null);
            setChatError('This conversation no longer exists.');
          }
          setChatLoading(false);
        },
        (error) => {
          console.error('Error fetching chat by ID:', error);
          setSelectedChat(null);
          setChatError('Could not load this conversation.');
          setChatLoading(false);
        }
      );

      return () => unsubscribe();
    } else if (!chatId) {
      setSelectedChat(null);
      setChatLoading(false);
    }
  }, [currentUser, userProfile, chatId]);

  if (chatId && chatLoading) {
    return <GhostlyLoader size="md" label="Loading conversation…" className="bg-background" />;
  }

  if (chatId && chatError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-background">
        <div className="h-14 w-14 rounded-2xl bg-destructive/10 flex items-center justify-center mb-4">
          <MessageSquareOff className="h-7 w-7 text-destructive" />
        </div>
        <h2 className="text-lg font-headline font-semibold mb-1.5">Unavailable</h2>
        <p className="text-sm text-muted-foreground max-w-sm mb-6">{chatError}</p>
        <Button onClick={() => router.push('/chat')} variant="outline" className="rounded-full px-5">
          Back to chats
        </Button>
      </div>
    );
  }

  return <ChatWindow currentUser={userProfile} selectedChat={selectedChat} />;
}
