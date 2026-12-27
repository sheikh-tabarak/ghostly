import type { Timestamp, FieldValue } from 'firebase/firestore';

export interface MessageReply {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: Timestamp | Date | string | FieldValue;
  senderName?: string;
  senderAvatar?: string;
  status?: 'sent' | 'read';
  reactions?: Record<string, string[]>;
  replyTo?: MessageReply;
  edited?: boolean;
  deleted?: boolean;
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
  typingStatus?: {
    [uid: string]: boolean;
  };
  lastMessageText?: string;
  lastMessageTimestamp?: Timestamp | FieldValue | null;
  lastMessageSenderId?: string;
  createdAt: Timestamp | FieldValue;
  updatedAt: Timestamp | FieldValue;
}
