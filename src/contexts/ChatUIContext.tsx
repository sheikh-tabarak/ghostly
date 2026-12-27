"use client";

import React, { createContext, useContext } from 'react';

interface ChatUIContextValue {
  openQuickFinder: () => void;
}

const ChatUIContext = createContext<ChatUIContextValue>({
  openQuickFinder: () => {},
});

export function ChatUIProvider({
  children,
  openQuickFinder,
}: {
  children: React.ReactNode;
  openQuickFinder: () => void;
}) {
  return (
    <ChatUIContext.Provider value={{ openQuickFinder }}>
      {children}
    </ChatUIContext.Provider>
  );
}

export function useChatUI() {
  return useContext(ChatUIContext);
}
