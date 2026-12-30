import { Timestamp } from 'firebase/firestore';

export const PLATFORM_ID = 'ghostly';

export type AdminUserStatus = 'Active' | 'Pending Approval' | 'Rejected' | 'Suspended';
export type AdminUserRole = 'Admin' | 'Manager' | 'Member' | 'Free User';
export type AdminItemStatus = 'Approved' | 'Pending' | 'Rejected';

export const VALID_USER_STATUSES = new Set<AdminUserStatus>([
  'Active',
  'Pending Approval',
  'Rejected',
  'Suspended',
]);

export const VALID_ITEM_STATUSES = new Set<AdminItemStatus>([
  'Approved',
  'Pending',
  'Rejected',
]);

export function isValidFirestoreId(id: string | undefined | null): id is string {
  if (!id || typeof id !== 'string') return false;
  const trimmed = id.trim();
  if (!trimmed || trimmed.length > 1500) return false;
  if (trimmed === '.' || trimmed === '..') return false;
  if (trimmed.includes('/')) return false;
  return true;
}

export function timestampToDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    try {
      const d = (value as { toDate: () => Date }).toDate();
      return d instanceof Date && !isNaN(d.getTime()) ? d : null;
    } catch {
      return null;
    }
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'seconds' in value &&
    typeof (value as { seconds: unknown }).seconds === 'number'
  ) {
    return new Date((value as { seconds: number }).seconds * 1000);
  }
  return null;
}

export function toIsoString(value: unknown): string {
  const date = timestampToDate(value);
  return date ? date.toISOString() : new Date(0).toISOString();
}

export function toDateOnly(value: unknown): string {
  const date = timestampToDate(value);
  return date ? date.toISOString().slice(0, 10) : '';
}

export function formatLastLogin(lastSeen: unknown): string {
  const date = timestampToDate(lastSeen);
  if (!date) return 'Never';
  const diffSec = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (diffSec < 150) return 'Active now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? '' : 's'} ago`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
  return date.toISOString().slice(0, 10);
}

export function normalizeUserStatus(raw: unknown): AdminUserStatus {
  if (typeof raw === 'string') {
    const val = raw.trim().toLowerCase();
    if (val === 'active' || val === 'approved') return 'Active';
    if (val === 'pending approval' || val === 'pending') return 'Pending Approval';
    if (val === 'rejected') return 'Rejected';
    if (val === 'suspended' || val === 'banned' || val === 'disabled') return 'Suspended';
  }
  return 'Active';
}

export function normalizeUserRole(raw: unknown): AdminUserRole {
  if (typeof raw === 'string') {
    const val = raw.trim().toLowerCase();
    if (val === 'admin') return 'Admin';
    if (val === 'manager') return 'Manager';
    if (val === 'member') return 'Member';
  }
  return 'Free User';
}

export function normalizeItemStatus(raw: unknown): AdminItemStatus {
  if (typeof raw === 'string') {
    const val = raw.trim().toLowerCase();
    if (val === 'approved' || val === 'active') return 'Approved';
    if (val === 'rejected' || val === 'flagged' || val === 'blocked') return 'Rejected';
    if (val === 'pending') return 'Pending';
  }
  return 'Approved';
}

export interface AdminUserDTO {
  id: string;
  platformId: string;
  name: string;
  email: string;
  role: AdminUserRole;
  companyName: string;
  status: AdminUserStatus;
  registeredDate: string;
  lastLogin: string;
  username: string;
  statusMessage?: string;
  blockedCount: number;
}

export function mapUserToAdmin(id: string, data: Record<string, unknown>): AdminUserDTO {
  const username = typeof data.username === 'string' ? data.username : '';
  const name = typeof data.name === 'string' && data.name.trim() ? data.name : username || 'Unnamed User';
  const email =
    typeof data.email === 'string' && data.email.trim()
      ? data.email
      : username
      ? `${username.toLowerCase()}@ghostly.app`
      : '';
  const blockedUsers = Array.isArray(data.blockedUsers) ? data.blockedUsers : [];

  return {
    id,
    platformId: PLATFORM_ID,
    name,
    email,
    role: normalizeUserRole(data.role),
    companyName: username ? `@${username}` : '',
    status: normalizeUserStatus(data.status),
    registeredDate: toDateOnly(data.createdAt),
    lastLogin: formatLastLogin(data.lastSeen),
    username,
    ...(typeof data.statusMessage === 'string' && data.statusMessage
      ? { statusMessage: data.statusMessage }
      : {}),
    blockedCount: blockedUsers.length,
  };
}

export interface AdminItemDTO {
  id: string;
  platformId: string;
  title: string;
  name: string;
  code: string;
  category: string;
  description: string;
  link: string;
  status: AdminItemStatus;
  companyName: string;
  createdAt: string;
  updatedAt: string;
  participants: string[];
  rejectionReason?: string;
}

export function mapChatToAdminItem(id: string, data: Record<string, unknown>): AdminItemDTO {
  const participants = Array.isArray(data.participants)
    ? data.participants.filter((p): p is string => typeof p === 'string')
    : [];
  const participantInfo =
    data.participantInfo && typeof data.participantInfo === 'object'
      ? (data.participantInfo as Record<string, { name?: string; username?: string }>)
      : {};

  const labels = participants.map((uid) => {
    const info = participantInfo[uid];
    if (info?.name) return info.username ? `${info.name} (@${info.username})` : info.name;
    if (info?.username) return `@${info.username}`;
    return uid.slice(0, 8);
  });

  const defaultTitle =
    labels.length > 0 ? labels.join(' ↔ ') : `Conversation ${id.slice(0, 8)}`;
  const title =
    typeof data.title === 'string' && data.title.trim() ? data.title.trim() : defaultTitle;

  const lastMessage =
    typeof data.lastMessageText === 'string' && data.lastMessageText.trim()
      ? data.lastMessageText.trim()
      : 'No messages yet';

  const ownerSummary = participants
    .map((uid) => participantInfo[uid]?.username || participantInfo[uid]?.name || uid.slice(0, 6))
    .join(', ');

  return {
    id,
    platformId: PLATFORM_ID,
    title,
    name: title,
    code: id.slice(0, 12).toUpperCase(),
    category: 'conversation',
    description: lastMessage.length > 160 ? `${lastMessage.slice(0, 157)}…` : lastMessage,
    link: `/chat/${id}`,
    status: normalizeItemStatus(data.status),
    companyName: ownerSummary || 'Direct Chat',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt || data.lastMessageTimestamp || data.createdAt),
    participants,
    ...(typeof data.rejectionReason === 'string' && data.rejectionReason
      ? { rejectionReason: data.rejectionReason }
      : {}),
  };
}
