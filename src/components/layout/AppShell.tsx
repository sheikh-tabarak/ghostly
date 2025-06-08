
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Home, MessageSquareText, Search, Users, Settings, LogOut, Menu, X, UserCircle, ChevronDown, ChevronLeft, ChevronRight, Loader2, ShieldCheck, MessageCircle, ListFilter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
  Timestamp,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  limit,
  getDocs,
  FieldValue,
  updateDoc,
} from 'firebase/firestore';
import type { Chat, ParticipantInfo } from '@/types/chat';


interface AppShellProps {
  children: React.ReactNode;
  selectedChat?: Chat | null;
  onSelectChat?: (chat: Chat) => void;
}

type ChatViewFilter = 'active' | 'blocked' | 'all';

export function AppShell({ children, selectedChat, onSelectChat }: AppShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { currentUser, userProfile, loading: authLoading, logout } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [chatConversations, setChatConversations] = useState<Chat[]>([]);
  const [sidebarLoading, setSidebarLoading] = useState(true);
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [chatViewFilter, setChatViewFilter] = useState<ChatViewFilter>('active');
  const router = useRouter();
  const { toast } = useToast();

  const getOtherParticipant = useMemo(() => (chat: Chat): ParticipantInfo | null => {
    if (!currentUser) return null;
    const otherUid = chat.participants.find(uid => uid !== currentUser.uid);
    return otherUid ? chat.participantInfo[otherUid] : null;
  }, [currentUser]);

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
        orderBy("lastMessageTimestamp", "desc")
      );

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const convos: Chat[] = [];
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const otherParticipantUid = data.participants.find((uid: string) => uid !== currentUser.uid);
          // Ensure participantInfo for the other user exists and is not null/undefined
          if (data.participantInfo && otherParticipantUid && data.participantInfo[otherParticipantUid]) {
            convos.push({
              id: docSnap.id,
              participants: data.participants,
              participantInfo: data.participantInfo,
              lastMessageText: data.lastMessageText,
              lastMessageTimestamp: data.lastMessageTimestamp,
              lastMessageSenderId: data.lastMessageSenderId,
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            } as Chat);
          } else {
             // This can happen if a chat was created but one participant's info wasn't fully populated
             // Or if a user account involved in the chat was deleted.
            console.warn(`Chat document ${docSnap.id} missing complete participantInfo for participant: ${otherParticipantUid}. Chat participants: ${data.participants.join(', ')}`);
          }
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

  useEffect(() => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    if (!currentUser || !userProfile) {
      setIsSearching(false);
      return;
    }

    const performSearch = async () => {
      setIsSearching(true);
      try {
        const usersRef = collection(db, "users");
        const q = query(
          usersRef,
          where("username", ">=", searchTerm.toLowerCase()),
          where("username", "<=", searchTerm.toLowerCase() + "\uf8ff"),
          limit(10)
        );
        const querySnapshot = await getDocs(q);
        const users: UserProfile[] = [];
        querySnapshot.forEach((docSnap) => {
          if (docSnap.id !== currentUser.uid && !userProfile.blockedUsers?.includes(docSnap.id)) { 
            users.push({ uid: docSnap.id, ...docSnap.data() } as UserProfile);
          }
        });
        setSearchResults(users);
      } catch (error) {
        console.error("Error searching users:", error);
        toast({ title: "Search Error", description: "Could not perform user search.", variant: "destructive" });
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    };

    const debounceTimer = setTimeout(() => {
      performSearch();
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, currentUser, userProfile, toast]);

  useEffect(() => {
    if (selectedChat && currentUser && userProfile && onSelectChat) {
      const currentParticipantInfo = selectedChat.participantInfo[currentUser.uid];
      if (currentParticipantInfo && (currentParticipantInfo.unreadCount ?? 0) > 0) {
        const chatDocRef = doc(db, "chats", selectedChat.id);
        updateDoc(chatDocRef, {
          [`participantInfo.${currentUser.uid}.unreadCount`]: 0,
        }).catch(error => {
          console.error("Error resetting unread count:", error);
        });
      }
    }
  }, [selectedChat, currentUser, userProfile, onSelectChat]);


  const handleLogout = async () => {
    await logout();
    toast({ title: "Logged Out", description: "You have been successfully logged out." });
  };

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const displayedConversations = useMemo(() => {
    let convos = chatConversations;

    if (userProfile) {
      if (chatViewFilter === 'active') {
        convos = convos.filter(chat => {
          const otherUid = chat.participants.find(uid => uid !== currentUser?.uid);
          return otherUid ? !userProfile.blockedUsers?.includes(otherUid) : true;
        });
      } else if (chatViewFilter === 'blocked') {
        convos = convos.filter(chat => {
          const otherUid = chat.participants.find(uid => uid !== currentUser?.uid);
          return otherUid ? userProfile.blockedUsers?.includes(otherUid) : false;
        });
      }
    }
    // 'all' filter shows all original conversations (already filtered by participant)

    if (!searchTerm.trim()) return convos;

    return convos.filter(convo => {
      const otherParticipant = getOtherParticipant(convo);
      if (!otherParticipant) return false; // Should not happen if participantInfo is guaranteed
      return otherParticipant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
             otherParticipant.username.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [chatConversations, userProfile, chatViewFilter, searchTerm, currentUser, getOtherParticipant]);


  const handleStartChat = async (targetUser: UserProfile) => {
    if (!currentUser || !userProfile) {
      toast({ title: "Error", description: "Current user not found.", variant: "destructive" });
      return;
    }
    if (currentUser.uid === targetUser.uid) {
      return;
    }
    if (userProfile.blockedUsers?.includes(targetUser.uid)) {
      toast({ title: "Blocked", description: `You cannot start a chat with ${targetUser.name} as they are blocked.`, variant: "destructive" });
      return;
    }

    const chatId = [currentUser.uid, targetUser.uid].sort().join('_');
    const chatDocRef = doc(db, "chats", chatId);

    try {
      const chatSnap = await getDoc(chatDocRef);

      let chatToSelect: Chat;

      if (chatSnap.exists()) {
        const existingChatData = chatSnap.data();
        chatToSelect = {
          id: chatSnap.id,
          participants: existingChatData.participants,
          participantInfo: existingChatData.participantInfo,
          lastMessageText: existingChatData.lastMessageText,
          lastMessageTimestamp: existingChatData.lastMessageTimestamp,
          lastMessageSenderId: existingChatData.lastMessageSenderId,
          createdAt: existingChatData.createdAt,
          updatedAt: existingChatData.updatedAt,
        };
      } else {
        const now = serverTimestamp();
        const newChatData = {
          participants: [currentUser.uid, targetUser.uid].sort(),
          participantInfo: {
            [currentUser.uid]: {
              name: userProfile.name,
              username: userProfile.username,
              avatar: userProfile.avatar || '',
              unreadCount: 0,
            },
            [targetUser.uid]: {
              name: targetUser.name,
              username: targetUser.username,
              avatar: targetUser.avatar || '',
              unreadCount: 0, // New chat, other user has 0 unread initially from current user's perspective
            },
          },
          lastMessageText: '',
          lastMessageTimestamp: now,
          lastMessageSenderId: '',
          createdAt: now,
          updatedAt: now,
        };

        await setDoc(chatDocRef, newChatData);

        chatToSelect = {
          id: chatId,
          participants: newChatData.participants,
          participantInfo: newChatData.participantInfo,
          lastMessageText: newChatData.lastMessageText,
          lastMessageTimestamp: Timestamp.now(), 
          lastMessageSenderId: newChatData.lastMessageSenderId,
          createdAt: Timestamp.now(), 
          updatedAt: Timestamp.now(), 
        };
        toast({ title: "Chat Started", description: `You can now message ${targetUser.name}.` });
      }
      
      if (onSelectChat) {
        onSelectChat(chatToSelect);
      } else { // If on a page like /settings, clicking a search result might navigate
        router.push('/chat'); // Could pass chatId as query param if needed for auto-selection on chat page
      }
      setSearchTerm('');
      setSearchResults([]);
    } catch (error) {
      console.error("Error starting chat:", error);
      toast({ title: "Chat Error", description: "Could not start or find the chat.", variant: "destructive" });
    }
  };


  if (authLoading || !userProfile && currentUser) {
     return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const displayUser = userProfile;

  const formatRelativeTime = (timestamp: Timestamp | FieldValue | undefined | null): string => {
    if (!timestamp) return '';
    let date: Date | null = null;
    if (timestamp instanceof Timestamp) { date = timestamp.toDate(); } 
    else if (timestamp instanceof Date) { date = timestamp; }
    if (!date) return 'sending...';

    const now = new Date();
    const diffSeconds = Math.round((now.getTime() - date.getTime()) / 1000);
    if (diffSeconds < 5) return 'now';
    if (diffSeconds < 60) return `${diffSeconds}s`;
    const diffMinutes = Math.round(diffSeconds / 60);
    if (diffMinutes < 60) return `${diffMinutes}m`;
    const diffHours = Math.round(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h`;
    if (diffHours < 48) return 'Yesterday';
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };


  return (
    <div className="flex h-screen bg-sidebar-background text-sidebar-foreground">
      <aside className={cn(
        "bg-card text-card-foreground flex flex-col transition-all duration-300 ease-in-out fixed inset-y-0 left-0 z-30 md:static md:z-auto md:translate-x-0",
        isSidebarOpen ? "w-72" : "w-0 md:w-20",
        "overflow-hidden border-r border-border shadow-lg"
      )}>
        <div className={cn("flex items-center justify-between p-4 border-b border-border", isSidebarOpen ? "" : "md:justify-center")}>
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
          <div className="p-4 border-b border-border">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start h-auto py-2 px-3">
                  <Avatar className="h-10 w-10 mr-3">
                    <AvatarImage src={displayUser.avatar || `https://placehold.co/40x40.png?text=${displayUser.name.charAt(0)}`} alt={displayUser.name} data-ai-hint="profile avatar"/>
                    <AvatarFallback>{displayUser.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="text-left">
                    <p className="font-semibold text-sm">{displayUser.name}</p>
                    <p className="text-xs text-muted-foreground">@{displayUser.username}</p>
                  </div>
                  <ChevronDown className="ml-auto h-4 w-4 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56 bg-card text-card-foreground border-border">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-border"/>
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
          <div className="p-4 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search users or chats..."
                className="pl-10 bg-input text-foreground border-border"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Tabs
              value={chatViewFilter}
              onValueChange={(value) => setChatViewFilter(value as ChatViewFilter)}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3 h-9">
                <TabsTrigger value="active" className="text-xs px-2 py-1 h-full">
                  <MessageCircle className="mr-1.5 h-3.5 w-3.5"/> Chats
                </TabsTrigger>
                <TabsTrigger value="blocked" className="text-xs px-2 py-1 h-full">
                  <ShieldCheck className="mr-1.5 h-3.5 w-3.5"/> Blocked
                </TabsTrigger>
                <TabsTrigger value="all" className="text-xs px-2 py-1 h-full">
                  <ListFilter className="mr-1.5 h-3.5 w-3.5"/> All
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        )}

        <ScrollArea className="flex-1">
          <nav className={cn("py-2", isSidebarOpen ? "px-4" : "px-0 md:px-2")}>
            {isSearching && (
              <div className="flex justify-center items-center h-32">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            )}

            {!isSearching && searchTerm && searchResults.length > 0 && (
              <div className="pt-2">
                <p className={cn("text-xs font-medium text-muted-foreground mb-1", isSidebarOpen ? "px-1" : "text-center")}>Users</p>
                {searchResults.map((user) => (
                  <Button
                    key={user.uid}
                    variant="ghost"
                    className={cn("w-full justify-start mb-1 h-auto py-2 text-card-foreground hover:bg-muted", isSidebarOpen ? "px-3" : "md:px-0 md:justify-center md:h-12")}
                    onClick={() => handleStartChat(user)}
                    title={`Chat with ${user.name}`}
                  >
                    <Avatar className={cn("h-8 w-8", isSidebarOpen ? "mr-3" : "md:mx-auto")}>
                      <AvatarImage src={user.avatar || `https://placehold.co/32x32.png?text=${user.name.charAt(0)}`} alt={user.name} data-ai-hint="user avatar search"/>
                      <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    {isSidebarOpen && (
                      <div className="text-left flex-1 overflow-hidden">
                        <p className="font-medium text-sm truncate">{user.name}</p>
                        <p className="text-xs text-muted-foreground truncate">@{user.username}</p>
                      </div>
                    )}
                  </Button>
                ))}
                <Separator className="my-3 bg-border" />
              </div>
            )}

            {!isSearching && searchTerm && searchResults.length === 0 && (
                 <div className="p-4 text-center text-sm text-muted-foreground">
                    No users found for &quot;{searchTerm}&quot;.
                 </div>
            )}

            {sidebarLoading && !searchTerm && displayedConversations.length === 0 ? (
              <div className="flex justify-center items-center h-32">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : displayedConversations.length > 0 ? (
              displayedConversations.map((chat) => {
                const otherParticipant = getOtherParticipant(chat);
                // It's possible otherParticipant is null if chat data is inconsistent or user deleted
                if (!otherParticipant) return null; 

                const unreadCountForCurrentUser = currentUser ? chat.participantInfo[currentUser.uid]?.unreadCount ?? 0 : 0;
                const isCurrentChatSelected = selectedChat?.id === chat.id;
                
                return (
                  <Button
                    key={chat.id}
                    variant={isCurrentChatSelected ? "secondary" : "ghost"}
                    className={cn(
                        "w-full justify-start mb-1 h-auto py-2 text-card-foreground hover:bg-muted",
                        isSidebarOpen ? "px-3" : "md:px-0 md:justify-center md:h-12",
                         unreadCountForCurrentUser > 0 && !isCurrentChatSelected ? "bg-primary/10 hover:bg-primary/20" : ""
                    )}
                    onClick={() => onSelectChat?.(chat)}
                    title={otherParticipant.name}
                  >
                    <Avatar className={cn("h-8 w-8", isSidebarOpen ? "mr-3" : "md:mx-auto")}>
                      <AvatarImage src={otherParticipant.avatar || `https://placehold.co/32x32.png?text=${otherParticipant.name.charAt(0)}`} alt={otherParticipant.name} data-ai-hint="friend avatar"/>
                      <AvatarFallback>{otherParticipant.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    {isSidebarOpen && (
                      <div className="text-left flex-1 overflow-hidden">
                        <p className={cn("text-sm truncate", unreadCountForCurrentUser > 0 && !isCurrentChatSelected ? "font-bold text-primary" : "font-medium")}>
                            {otherParticipant.name}
                        </p>
                        <div className="flex justify-between items-center">
                          <p className="text-xs text-muted-foreground truncate flex-grow w-0">
                            {chat.lastMessageSenderId === currentUser?.uid ? "You: " : ""}
                            {chat.lastMessageText || `@${otherParticipant.username}`}
                          </p>
                          {unreadCountForCurrentUser > 0 && !isCurrentChatSelected && (
                            <span className="ml-2 shrink-0 bg-primary text-primary-foreground text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">
                              {unreadCountForCurrentUser > 9 ? '9+' : unreadCountForCurrentUser}
                            </span>
                          )}
                           {!isCurrentChatSelected && (
                            <span className="text-xs text-muted-foreground/80 ml-2 shrink-0">
                                {formatRelativeTime(chat.lastMessageTimestamp)}
                            </span>
                           )}
                        </div>
                      </div>
                    )}
                  </Button>
                );
              })
            ) : (
              isSidebarOpen && !sidebarLoading && (
                 <div className="p-4 text-center text-sm text-muted-foreground">
                  {chatViewFilter === 'active' && "No active chats. Search for users to start a conversation!"}
                  {chatViewFilter === 'blocked' && "You haven't blocked any chats."}
                  {chatViewFilter === 'all' && "No chats found. Start a new conversation!"}
                </div>
              )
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

      <div className="flex-1 flex flex-col overflow-hidden bg-background">
        <header className="md:hidden flex items-center justify-between p-4 border-b bg-card border-border">
            <Button variant="ghost" size="icon" onClick={toggleSidebar} className="md:hidden text-foreground">
              <Menu className="h-6 w-6" />
            </Button>
            <h1 className="font-headline text-xl font-bold text-primary">
              {selectedChat && currentUser && displayUser && onSelectChat ? (getOtherParticipant(selectedChat)?.name || "Chat") : (displayUser ? "WhisperNet" : "")}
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
