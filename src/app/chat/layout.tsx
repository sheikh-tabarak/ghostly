"use client";

import React, { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { GhostlyLoader } from '@/components/layout/GhostlyLoader';
import { useAuth } from '@/contexts/AuthContext';

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { currentUser, userProfile, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const chatIdFromUrl = typeof params?.id === 'string' ? params.id : null;

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push('/login');
    }
  }, [currentUser, authLoading, router]);

  if (authLoading || (currentUser && !userProfile)) {
    return <GhostlyLoader fullScreen size="lg" label="Loading Ghostly…" />;
  }

  if (!currentUser) {
    return <GhostlyLoader fullScreen size="md" label="Redirecting to login…" />;
  }

  return <AppShell activeChatId={chatIdFromUrl}>{children}</AppShell>;
}
