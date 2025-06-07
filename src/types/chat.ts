
import type { Timestamp } from 'firebase/firestore';

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: Timestamp | Date | string; // Allow for Firestore Timestamp, JS Date, or ISO string
  senderName?: string; // Optional: Denormalized for convenience
  senderAvatar?: string; // Optional: Denormalized for convenience
}

export interface ParticipantInfo {
  name: string;
  username: string;
  avatar?: string;
}

export interface Chat {
  id: string; // Firestore document ID
  participants: string[]; // Array of user UIDs
  participantInfo: {
    [uid: string]: ParticipantInfo;
  };
  lastMessageText?: string;
  lastMessageTimestamp?: Timestamp;
  lastMessageSenderId?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  // unreadCount?: { [uid: string]: number }; // For future implementation
}
