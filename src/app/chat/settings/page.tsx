
"use client";

import React, { useEffect } from 'react';
import { ProfileSettings } from '@/components/settings/ProfileSettings';
import { BlockedUsersSettings } from '@/components/settings/BlockedUsers';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserCircle, ListChecks, Loader2, AlertTriangle, ShieldOff } from "lucide-react";
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';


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
  
  if (!userProfile && currentUser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
         <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-primary">Preparing settings...</p>
      </div>
    );
  }

  if (!userProfile) { 
     router.push('/login'); 
     return <div className="flex flex-col items-center justify-center min-h-screen bg-background"><Loader2 className="h-12 w-12 animate-spin text-primary"/></div>;
  }

  return (
      <div className="flex-1 flex flex-col bg-background min-h-0"> {/* Changed bg-muted/30 to bg-background */}
        <header className="p-6 border-b border-border/50 bg-card/80 backdrop-blur-lg shadow-md">
          <h1 className="font-headline text-3xl font-semibold text-gradient-primary-accent">Settings</h1>
          <p className="text-muted-foreground">Manage your Ghostly account and preferences.</p>
        </header>
        
        <main className="flex-1 p-6 overflow-y-auto">
          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-2 md:w-auto md:inline-flex mb-6 bg-muted/50 backdrop-blur-sm">
              <TabsTrigger value="profile" className="font-medium data-[state=active]:bg-primary/80 data-[state=active]:text-primary-foreground">
                <UserCircle className="mr-2 h-4 w-4" /> Profile
              </TabsTrigger>
              <TabsTrigger value="blocked-users" className="font-medium data-[state=active]:bg-primary/80 data-[state=active]:text-primary-foreground">
                <ShieldOff className="mr-2 h-4 w-4" /> Blocked Users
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

    