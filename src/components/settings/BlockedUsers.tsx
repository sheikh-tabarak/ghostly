
"use client";

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { UserCheck, Users, Loader2, ShieldAlert } from "lucide-react";
import { useToast } from '@/hooks/use-toast';
import { useAuth, type UserProfile } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { doc, getDoc, updateDoc, arrayRemove } from 'firebase/firestore';

interface PopulatedBlockedUser extends UserProfile {}

export function BlockedUsersSettings() {
  const { userProfile, currentUser } = useAuth();
  const [blockedUsersDetails, setBlockedUsersDetails] = useState<PopulatedBlockedUser[]>([]);
  const [loadingBlocked, setLoadingBlocked] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchBlockedUsersDetails = async () => {
      if (userProfile && userProfile.blockedUsers && userProfile.blockedUsers.length > 0) {
        setLoadingBlocked(true);
        try {
          const userPromises = userProfile.blockedUsers.map(uid => getDoc(doc(db, "users", uid)));
          const userDocs = await Promise.all(userPromises);
          const usersData = userDocs
            .filter(docSnap => docSnap.exists())
            .map(docSnap => ({ uid: docSnap.id, ...docSnap.data() } as PopulatedBlockedUser));
          setBlockedUsersDetails(usersData);
        } catch (error) {
          console.error("Error fetching blocked users details:", error);
          toast({ title: "Error", description: "Could not load details of blocked users.", variant: "destructive" });
        } finally {
          setLoadingBlocked(false);
        }
      } else {
        setBlockedUsersDetails([]);
        setLoadingBlocked(false);
      }
    };

    fetchBlockedUsersDetails();
  }, [userProfile, toast]);

  const handleUnblockUser = async (userIdToUnblock: string) => {
    if (!currentUser) {
      toast({ title: "Error", description: "You must be logged in.", variant: "destructive" });
      return;
    }
    const userToUnblock = blockedUsersDetails.find(u => u.uid === userIdToUnblock);
    try {
      const userDocRef = doc(db, "users", currentUser.uid);
      await updateDoc(userDocRef, {
        blockedUsers: arrayRemove(userIdToUnblock)
      });
      // The AuthContext onSnapshot will update userProfile, which will trigger re-render
      toast({ title: "User Unblocked", description: `${userToUnblock?.name || 'User'} has been unblocked.` });
    } catch (error) {
      console.error("Error unblocking user:", error);
      toast({ title: "Error", description: "Could not unblock user. Please try again.", variant: "destructive" });
    }
  };

  if (loadingBlocked) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-2xl">Blocked Users</CardTitle>
          <CardDescription>Manage users you have blocked.</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Blocked Users</CardTitle>
        <CardDescription>Manage users you have blocked. They cannot find or message you.</CardDescription>
      </CardHeader>
      <CardContent>
        {!userProfile || !userProfile.blockedUsers || userProfile.blockedUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
            <Users className="w-16 h-16 mb-4" />
            <p className="text-lg font-medium">No Blocked Users</p>
            <p className="text-sm">Your block list is currently empty.</p>
          </div>
        ) : (
          <ScrollArea className="h-[300px] pr-3">
            {blockedUsersDetails.length === 0 && !loadingBlocked && userProfile.blockedUsers.length > 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
                <ShieldAlert className="w-16 h-16 mb-4 text-destructive" />
                <p className="text-lg font-medium">Could not load details</p>
                <p className="text-sm">Some blocked user profiles might not be available.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {blockedUsersDetails.map(user => (
                  <li key={user.uid} className="flex items-center justify-between p-3 bg-muted/50 rounded-md shadow-sm">
                    <div className="flex items-center">
                      <Avatar className="h-10 w-10 mr-3">
                         <AvatarImage src={user.avatar || `https://placehold.co/40x40.png?text=${user.name.charAt(0)}`} alt={user.name} data-ai-hint="user avatar small" />
                        <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold text-sm">{user.name}</p>
                        <p className="text-xs text-muted-foreground">@{user.username}</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => handleUnblockUser(user.uid)} className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700 dark:text-green-400 dark:border-green-400 dark:hover:bg-green-900 dark:hover:text-green-300">
                      <UserCheck className="mr-1.5 h-4 w-4" /> Unblock
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
