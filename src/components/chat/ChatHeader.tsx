
"use client";

import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MoreVertical, UserX, UserCheck, ShieldAlert, MessageCircle } from 'lucide-react';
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
  currentUserProfile: UserProfile | null; 
}

export function ChatHeader({ selectedChat, currentUserProfile }: ChatHeaderProps) {
  const { toast } = useToast();

  if (!selectedChat || !currentUserProfile) {
    return (
      <div className="p-4 border-b border-border/50 bg-card/80 backdrop-blur-lg flex items-center justify-between h-[73px] shadow-md">
        <p className="font-semibold text-lg font-headline text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Select a chat</p>
      </div>
    );
  }

  const otherParticipantUid = selectedChat.participants.find(uid => uid !== currentUserProfile.uid);
  const otherParticipantInfo = otherParticipantUid ? selectedChat.participantInfo[otherParticipantUid] : null;
  const isTyping = otherParticipantUid && selectedChat.typingStatus && selectedChat.typingStatus[otherParticipantUid];


  if (!otherParticipantInfo) {
     return (
      <div className="p-4 border-b border-border/50 bg-card/80 backdrop-blur-lg flex items-center justify-between h-[73px] shadow-md">
        <p className="font-semibold text-lg font-headline text-muted-foreground">Loading chat...</p>
      </div>
    );
  }
  
  const isBlockedByCurrentUser = currentUserProfile.blockedUsers?.includes(otherParticipantUid || "");

  const handleBlockToggle = async () => {
    if (!otherParticipantUid || !currentUserProfile) return;

    const userDocRef = doc(db, "users", currentUserProfile.uid);

    try {
      if (isBlockedByCurrentUser) {
        await updateDoc(userDocRef, {
          blockedUsers: arrayRemove(otherParticipantUid)
        });
        toast({ title: `${otherParticipantInfo.name} unblocked`, description: `You can now message ${otherParticipantInfo.name}.`});
      } else {
        await updateDoc(userDocRef, {
          blockedUsers: arrayUnion(otherParticipantUid)
        });
        toast({ title: `${otherParticipantInfo.name} blocked`, description: `You will no longer send or receive messages from ${otherParticipantInfo.name}.`, variant: "destructive" });
      }
    } catch (error) {
      console.error("Error toggling block status:", error);
      toast({ title: "Error", description: "Could not update block status. Please try again.", variant: "destructive"});
    }
  };

  return (
    <div className="p-4 border-b border-border/50 bg-card/80 backdrop-blur-lg flex items-center justify-between shadow-md">
      <div className="flex items-center">
        <Avatar className="h-10 w-10 mr-3 border-2 border-primary/30">
          <AvatarImage src={otherParticipantInfo.avatar || `https://placehold.co/40x40.png?text=${otherParticipantInfo.name.charAt(0)}`} alt={otherParticipantInfo.name} data-ai-hint="user avatar" />
          <AvatarFallback>{otherParticipantInfo.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div>
          <h2 className="font-semibold text-lg font-headline text-foreground">{otherParticipantInfo.name}</h2>
          <div className="flex items-center">
            {isTyping ? (
                <p className="text-xs text-primary animate-pulse">typing...</p>
            ) : (
                <p className="text-xs text-muted-foreground">
                @{otherParticipantInfo.username}
                </p>
            )}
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
            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-popover/90 backdrop-blur-md border-border/50 shadow-xl">
            <DropdownMenuItem 
              onClick={handleBlockToggle} 
              className={isBlockedByCurrentUser ? "text-green-400 focus:text-green-300 hover:!bg-green-500/20 focus:!bg-green-500/20" : "text-destructive focus:text-destructive-foreground hover:!bg-destructive/20 focus:!bg-destructive/20"}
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

    