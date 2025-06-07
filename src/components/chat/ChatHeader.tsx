
"use client";

import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
// import { Button } from '@/components/ui/button';
// import { MoreVertical, UserX, UserCheck } from 'lucide-react'; // Phone, Video removed
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuSeparator,
//   DropdownMenuTrigger,
// } from "@/components/ui/dropdown-menu";
// import { useToast } from '@/hooks/use-toast';
import type { Chat } from '@/types/chat';
import type { UserProfile } from '@/contexts/AuthContext';

interface ChatHeaderProps {
  selectedChat: Chat | null;
  currentUser: UserProfile | null;
  // onBlockUser?: (userId: string) => void; // Simplified for now
  // onUnblockUser?: (userId: string) => void; // Simplified for now
  // isBlocked?: boolean; // Simplified for now
}

export function ChatHeader({ selectedChat, currentUser }: ChatHeaderProps) {
  // const { toast } = useToast();

  if (!selectedChat || !currentUser) {
    return (
      <div className="p-4 border-b bg-card flex items-center justify-between h-[73px] shadow-sm">
        <p className="font-semibold text-lg font-headline">Select a chat</p>
      </div>
    );
  }

  const otherParticipantUid = selectedChat.participants.find(uid => uid !== currentUser.uid);
  const otherParticipantInfo = otherParticipantUid ? selectedChat.participantInfo[otherParticipantUid] : null;

  if (!otherParticipantInfo) {
     return (
      <div className="p-4 border-b bg-card flex items-center justify-between h-[73px] shadow-sm">
        <p className="font-semibold text-lg font-headline">Loading chat...</p>
      </div>
    );
  }
  
  // const handleBlockToggle = () => {
  //   if (!otherParticipantUid) return;
  //   if (isBlocked) {
  //     onUnblockUser?.(otherParticipantUid);
  //     toast({ title: `${otherParticipantInfo.name} unblocked`, description: `You can now message ${otherParticipantInfo.name}.`});
  //   } else {
  //     onBlockUser?.(otherParticipantUid);
  //     toast({ title: `${otherParticipantInfo.name} blocked`, description: `You will no longer receive messages from ${otherParticipantInfo.name}.`, variant: "destructive" });
  //   }
  // };

  return (
    <div className="p-4 border-b bg-card flex items-center justify-between shadow-sm">
      <div className="flex items-center">
        <Avatar className="h-10 w-10 mr-3">
          <AvatarImage src={otherParticipantInfo.avatar || `https://placehold.co/40x40.png?text=${otherParticipantInfo.name.charAt(0)}`} alt={otherParticipantInfo.name} data-ai-hint="user avatar" />
          <AvatarFallback>{otherParticipantInfo.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div>
          <h2 className="font-semibold text-lg font-headline">{otherParticipantInfo.name}</h2>
          <p className="text-xs text-muted-foreground">
            @{otherParticipantInfo.username}
            {/* Status display can be added later if presence is implemented */}
            {/* {otherParticipantInfo.status === 'online' ? (
              <span className="text-green-500 ml-2">Online</span>
            ) : (
              <span className="text-gray-400 ml-2">Offline</span>
            )} */}
          </p>
        </div>
      </div>
      {/* <div className="flex items-center space-x-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>View Profile</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleBlockToggle} className={isBlocked ? "text-green-600 focus:text-green-700" : "text-destructive focus:text-destructive-foreground focus:bg-destructive"}>
              {isBlocked ? <UserCheck className="mr-2 h-4 w-4" /> : <UserX className="mr-2 h-4 w-4" />}
              <span>{isBlocked ? 'Unblock User' : 'Block User'}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div> */}
    </div>
  );
}
