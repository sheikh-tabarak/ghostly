
"use client";

import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { useRouter } from 'next/navigation';
import { useAuth, UserProfile } from '@/contexts/AuthContext'; // Import useAuth
import { Loader2 } from 'lucide-react'; // For loading spinner


interface Friend extends UserProfile { // Use UserProfile for friend structure consistency for now
  id: string; // Keep id if mockFriends structure relies on it, or adapt
  status?: 'online' | 'offline' | 'away'; // Add status if needed for display
}

export default function ChatPage() {
  const { currentUser, userProfile, loading } = useAuth(); // Use AuthContext
  const [selectedChatUser, setSelectedChatUser] = useState<Friend | null>(null); // Keep this for local UI state
  const router = useRouter();

  useEffect(() => {
    if (!loading && !currentUser) {
      router.push('/login'); // Redirect if not logged in and loading is complete
    }
  }, [currentUser, loading, router]);

  const handleSelectChat = (friend: Friend) => {
    setSelectedChatUser(friend);
  };
  
  if (loading || !userProfile) { // Show loading if auth state is loading or profile not yet fetched
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Loading WhisperNet...</p>
      </div>
    );
  }

  // Cast userProfile to the expected User type for ChatWindow for now
  // This will be refined when friend system is fully integrated
  const chatWindowCurrentUser = userProfile ? {
    name: userProfile.name,
    username: userProfile.username,
    avatar: userProfile.avatar,
    // status: 'online' // This would come from presence system later
  } : null;


  return (
    <AppShell activeChatUser={selectedChatUser} onSelectChat={handleSelectChat}>
      {/* Pass the fetched userProfile to ChatWindow */}
      <ChatWindow currentUser={chatWindowCurrentUser} selectedChatUser={selectedChatUser} />
    </AppShell>
  );
}
