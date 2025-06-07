"use client";

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { UserCheck, UserX, Users } from "lucide-react";
import { useToast } from '@/hooks/use-toast';

interface BlockedUser {
  id: string;
  name: string;
  username: string;
  avatar?: string;
}

// Mock data - in a real app, this would come from a store or API
const initialBlockedUsers: BlockedUser[] = [
  { id: '5', name: 'Eve Evil', username: 'eve_e', avatar: 'https://placehold.co/40x40.png?text=EE' },
  { id: '6', name: 'Malory Malicious', username: 'mal_m', avatar: 'https://placehold.co/40x40.png?text=MM' },
];

export function BlockedUsersSettings() {
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>(initialBlockedUsers);
  const { toast } = useToast();

  // In a real app, you'd fetch/manage this via context or API calls
  // useEffect(() => {
  //   // Fetch blocked users list
  // }, []);

  const handleUnblockUser = (userId: string) => {
    const userToUnblock = blockedUsers.find(u => u.id === userId);
    setBlockedUsers(prev => prev.filter(user => user.id !== userId));
    // Simulate API call
    console.log("Unblocked user:", userId);
    if (userToUnblock) {
      toast({ title: "User Unblocked", description: `${userToUnblock.name} has been unblocked.` });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Blocked Users</CardTitle>
        <CardDescription>Manage users you have blocked. They cannot find or message you.</CardDescription>
      </CardHeader>
      <CardContent>
        {blockedUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
            <Users className="w-16 h-16 mb-4" />
            <p className="text-lg font-medium">No Blocked Users</p>
            <p className="text-sm">Your block list is currently empty.</p>
          </div>
        ) : (
          <ScrollArea className="h-[300px]">
            <ul className="space-y-3">
              {blockedUsers.map(user => (
                <li key={user.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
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
                  <Button variant="outline" size="sm" onClick={() => handleUnblockUser(user.id)} className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700">
                    <UserCheck className="mr-1.5 h-4 w-4" /> Unblock
                  </Button>
                </li>
              ))}
            </ul>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
