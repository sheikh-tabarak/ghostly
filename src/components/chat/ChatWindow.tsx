
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChatHeader } from './ChatHeader';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { MessageSquareText, Loader2 } from 'lucide-react';
import type { ChatMessage, Chat } from '@/types/chat';
import type { UserProfile } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, doc, updateDoc, Timestamp, FieldValue, increment, getDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

interface ChatWindowProps {
  currentUser: UserProfile | null;
  selectedChat: Chat | null;
}

export function ChatWindow({ currentUser, selectedChat }: ChatWindowProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [isBlockedByOtherUser, setIsBlockedByOtherUser] = useState(false);
  const [loadingOtherUserBlockStatus, setLoadingOtherUserBlockStatus] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (selectedChat && currentUser) {
      setLoadingMessages(true);
      setLoadingOtherUserBlockStatus(true);

      const messagesRef = collection(db, "chats", selectedChat.id, "messages");
      const q = query(messagesRef, orderBy("timestamp", "asc"));

      const unsubscribeMessages = onSnapshot(q, (querySnapshot) => {
        const fetchedMessages: ChatMessage[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          fetchedMessages.push({
            id: doc.id,
            ...data,
            timestamp: data.timestamp 
          } as ChatMessage);
        });
        setMessages(fetchedMessages);
        setLoadingMessages(false);
        scrollToBottom();
      }, (error) => {
        console.error("Error fetching messages: ", error);
        toast({ title: "Error", description: "Could not load messages.", variant: "destructive" });
        setLoadingMessages(false);
      });

      // Check if current user is blocked by the other participant
      const otherParticipantUid = selectedChat.participants.find(uid => uid !== currentUser.uid);
      if (otherParticipantUid) {
        const otherUserDocRef = doc(db, "users", otherParticipantUid);
        getDoc(otherUserDocRef).then(docSnap => {
          if (docSnap.exists()) {
            const otherUserData = docSnap.data() as UserProfile;
            if (otherUserData.blockedUsers?.includes(currentUser.uid)) {
              setIsBlockedByOtherUser(true);
            } else {
              setIsBlockedByOtherUser(false);
            }
          } else {
            setIsBlockedByOtherUser(false); // Assume not blocked if profile not found
          }
          setLoadingOtherUserBlockStatus(false);
        }).catch(error => {
          console.error("Error fetching other user's block status:", error);
          setIsBlockedByOtherUser(false);
          setLoadingOtherUserBlockStatus(false);
        });
      } else {
        setIsBlockedByOtherUser(false);
        setLoadingOtherUserBlockStatus(false);
      }

      return () => {
        unsubscribeMessages();
      };
    } else {
      setMessages([]);
      setIsBlockedByOtherUser(false);
      setLoadingMessages(false);
      setLoadingOtherUserBlockStatus(false);
    }
  }, [selectedChat, currentUser, toast]);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
      if (viewport) {
        setTimeout(() => {
          viewport.scrollTop = viewport.scrollHeight;
        }, 100);
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (messageText: string) => {
    if (!currentUser || !selectedChat || !messageText.trim()) return;

    const otherParticipantUid = selectedChat.participants.find(uid => uid !== currentUser.uid);
    if (currentUser.blockedUsers?.includes(otherParticipantUid || "")) {
        toast({ title: "Blocked", description: "You cannot send messages to a user you have blocked.", variant: "destructive"});
        return;
    }

    if (isBlockedByOtherUser) {
        toast({ title: "Blocked", description: "You cannot send messages as you have been blocked by this user.", variant: "destructive"});
        return;
    }
    // IMPORTANT: Add Firestore Security Rules to robustly prevent sending messages if blocked by recipient.
    // Example rule idea for /chats/{chatId}/messages/{messageId}:
    // allow create: if request.auth.uid == newData.senderId &&
    //               request.auth.uid in resource.data.participants &&
    //               let recipientUid = resource.data.participants.filter(p => p != request.auth.uid)[0];
    //               let recipientProfile = get(/databases/$(database)/documents/users/$(recipientUid));
    //               !(request.auth.uid in recipientProfile.data.blockedUsers); // Check sender is NOT in recipient's blockedUsers

    const newMessageData: {
      senderId: string;
      text: string;
      timestamp: FieldValue;
      senderName?: string;
      senderAvatar?: string;
    } = {
      senderId: currentUser.uid,
      text: messageText,
      timestamp: serverTimestamp(),
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar || '',
    };

    try {
      const messagesRef = collection(db, "chats", selectedChat.id, "messages");
      await addDoc(messagesRef, newMessageData);

      const chatDocRef = doc(db, "chats", selectedChat.id);
      
      const updateData: { [key: string]: any } = {
        lastMessageText: messageText,
        lastMessageTimestamp: serverTimestamp(),
        lastMessageSenderId: currentUser.uid,
        updatedAt: serverTimestamp(),
        [`participantInfo.${currentUser.uid}.name`]: currentUser.name,
        [`participantInfo.${currentUser.uid}.username`]: currentUser.username,
        [`participantInfo.${currentUser.uid}.avatar`]: currentUser.avatar || '',
      };

      if (otherParticipantUid) {
        updateData[`participantInfo.${otherParticipantUid}.unreadCount`] = increment(1);
        if (selectedChat.participantInfo[otherParticipantUid]?.name) {
           updateData[`participantInfo.${otherParticipantUid}.name`] = selectedChat.participantInfo[otherParticipantUid].name;
        }
         if (selectedChat.participantInfo[otherParticipantUid]?.username) {
           updateData[`participantInfo.${otherParticipantUid}.username`] = selectedChat.participantInfo[otherParticipantUid].username;
        }
        if (selectedChat.participantInfo[otherParticipantUid]?.avatar) {
           updateData[`participantInfo.${otherParticipantUid}.avatar`] = selectedChat.participantInfo[otherParticipantUid].avatar || '';
        }
      }

      await updateDoc(chatDocRef, updateData);

      scrollToBottom();
    } catch (error) {
      console.error("Error sending message: ", error);
      toast({ title: "Error", description: "Could not send message.", variant: "destructive" });
    }
  };

  const otherParticipantUid = selectedChat?.participants.find(uid => uid !== currentUser?.uid);
  const isChattingUserBlockedByCurrentUser = !!currentUser?.blockedUsers?.includes(otherParticipantUid || "");

  if (!selectedChat) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-muted/30">
        <MessageSquareText className="w-24 h-24 text-muted-foreground mb-6" />
        <h2 className="text-2xl font-headline font-semibold text-foreground mb-2">Welcome to WhisperNet</h2>
        <p className="text-muted-foreground max-w-sm">
          Select an existing chat from the sidebar, or search for users to start a new conversation.
        </p>
      </div>
    );
  }
  
  if (loadingMessages || loadingOtherUserBlockStatus) {
     return (
      <div className="flex-1 flex flex-col">
        <ChatHeader
          selectedChat={selectedChat}
          currentUserProfile={currentUser}
        />
        <div className="flex-1 flex justify-center items-center p-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
         <ChatInput onSendMessage={handleSendMessage} isBlocked={isChattingUserBlockedByCurrentUser} isBlockedByOtherUser={isBlockedByOtherUser} />
      </div>
    );
  }

  const otherParticipantInfo = otherParticipantUid && selectedChat.participantInfo ? selectedChat.participantInfo[otherParticipantUid] : null;

  return (
    <div className="flex-1 flex flex-col bg-background overflow-hidden">
      <ChatHeader
        selectedChat={selectedChat}
        currentUserProfile={currentUser}
      />
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-2">
          {messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isCurrentUserSender={msg.senderId === currentUser?.uid}
              currentUserAvatar={currentUser?.avatar}
              otherUserAvatar={otherParticipantInfo?.avatar}
            />
          ))}
        </div>
      </ScrollArea>
      <ChatInput onSendMessage={handleSendMessage} isBlocked={isChattingUserBlockedByCurrentUser} isBlockedByOtherUser={isBlockedByOtherUser} />
    </div>
  );
}
