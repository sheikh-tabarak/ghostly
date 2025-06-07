
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChatHeader } from './ChatHeader';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { MessageSquareText, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import type { ChatMessage, Chat } from '@/types/chat';
import type { UserProfile } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

interface ChatWindowProps {
  currentUser: UserProfile | null;
  selectedChat: Chat | null;
}

export function ChatWindow({ currentUser, selectedChat }: ChatWindowProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (selectedChat && currentUser) {
      setLoadingMessages(true);
      const messagesRef = collection(db, "chats", selectedChat.id, "messages");
      const q = query(messagesRef, orderBy("timestamp", "asc"));

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const fetchedMessages: ChatMessage[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          fetchedMessages.push({ 
            id: doc.id, 
            ...data,
            timestamp: data.timestamp // Already a Firestore Timestamp or null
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

      return () => unsubscribe();
    } else {
      setMessages([]);
    }
  }, [selectedChat, currentUser, toast]);
  
  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
      if (viewport) {
        // Delay slightly to allow DOM to update with new messages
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

    const newMessage: Omit<ChatMessage, 'id' | 'timestamp'> & { timestamp: any } = { // Omit id, timestamp handled by Firestore
      senderId: currentUser.uid,
      text: messageText,
      timestamp: serverTimestamp(), // Firestore will set this
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar,
    };

    try {
      // Add new message to subcollection
      const messagesRef = collection(db, "chats", selectedChat.id, "messages");
      await addDoc(messagesRef, newMessage);

      // Update parent chat document for last message preview
      const chatDocRef = doc(db, "chats", selectedChat.id);
      await updateDoc(chatDocRef, {
        lastMessageText: messageText,
        lastMessageTimestamp: serverTimestamp(),
        lastMessageSenderId: currentUser.uid,
        updatedAt: serverTimestamp(),
        [`participantInfo.${currentUser.uid}.name`]: currentUser.name, // Ensure info is up-to-date
        [`participantInfo.${currentUser.uid}.username`]: currentUser.username,
        [`participantInfo.${currentUser.uid}.avatar`]: currentUser.avatar || '',
      });
      
      scrollToBottom();
    } catch (error) {
      console.error("Error sending message: ", error);
      toast({ title: "Error", description: "Could not send message.", variant: "destructive" });
    }
  };
  
  // Simplified block/unblock logic placeholder for now
  const isChattingUserBlocked = false; 

  if (!selectedChat) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-muted/30">
        <MessageSquareText className="w-24 h-24 text-muted-foreground mb-6" />
        <h2 className="text-2xl font-headline font-semibold text-foreground mb-2">Welcome to WhisperNet</h2>
        <p className="text-muted-foreground max-w-sm">
          Select an existing chat from the sidebar, or search for users to start a new conversation.
        </p>
        {/* <Button variant="link" className="mt-4 text-primary">Find Friends</Button> */}
      </div>
    );
  }
  
  const otherParticipantUid = selectedChat.participants.find(uid => uid !== currentUser?.uid);
  const otherParticipantInfo = otherParticipantUid ? selectedChat.participantInfo[otherParticipantUid] : null;


  return (
    <div className="flex-1 flex flex-col bg-background overflow-hidden">
      <ChatHeader 
        selectedChat={selectedChat}
        currentUser={currentUser}
      />
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        {loadingMessages ? (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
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
        )}
      </ScrollArea>
      <ChatInput onSendMessage={handleSendMessage} isBlocked={isChattingUserBlocked} />
    </div>
  );
}
