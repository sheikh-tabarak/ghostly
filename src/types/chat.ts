
import type { Timestamp, FieldValue } from 'firebase/firestore'; // Added FieldValue

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: Timestamp | Date | string | FieldValue; // Allow for FieldValue for serverTimestamp
  senderName?: string;
  senderAvatar?: string;
}

export interface ParticipantInfo {
  name: string;
  username: string;
  avatar?: string;
  unreadCount?: number; // Added for unread message count
}

export interface Chat {
  id: string;
  participants: string[];
  participantInfo: {
    [uid: string]: ParticipantInfo;
  };
  lastMessageText?: string;
  lastMessageTimestamp?: Timestamp | FieldValue | null; // Allow FieldValue and null
  lastMessageSenderId?: string;
  createdAt: Timestamp | FieldValue; // Allow FieldValue
  updatedAt: Timestamp | FieldValue; // Allow FieldValue
}

