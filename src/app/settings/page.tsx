
"use client";

import React, { useEffect } from 'react'; // Removed useState as currentUser comes from context
import { AppShell } from '@/components/layout/AppShell';
import { ProfileSettings } from '@/components/settings/ProfileSettings';
import { BlockedUsersSettings } from '@/components/settings/BlockedUsers';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserCircle, ListChecks, Loader2 } from "lucide-react";
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext'; // Import useAuth

export default function SettingsPage() {
  const { currentUser, userProfile, loading } = useAuth(); // Use AuthContext
  const router = useRouter();

  useEffect(() => {
    if (!loading && !currentUser) {
      router.push('/login'); // Redirect if not logged in and loading is complete
    }
  }, [currentUser, loading, router]);
  
  if (loading || !userProfile) { // Show loading if auth state is loading or profile not yet fetched
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
         <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Loading settings...</p>
      </div>
    );
  }

  return (
    <AppShell>
      <div className="flex-1 flex flex-col bg-muted/30">
        <header className="bg-card p-6 border-b shadow-sm">
          <h1 className="font-headline text-3xl font-semibold text-foreground">Settings</h1>
          <p className="text-muted-foreground">Manage your WhisperNet account and preferences.</p>
        </header>
        
        <main className="flex-1 p-6 overflow-y-auto">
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
              {/* ProfileSettings will use useAuth to get user data */}
              <ProfileSettings /> 
            </TabsContent>
            <TabsContent value="blocked-users" className="animate-fadeIn">
              <BlockedUsersSettings />
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </AppShell>
  );
}
