"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { UserCheck, Loader2, ShieldOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth, type UserProfile } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { doc, getDoc, updateDoc, arrayRemove } from 'firebase/firestore';
import { UserAvatar } from '@/components/chat/UserAvatar';

export function BlockedUsersSettings() {
  const { userProfile, currentUser } = useAuth();
  const [blockedUsersDetails, setBlockedUsersDetails] = useState<UserProfile[]>([]);
  const [loadingBlocked, setLoadingBlocked] = useState(true);
  const [unblockingUid, setUnblockingUid] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchBlocked = async () => {
      if (userProfile?.blockedUsers && userProfile.blockedUsers.length > 0) {
        setLoadingBlocked(true);
        try {
          const docs = await Promise.all(
            userProfile.blockedUsers.map((uid) => getDoc(doc(db, 'users', uid)))
          );
          const users = docs
            .filter((snap) => snap.exists())
            .map((snap) => ({ uid: snap.id, ...snap.data() } as UserProfile));
          setBlockedUsersDetails(users);
        } catch (error) {
          console.error('Error fetching blocked users:', error);
          toast({
            title: 'Error',
            description: 'Could not load blocked users.',
            variant: 'destructive',
          });
        } finally {
          setLoadingBlocked(false);
        }
      } else {
        setBlockedUsersDetails([]);
        setLoadingBlocked(false);
      }
    };

    fetchBlocked();
  }, [userProfile, toast]);

  const handleUnblockUser = async (uid: string) => {
    if (!currentUser) return;
    setUnblockingUid(uid);
    const target = blockedUsersDetails.find((u) => u.uid === uid);
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        blockedUsers: arrayRemove(uid),
      });
      toast({
        title: 'User unblocked',
        description: `${target?.name || 'User'} can message you again.`,
      });
    } catch (error) {
      console.error('Error unblocking user:', error);
      toast({
        title: 'Error',
        description: 'Could not unblock user.',
        variant: 'destructive',
      });
    } finally {
      setUnblockingUid(null);
    }
  };

  return (
    <Card className="border-border/80 bg-card rounded-2xl shadow-sm">
      <CardHeader className="border-b border-border/60 pb-4">
        <CardTitle className="font-headline text-lg">Blocked users</CardTitle>
        <CardDescription>People you block cannot find or message you.</CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        {loadingBlocked ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : blockedUsersDetails.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="h-12 w-12 rounded-2xl bg-secondary flex items-center justify-center mb-3">
              <ShieldOff className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">No blocked users</p>
            <p className="text-xs text-muted-foreground mt-1">
              Your block list is currently empty.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {blockedUsersDetails.map((user) => (
              <li
                key={user.uid}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-background/60 border border-border/70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar
                    name={user.name}
                    avatar={user.avatar}
                    seed={user.uid}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">@{user.username}</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={unblockingUid === user.uid}
                  onClick={() => handleUnblockUser(user.uid)}
                  className="rounded-lg shrink-0 text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-500"
                >
                  {unblockingUid === user.uid ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <UserCheck className="mr-1.5 h-3.5 w-3.5" />
                      Unblock
                    </>
                  )}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
