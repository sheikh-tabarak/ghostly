"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Home, MessageSquareText, Search, Users, Settings, LogOut, Menu, X, UserCircle, ChevronDown, ChevronRight } from 'lucide-react';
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

interface User {
  name: string;
  username: string;
  avatar?: string;
  status?: 'online' | 'offline' | 'away';
}

interface Friend extends User {
  id: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
}

const mockFriends: Friend[] = [
  { id: '1', name: 'Alice Wonderland', username: 'alice_w', avatar: 'https://placehold.co/40x40.png?text=AW', status: 'online', lastMessage: 'Hey, how are you?', lastMessageTime: '10:30 AM', unreadCount: 2 },
  { id: '2', name: 'Bob The Builder', username: 'bob_b', avatar: 'https://placehold.co/40x40.png?text=BB', status: 'offline', lastMessage: 'See you later!', lastMessageTime: 'Yesterday' },
  { id: '3', name: 'Charlie Brown', username: 'charlie_b', avatar: 'https://placehold.co/40x40.png?text=CB', status: 'away', lastMessage: 'Okay, sounds good.', lastMessageTime: 'Mon' },
  { id: '4', name: 'Diana Prince', username: 'diana_p', avatar: 'https://placehold.co/40x40.png?text=DP', status: 'online', lastMessage: 'Can you send me the file?', lastMessageTime: '9:15 AM' },
];

interface AppShellProps {
  children: React.ReactNode;
  activeChatUser?: Friend | null;
  onSelectChat?: (friend: Friend) => void;
}

export function AppShell({ children, activeChatUser, onSelectChat }: AppShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const storedUser = localStorage.getItem("whispernet-user");
    if (storedUser) {
      setCurrentUser(JSON.parse(storedUser));
    } else {
      // router.push('/login'); // Redirect if no user
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("whispernet-user");
    setCurrentUser(null);
    toast({ title: "Logged Out", description: "You have been successfully logged out." });
    router.push('/login');
  };

  const filteredFriends = mockFriends.filter(friend =>
    friend.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    friend.username.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  if (!currentUser) {
    // Optionally show a loading spinner or redirect immediately
    // For now, to avoid hydration issues with immediate redirect in useEffect,
    // we can return null or a loading indicator.
    // However, since this is a layout component, it's better to handle auth guarding at page level.
    // return <div className="flex items-center justify-center min-h-screen">Loading user...</div>;
  }


  return (
    <div className="flex h-screen bg-background text-foreground">
      {/* Sidebar */}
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

        {isSidebarOpen && currentUser && (
          <div className="p-4 border-b border-sidebar-border">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start h-auto py-2 px-3">
                  <Avatar className="h-10 w-10 mr-3">
                    <AvatarImage src={currentUser.avatar || `https://placehold.co/40x40.png?text=${currentUser.name.charAt(0)}`} alt={currentUser.name} data-ai-hint="profile avatar" />
                    <AvatarFallback>{currentUser.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="text-left">
                    <p className="font-semibold text-sm">{currentUser.name}</p>
                    <p className="text-xs text-muted-foreground">@{currentUser.username}</p>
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
                placeholder="Search friends..."
                className="pl-10 bg-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        )}

        <ScrollArea className="flex-1">
          <nav className={cn("py-2", isSidebarOpen ? "px-4" : "px-0 md:px-2")}>
            {filteredFriends.map((friend) => (
              <Button
                key={friend.id}
                variant={activeChatUser?.id === friend.id ? "secondary" : "ghost"}
                className={cn("w-full justify-start mb-1 h-auto py-2", isSidebarOpen ? "px-3" : "md:px-0 md:justify-center md:h-12")}
                onClick={() => onSelectChat && onSelectChat(friend)}
                title={friend.name}
              >
                <Avatar className={cn("h-8 w-8", isSidebarOpen ? "mr-3" : "md:mx-auto")}>
                  <AvatarImage src={friend.avatar} alt={friend.name} data-ai-hint="friend avatar" />
                  <AvatarFallback>{friend.name.charAt(0)}</AvatarFallback>
                </Avatar>
                {isSidebarOpen && (
                  <div className="text-left flex-1 overflow-hidden">
                    <p className="font-medium text-sm truncate">{friend.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{friend.lastMessage || `@{friend.username}`}</p>
                  </div>
                )}
                {isSidebarOpen && friend.unreadCount && friend.unreadCount > 0 && (
                  <span className="ml-auto text-xs bg-primary text-primary-foreground rounded-full px-2 py-0.5">
                    {friend.unreadCount}
                  </span>
                )}
              </Button>
            ))}
            {!isSidebarOpen && (
              <div className="flex flex-col items-center mt-4 space-y-2">
                 <Link href="/settings" passHref legacyBehavior>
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

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile header bar */}
        <header className="md:hidden flex items-center justify-between p-4 border-b bg-card">
            <Button variant="ghost" size="icon" onClick={toggleSidebar} className="md:hidden">
              <Menu className="h-6 w-6" />
            </Button>
            <h1 className="font-headline text-xl font-bold text-primary">
              {activeChatUser ? activeChatUser.name : "WhisperNet"}
            </h1>
            <UserCircle className="h-6 w-6 text-muted-foreground" /> {/* Placeholder for current user avatar/menu */}
        </header>
        {children}
      </div>
    </div>
  );
}
