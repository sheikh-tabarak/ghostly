"use client";

import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ProfileSettings } from '@/components/settings/ProfileSettings';
import { BlockedUsersSettings } from '@/components/settings/BlockedUsers';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserCircle, ListChecks } from "lucide-react";
import { useRouter } from 'next/navigation';

interface User {
  name: string;
  username: string;
  avatar?: string;
}

export default function SettingsPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const router = useRouter();

  useEffect(() => {
    const storedUser = localStorage.getItem("whispernet-user");
    if (storedUser) {
      setCurrentUser(JSON.parse(storedUser));
    } else {
      router.push('/login');
    }
  }, [router]);
  
  if (!currentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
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
