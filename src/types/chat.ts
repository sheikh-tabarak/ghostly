
import type { Timestamp, FieldValue } from 'firebase/firestore'; 

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: Timestamp | Date | string | FieldValue; 
  senderName?: string;
  senderAvatar?: string;
  status?: 'sent' | 'read'; // Added for read receipts
}

export interface ParticipantInfo {
  name: string;
  username: string;
  avatar?: string;
  unreadCount?: number; 
}

export interface Chat {
  id: string;
  participants: string[];
  participantInfo: {
    [uid: string]: ParticipantInfo;
  };
  typingStatus?: { // Added for typing indicators
    [uid: string]: boolean;
  };
  lastMessageText?: string;
  lastMessageTimestamp?: Timestamp | FieldValue | null; 
  lastMessageSenderId?: string;
  createdAt: Timestamp | FieldValue; 
  updatedAt: Timestamp | FieldValue; 
}

    