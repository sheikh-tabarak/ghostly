"use client";

import React from 'react';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { useAuth } from '@/contexts/AuthContext';

export default function BaseChatPage() {
  const { userProfile } = useAuth();
  return <ChatWindow currentUser={userProfile} selectedChat={null} />;
}
