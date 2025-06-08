
"use client";

import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MoreVertical, UserX, UserCheck, ShieldAlert } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from '@/hooks/use-toast';
import type { Chat } from '@/types/chat';
import type { UserProfile } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';

interface ChatHeaderProps {
  selectedChat: Chat | null;
  currentUserProfile: UserProfile | null; // Renamed from currentUser for clarity
}

export function ChatHeader({ selectedChat, currentUserProfile }: ChatHeaderProps) {
  const { toast } = useToast();

  if (!selectedChat || !currentUserProfile) {
    return (
      <div className="p-4 border-b bg-card flex items-center justify-between h-[73px] shadow-sm">
        <p className="font-semibold text-lg font-headline">Select a chat</p>
      </div>
    );
  }

  const otherParticipantUid = selectedChat.participants.find(uid => uid !== currentUserProfile.uid);
  const otherParticipantInfo = otherParticipantUid ? selectedChat.participantInfo[otherParticipantUid] : null;

  if (!otherParticipantInfo) {
     return (
      <div className="p-4 border-b bg-card flex items-center justify-between h-[73px] shadow-sm">
        <p className="font-semibold text-lg font-headline">Loading chat...</p>
      </div>
    );
  }
  
  const isBlockedByCurrentUser = currentUserProfile.blockedUsers?.includes(otherParticipantUid || "");

  const handleBlockToggle = async () => {
    if (!otherParticipantUid || !currentUserProfile) return;

    const userDocRef = doc(db, "users", currentUserProfile.uid);

    try {
      if (isBlockedByCurrentUser) {
        // Unblock user
        await updateDoc(userDocRef, {
          blockedUsers: arrayRemove(otherParticipantUid)
        });
        toast({ title: `${otherParticipantInfo.name} unblocked`, description: `You can now message ${otherParticipantInfo.name}.`});
      } else {
        // Block user
        await updateDoc(userDocRef, {
          blockedUsers: arrayUnion(otherParticipantUid)
        });
        toast({ title: `${otherParticipantInfo.name} blocked`, description: `You will no longer send or receive messages from ${otherParticipantInfo.name}.`, variant: "destructive" });
      }
      // AuthContext onSnapshot will update the userProfile, triggering re-renders
    } catch (error) {
      console.error("Error toggling block status:", error);
      toast({ title: "Error", description: "Could not update block status. Please try again.", variant: "destructive"});
    }
  };

  return (
    <div className="p-4 border-b bg-card flex items-center justify-between shadow-sm">
      <div className="flex items-center">
        <Avatar className="h-10 w-10 mr-3">
          <AvatarImage src={otherParticipantInfo.avatar || `https://placehold.co/40x40.png?text=${otherParticipantInfo.name.charAt(0)}`} alt={otherParticipantInfo.name} data-ai-hint="user avatar" />
          <AvatarFallback>{otherParticipantInfo.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div>
          <h2 className="font-semibold text-lg font-headline">{otherParticipantInfo.name}</h2>
          <div className="flex items-center">
            <p className="text-xs text-muted-foreground">
              @{otherParticipantInfo.username}
            </p>
            {isBlockedByCurrentUser && (
              <span className="ml-2 text-xs text-destructive-foreground bg-destructive px-1.5 py-0.5 rounded-sm flex items-center">
                <ShieldAlert className="h-3 w-3 mr-1" /> Blocked
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {/* <DropdownMenuItem>View Profile</DropdownMenuItem>
            <DropdownMenuSeparator /> */}
            <DropdownMenuItem 
              onClick={handleBlockToggle} 
              className={isBlockedByCurrentUser ? "text-green-600 focus:text-green-700 dark:text-green-400 dark:focus:text-green-300" : "text-destructive focus:text-destructive-foreground focus:bg-destructive"}
            >
              {isBlockedByCurrentUser ? <UserCheck className="mr-2 h-4 w-4" /> : <UserX className="mr-2 h-4 w-4" />}
              <span>{isBlockedByCurrentUser ? 'Unblock User' : 'Block User'}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
