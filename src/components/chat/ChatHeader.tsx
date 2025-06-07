"use client";

import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MoreVertical, Phone, Video, UserX, UserCheck } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from '@/hooks/use-toast';

interface User {
  name: string;
  username: string;
  avatar?: string;
  status?: 'online' | 'offline' | 'away';
}

interface Friend extends User {
  id: string;
}

interface ChatHeaderProps {
  user: Friend | null;
  onBlockUser?: (userId: string) => void;
  onUnblockUser?: (userId: string) => void;
  isBlocked?: boolean;
}

export function ChatHeader({ user, onBlockUser, onUnblockUser, isBlocked }: ChatHeaderProps) {
  const { toast } = useToast();

  if (!user) {
    return (
      <div className="p-4 border-b bg-card flex items-center justify-between h-[73px]">
        <p className="font-semibold text-lg font-headline">Select a chat</p>
      </div>
    );
  }
  
  const handleBlockToggle = () => {
    if (isBlocked) {
      onUnblockUser?.(user.id);
      toast({ title: `${user.name} unblocked`, description: `You can now message ${user.name}.`});
    } else {
      onBlockUser?.(user.id);
      toast({ title: `${user.name} blocked`, description: `You will no longer receive messages from ${user.name}.`, variant: "destructive" });
    }
  };

  return (
    <div className="p-4 border-b bg-card flex items-center justify-between shadow-sm">
      <div className="flex items-center">
        <Avatar className="h-10 w-10 mr-3">
          <AvatarImage src={user.avatar || `https://placehold.co/40x40.png?text=${user.name.charAt(0)}`} alt={user.name} data-ai-hint="user avatar" />
          <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div>
          <h2 className="font-semibold text-lg font-headline">{user.name}</h2>
          <p className="text-xs text-muted-foreground">
            {user.status === 'online' ? (
              <span className="text-green-500">Online</span>
            ) : user.status === 'away' ? (
              <span className="text-yellow-500">Away</span>
            ) : (
              'Offline'
            )}
          </p>
        </div>
      </div>
      <div className="flex items-center space-x-2">
        {/* Optional: Call buttons, disabled for MVP
        <Button variant="ghost" size="icon" disabled>
          <Phone className="h-5 w-5" />
        </Button>
        <Button variant="ghost" size="icon" disabled>
          <Video className="h-5 w-5" />
        </Button>
        */}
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
      </div>
    </div>
  );
}
