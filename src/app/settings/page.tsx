
"use client";

import React, { useEffect } from 'react';
// Removed AppShell import as it's now part of ChatLayout
import { ProfileSettings } from '@/components/settings/ProfileSettings';
import { BlockedUsersSettings } from '@/components/settings/BlockedUsers';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserCircle, ListChecks, Loader2, AlertTriangle } from "lucide-react";
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

// Note: This page will now be wrapped by /src/app/chat/layout.tsx if navigated from within the chat area.
// If accessed directly or from a non-chat layout, it will need its own shell or be simpler.
// For consistency, we assume it might be part of a larger app structure where AppShell is provided by a layout.
// If settings is meant to be standalone or use a different shell, this page would need its own AppShell or similar.
// Given the prompt implies AppShell was previously here, we'll assume it's provided by a layout like ChatLayout.

export default function SettingsPage() {
  const { currentUser, userProfile, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push('/login'); 
    }
  }, [currentUser, authLoading, router]);
  
  if (authLoading) { 
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
         <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Loading settings...</p>
      </div>
    );
  }

  if (currentUser && !userProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-6 text-center">
        <AlertTriangle className="h-16 w-16 text-destructive mb-6" />
        <h2 className="text-2xl font-headline font-semibold text-destructive mb-3">Profile Not Found</h2>
        <p className="text-muted-foreground mb-6 max-w-md">
          Your user profile could not be loaded. This might be due to a temporary issue or incomplete sign-up. Settings cannot be displayed.
        </p>
        <p className="text-sm text-muted-foreground mb-8">
          Please try logging out and signing back in. If the problem persists, you might need to sign up again.
        </p>
         <Button 
          onClick={async () => {
            await logout();
          }}
          variant="destructive"
          size="lg"
        >
          Log Out
        </Button>
      </div>
    );
  }
  
  if (!userProfile && currentUser) { // Check specifically if profile is null while user object exists
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
         <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Preparing settings...</p>
      </div>
    );
  }

  // If neither currentUser nor userProfile exists, redirect should have happened.
  // This is a fallback if userProfile is somehow null without currentUser being null (which is unlikely with current AuthContext logic).
  if (!userProfile) { 
     router.push('/login'); // or show a generic error/loader
     return <div className="flex flex-col items-center justify-center min-h-screen bg-background"><Loader2 className="h-12 w-12 animate-spin text-primary"/></div>;
  }


  // AppShell is removed from direct rendering here. It's expected to be provided by a layout (e.g., /src/app/chat/layout.tsx)
  // The content below is what would be {children} for that layout.
  return (
      <div className="flex-1 flex flex-col bg-muted/30 min-h-0">
        <header className="bg-card p-6 border-b shadow-sm">
          <h1 className="font-headline text-3xl font-semibold text-foreground">Settings</h1>
          <p className="text-muted-foreground">Manage your WhisperNet account and preferences.</p>
        </header>
        
        <main className="flex-1 p-6 overflow-y-auto"> {/* Ensure this main area can scroll */}
          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-2 md:w-auto md:inline-flex mb-6">
              <TabsTrigger value="profile" className="font-medium">
                <UserCircle className="mr-2 h-4 w-4" /> Profile
              </TabsTrigger>
              <TabsTrigger value="blocked-users" className="font-medium">
                <ListChecks className="mr-2 h-4 w-4" /> Blocked Users
              </TabsTrigger>
            </TabsList>
            <TabsContent value="profile" className="animate-fadeIn">
              <ProfileSettings /> 
            </TabsContent>
            <TabsContent value="blocked-users" className="animate-fadeIn">
              <BlockedUsersSettings />
            </TabsContent>
          </Tabs>
        </main>
      </div>
  );
}
