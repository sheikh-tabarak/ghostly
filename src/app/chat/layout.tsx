
"use client";

import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import type { Chat } from '@/types/chat';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { currentUser, userProfile, loading: authLoading } = useAuth();
  const [activeChat, setActiveChat] = useState<Chat | null>(null);
  const [sidebarChats, setSidebarChats] = useState<Chat[]>([]); // To pass to AppShell for highlighting
  const router = useRouter();
  const params = useParams();
  const chatIdFromUrl = typeof params?.id === 'string' ? params.id : null;

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push('/login');
    }
  }, [currentUser, authLoading, router]);

  // Effect to load all chats for the sidebar and find the active one from URL
  useEffect(() => {
    if (currentUser && userProfile) {
      // This listener is similar to the one in AppShell,
      // but we might simplify AppShell to just display what it's given.
      // For now, AppShell still has its own listener. This one primarily helps find the activeChat.
      const chatsRef = collection(db, "chats");
      const q = query(
        chatsRef,
        where("participants", "array-contains", currentUser.uid),
        orderBy("lastMessageTimestamp", "desc")
      );

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const convos: Chat[] = [];
        let foundActiveChat: Chat | null = null;
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const otherParticipantUid = data.participants.find((uid: string) => uid !== currentUser.uid);
          if (data.participantInfo && otherParticipantUid && data.participantInfo[otherParticipantUid]) {
            const chatItem = {
              id: docSnap.id,
              ...data
            } as Chat;
            convos.push(chatItem);
            if (chatIdFromUrl && chatItem.id === chatIdFromUrl) {
              foundActiveChat = chatItem;
            }
          }
        });
        setSidebarChats(convos); // Used by AppShell to know what to render & highlight
        if (chatIdFromUrl) {
            setActiveChat(foundActiveChat);
            // If chat from URL isn't in the list, it might be an invalid ID or not belong to user
            // The [id]/page.tsx will handle fetching that specific chat for the ChatWindow
        } else {
            setActiveChat(null);
        }
      });
      return () => unsubscribe();
    }
  }, [currentUser, userProfile, chatIdFromUrl]);


  const handleSelectChatInSidebar = (chat: Chat) => {
    router.push(`/chat/${chat.id}`);
  };

  if (authLoading || (currentUser && !userProfile)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Loading WhisperNet...</p>
      </div>
    );
  }
  
  if (!currentUser) {
     // This case should ideally be caught by the redirect in the useEffect,
     // but it's a fallback.
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
        <p className="text-lg text-destructive">Redirecting to login...</p>
      </div>
    );
  }

  return (
    <AppShell
      initialChats={sidebarChats} // AppShell can use this to render its list
      activeChatId={chatIdFromUrl} // AppShell uses this to highlight
      onSelectChat={handleSelectChatInSidebar}
    >
      {children}
    </AppShell>
  );
}

// Helper Firestore imports (already in other files, ensure they are consistent)
import { collection, query, where, orderBy } from 'firebase/firestore';
