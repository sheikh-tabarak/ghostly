
"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Home, MessageSquareText, Search, Users, Settings, LogOut, Menu, X, UserCircle, ChevronDown, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useAuth, UserProfile } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, orderBy, Timestamp } from 'firebase/firestore';
import type { Chat, ParticipantInfo } from '@/types/chat';


interface AppShellProps {
  children: React.ReactNode;
  selectedChat: Chat | null;
  onSelectChat: (chat: Chat) => void;
}

export function AppShell({ children, selectedChat, onSelectChat }: AppShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { currentUser, userProfile, loading: authLoading, logout } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [chatConversations, setChatConversations] = useState<Chat[]>([]);
  const [sidebarLoading, setSidebarLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push('/login');
    }
  }, [currentUser, authLoading, router]);

  useEffect(() => {
    if (currentUser) {
      setSidebarLoading(true);
      const chatsRef = collection(db, "chats");
      const q = query(
        chatsRef, 
        where("participants", "array-contains", currentUser.uid),
        orderBy("lastMessageTimestamp", "desc") // Assuming you want to sort by most recent
      );

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const convos: Chat[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          convos.push({
            id: doc.id,
            participants: data.participants,
            participantInfo: data.participantInfo,
            lastMessageText: data.lastMessageText,
            lastMessageTimestamp: data.lastMessageTimestamp,
            lastMessageSenderId: data.lastMessageSenderId,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          } as Chat);
        });
        setChatConversations(convos);
        setSidebarLoading(false);
      }, (error) => {
        console.error("Error fetching chat conversations: ", error);
        toast({ title: "Error", description: "Could not load chats.", variant: "destructive" });
        setSidebarLoading(false);
      });

      return () => unsubscribe();
    } else {
      setChatConversations([]);
      setSidebarLoading(false);
    }
  }, [currentUser, toast]);

  const handleLogout = async () => {
    await logout();
    toast({ title: "Logged Out", description: "You have been successfully logged out." });
    // router.push('/login') is handled by AuthContext or page-level checks
  };
  
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  // TODO: Implement actual search functionality against Firestore 'users' collection
  const filteredConversations = chatConversations.filter(convo => {
    if (!currentUser) return false;
    const otherParticipantUid = convo.participants.find(uid => uid !== currentUser.uid);
    if (!otherParticipantUid) return false;
    const otherParticipant = convo.participantInfo[otherParticipantUid];
    if (!otherParticipant) return false;

    return otherParticipant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           otherParticipant.username.toLowerCase().includes(searchTerm.toLowerCase());
  });


  if (authLoading || !userProfile) { // Still show main loader if auth context is loading
     return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const displayUser = userProfile;

  const getOtherParticipant = (chat: Chat): ParticipantInfo | null => {
    if (!currentUser) return null;
    const otherUid = chat.participants.find(uid => uid !== currentUser.uid);
    return otherUid ? chat.participantInfo[otherUid] : null;
  };
  
  const formatRelativeTime = (timestamp: Timestamp | undefined): string => {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    const now = new Date();
    const diffSeconds = Math.round((now.getTime() - date.getTime()) / 1000);
    const diffMinutes = Math.round(diffSeconds / 60);
    const diffHours = Math.round(diffMinutes / 60);
    const diffDays = Math.round(diffHours / 24);

    if (diffSeconds < 60) return `${diffSeconds}s ago`;
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return date.toLocaleDateString([], { weekday: 'short' });
    return date.toLocaleDateString();
};


  return (
    <div className="flex h-screen bg-background text-foreground">
      <aside className={cn(
        "bg-sidebar text-sidebar-foreground flex flex-col transition-all duration-300 ease-in-out fixed inset-y-0 left-0 z-30 md:static md:z-auto md:translate-x-0",
        isSidebarOpen ? "w-72" : "w-0 md:w-20",
        "overflow-hidden border-r border-sidebar-border shadow-lg"
      )}>
        <div className={cn("flex items-center justify-between p-4 border-b border-sidebar-border", isSidebarOpen ? "" : "md:justify-center")}>
          {isSidebarOpen && (
            <Link href="/chat" className="font-headline text-2xl font-bold text-primary">
              WhisperNet
            </Link>
          )}
           <Button variant="ghost" size="icon" onClick={toggleSidebar} className={cn("md:hidden", isSidebarOpen ? "" : "ml-auto")}>
            {isSidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={toggleSidebar} className={cn("hidden md:flex", isSidebarOpen ? "" : "mx-auto")}>
             {isSidebarOpen ? <ChevronLeft className="h-6 w-6" /> : <ChevronRight className="h-6 w-6" />}
          </Button>
        </div>

        {isSidebarOpen && displayUser && (
          <div className="p-4 border-b border-sidebar-border">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start h-auto py-2 px-3">
                  <Avatar className="h-10 w-10 mr-3">
                    <AvatarImage src={displayUser.avatar || `https://placehold.co/40x40.png?text=${displayUser.name.charAt(0)}`} alt={displayUser.name} data-ai-hint="profile avatar" />
                    <AvatarFallback>{displayUser.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="text-left">
                    <p className="font-semibold text-sm">{displayUser.name}</p>
                    <p className="text-xs text-muted-foreground">@{displayUser.username}</p>
                  </div>
                  <ChevronDown className="ml-auto h-4 w-4 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push('/settings')}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={handleLogout} className="text-destructive focus:text-destructive-foreground focus:bg-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        {isSidebarOpen && (
          <div className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search chats or users..."
                className="pl-10 bg-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        )}

        <ScrollArea className="flex-1">
          <nav className={cn("py-2", isSidebarOpen ? "px-4" : "px-0 md:px-2")}>
            {sidebarLoading ? (
              <div className="flex justify-center items-center h-32">
                <Loader2 className="h-6 w-6 animate-spin text-sidebar-primary" />
              </div>
            ) : filteredConversations.length > 0 ? (
              filteredConversations.map((chat) => {
                const otherParticipant = getOtherParticipant(chat);
                if (!otherParticipant) return null;
                return (
                  <Button
                    key={chat.id}
                    variant={selectedChat?.id === chat.id ? "secondary" : "ghost"}
                    className={cn("w-full justify-start mb-1 h-auto py-2", isSidebarOpen ? "px-3" : "md:px-0 md:justify-center md:h-12")}
                    onClick={() => onSelectChat(chat)}
                    title={otherParticipant.name}
                  >
                    <Avatar className={cn("h-8 w-8", isSidebarOpen ? "mr-3" : "md:mx-auto")}>
                      <AvatarImage src={otherParticipant.avatar || `https://placehold.co/32x32.png?text=${otherParticipant.name.charAt(0)}`} alt={otherParticipant.name} data-ai-hint="friend avatar" />
                      <AvatarFallback>{otherParticipant.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    {isSidebarOpen && (
                      <div className="text-left flex-1 overflow-hidden">
                        <p className="font-medium text-sm truncate">{otherParticipant.name}</p>
                        <div className="flex justify-between items-center">
                          <p className="text-xs text-muted-foreground truncate flex-grow w-0">
                            {chat.lastMessageSenderId === currentUser?.uid ? "You: " : ""}
                            {chat.lastMessageText || `@${otherParticipant.username}`}
                          </p>
                          <span className="text-xs text-muted-foreground/80 ml-2 shrink-0">
                            {formatRelativeTime(chat.lastMessageTimestamp)}
                          </span>
                        </div>
                      </div>
                    )}
                    {/* {isSidebarOpen && chat.unreadCount && chat.unreadCount[currentUser.uid] > 0 && (
                      <span className="ml-auto text-xs bg-primary text-primary-foreground rounded-full px-2 py-0.5">
                        {chat.unreadCount[currentUser.uid]}
                      </span>
                    )} */}
                  </Button>
                );
              })
            ) : (
              isSidebarOpen && !searchTerm && (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No active chats. <br/>Start a new conversation by searching for users.
                </div>
              )
            )}
            {isSidebarOpen && searchTerm && filteredConversations.length === 0 && (
                 <div className="p-4 text-center text-sm text-muted-foreground">
                    No chats found for &quot;{searchTerm}&quot;.
                 </div>
            )}


            {!isSidebarOpen && displayUser && (
              <div className="flex flex-col items-center mt-4 space-y-2">
                 <Link href="/settings">
                    <Button variant="ghost" size="icon" title="Settings">
                        <Settings className="h-5 w-5" />
                    </Button>
                 </Link>
                 <Button variant="ghost" size="icon" title="Logout" onClick={handleLogout} className="text-destructive hover:text-destructive-foreground hover:bg-destructive">
                    <LogOut className="h-5 w-5" />
                 </Button>
              </div>
            )}
          </nav>
        </ScrollArea>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="md:hidden flex items-center justify-between p-4 border-b bg-card">
            <Button variant="ghost" size="icon" onClick={toggleSidebar} className="md:hidden">
              <Menu className="h-6 w-6" />
            </Button>
            <h1 className="font-headline text-xl font-bold text-primary">
              {selectedChat && currentUser ? (getOtherParticipant(selectedChat)?.name || "Chat") : (displayUser ? "WhisperNet" : "")}
            </h1>
            {displayUser ? (
              <Avatar className="h-8 w-8">
                 <AvatarImage src={displayUser.avatar || `https://placehold.co/32x32.png?text=${displayUser.name.charAt(0)}`} alt={displayUser.name} />
                 <AvatarFallback>{displayUser.name.charAt(0)}</AvatarFallback>
              </Avatar>
            ) : (
              <UserCircle className="h-6 w-6 text-muted-foreground" />
            )}
        </header>
        {children}
      </div>
    </div>
  );
}
