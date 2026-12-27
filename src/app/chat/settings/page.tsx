"use client";

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProfileSettings } from '@/components/settings/ProfileSettings';
import { BlockedUsersSettings } from '@/components/settings/BlockedUsers';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { UserCircle, ShieldOff, ChevronLeft, AlertTriangle } from 'lucide-react';
import { GhostlyLoader } from '@/components/layout/GhostlyLoader';
import { useAuth } from '@/contexts/AuthContext';

export default function SettingsPage() {
  const { currentUser, userProfile, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push('/login');
    }
  }, [currentUser, authLoading, router]);

  if (authLoading) {
    return <GhostlyLoader size="md" label="Loading settings…" className="bg-background" />;
  }

  if (currentUser && !userProfile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-background">
        <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-xl font-headline font-semibold mb-2">Profile not found</h2>
        <p className="text-sm text-muted-foreground mb-6 max-w-sm">
          We couldn’t load your profile. Try signing out and back in.
        </p>
        <Button onClick={logout} variant="destructive" className="rounded-xl">
          Log out
        </Button>
      </div>
    );
  }

  if (!userProfile) return null;

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 bg-background">
      <header className="pt-safe shrink-0 border-b border-border/70 bg-card/85 backdrop-blur-xl">
        <div className="h-16 px-3 sm:px-6 flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/chat')}
            className="h-10 w-10 rounded-full text-muted-foreground hover:text-foreground active:scale-95"
            aria-label="Back to chats"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="font-headline text-lg font-bold leading-tight">Settings</h1>
            <p className="text-xs text-muted-foreground">Profile, preferences, and privacy</p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto native-scroll px-4 sm:px-6 py-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="max-w-2xl mx-auto">
          <Tabs defaultValue="profile" className="w-full space-y-6">
            <TabsList className="grid w-full sm:w-auto sm:inline-grid grid-cols-2 p-1 rounded-xl bg-secondary/80 border border-border/60">
              <TabsTrigger
                value="profile"
                className="rounded-lg text-sm font-medium data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"
              >
                <UserCircle className="mr-2 h-4 w-4" />
                Profile
              </TabsTrigger>
              <TabsTrigger
                value="blocked-users"
                className="rounded-lg text-sm font-medium data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"
              >
                <ShieldOff className="mr-2 h-4 w-4" />
                Blocked
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="animate-fadeIn m-0">
              <ProfileSettings />
            </TabsContent>
            <TabsContent value="blocked-users" className="animate-fadeIn m-0">
              <BlockedUsersSettings />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
