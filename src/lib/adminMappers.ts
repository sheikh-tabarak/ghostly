import { Timestamp } from 'firebase/firestore';

export const PLATFORM_ID = 'ghostly';

export type AdminUserStatus = 'Active' | 'Pending Approval' | 'Rejected' | 'Suspended';
export type AdminUserRole = 'Admin' | 'Manager' | 'Member' | 'Free User';
export type AdminConversationStatus = 'Approved' | 'Pending' | 'Rejected';

export const VALID_USER_STATUSES = new Set<AdminUserStatus>([
  'Active',
  'Pending Approval',
  'Rejected',
  'Suspended',
]);

export const VALID_CONVERSATION_STATUSES = new Set<AdminConversationStatus>([
  'Approved',
  'Pending',
  'Rejected',
]);

export const VALID_ITEM_STATUSES = VALID_CONVERSATION_STATUSES;
export type AdminItemStatus = AdminConversationStatus;

export function getGhostlyLiveUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL?.trim()) {
    return process.env.NEXT_PUBLIC_APP_URL.trim().replace(/\/$/, '');
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim().replace(/\/$/, '')}`;
  }
  if (process.env.VERCEL_URL?.trim()) {
    return `https://${process.env.VERCEL_URL.trim().replace(/\/$/, '')}`;
  }
  return 'http://localhost:9002';
}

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
    '_seconds' in value &&
    typeof (value as { _seconds: unknown })._seconds === 'number'
  ) {
    return new Date((value as { _seconds: number })._seconds * 1000);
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

export function isOnlineTimestamp(lastSeen: unknown): boolean {
  const date = timestampToDate(lastSeen);
  if (!date) return false;
  return Date.now() - date.getTime() < 2.5 * 60 * 1000;
}

export function formatLastLogin(lastSeen: unknown): string {
  const date = timestampToDate(lastSeen);
  if (!date) return 'Never';
  const diffSec = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (diffSec < 150) return 'Active now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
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

export function normalizeConversationStatus(raw: unknown): AdminConversationStatus {
  if (typeof raw === 'string') {
    const val = raw.trim().toLowerCase();
    if (val === 'approved' || val === 'active') return 'Approved';
    if (val === 'rejected' || val === 'flagged' || val === 'blocked') return 'Rejected';
    if (val === 'pending') return 'Pending';
  }
  return 'Approved';
}

export const normalizeItemStatus = normalizeConversationStatus;

// ---- DTOs ----

export interface AdminUserDTO {
  id: string;
  platformId: string;
  name: string;
  username: string;
  email: string;
  role: AdminUserRole;
  status: AdminUserStatus;
  online: boolean;
  statusMessage: string;
  avatar: string;
  blockedCount: number;
  registeredDate: string;
  createdAt: string;
  lastSeen: string | null;
  lastLogin: string;
  suspensionReason?: string;
}

export function mapUserToAdmin(id: string, data: Record<string, unknown>): AdminUserDTO {
  const username = typeof data.username === 'string' ? data.username : '';
  const name =
    typeof data.name === 'string' && data.name.trim()
      ? data.name.trim()
      : username || 'Unnamed User';
  const email =
    typeof data.email === 'string' && data.email.trim()
      ? data.email
      : username
      ? `${username.toLowerCase()}@ghostly.app`
      : '';
  const blockedUsers = Array.isArray(data.blockedUsers) ? data.blockedUsers : [];
  const lastSeenDate = timestampToDate(data.lastSeen);
  const avatar =
    typeof data.avatar === 'string' && /^https?:\/\//.test(data.avatar) ? data.avatar : '';

  return {
    id,
    platformId: PLATFORM_ID,
    name,
    username,
    email,
    role: normalizeUserRole(data.role),
    status: normalizeUserStatus(data.status),
    online: isOnlineTimestamp(data.lastSeen),
    statusMessage: typeof data.statusMessage === 'string' ? data.statusMessage : '',
    avatar,
    blockedCount: blockedUsers.length,
    registeredDate: toDateOnly(data.createdAt),
    createdAt: toIsoString(data.createdAt),
    lastSeen: lastSeenDate ? lastSeenDate.toISOString() : null,
    lastLogin: formatLastLogin(data.lastSeen),
    ...(typeof data.suspensionReason === 'string' && data.suspensionReason
      ? { suspensionReason: data.suspensionReason }
      : {}),
  };
}

export interface AdminConversationDTO {
  id: string;
  platformId: string;
  title: string;
  name: string;
  code: string;
  category: string;
  participants: string[];
  participantNames: string;
  description: string;
  lastMessageText: string;
  lastMessageSenderId: string;
  unreadTotal: number;
  link: string;
  status: AdminConversationStatus;
  companyName: string;
  createdAt: string;
  updatedAt: string;
  rejectionReason?: string;
}

export function mapChatToAdminItem(
  id: string,
  data: Record<string, unknown>
): AdminConversationDTO {
  const participants = Array.isArray(data.participants)
    ? data.participants.filter((p): p is string => typeof p === 'string')
    : [];
  const participantInfo =
    data.participantInfo && typeof data.participantInfo === 'object'
      ? (data.participantInfo as Record<
          string,
          { name?: string; username?: string; unreadCount?: number }
        >)
      : {};

  const labels = participants.map((uid) => {
    const info = participantInfo[uid];
    if (info?.name) return info.username ? `${info.name} (@${info.username})` : info.name;
    if (info?.username) return `@${info.username}`;
    return uid.slice(0, 8);
  });

  const unreadTotal = participants.reduce((acc, uid) => {
    const count = participantInfo[uid]?.unreadCount;
    return acc + (typeof count === 'number' && count > 0 ? count : 0);
  }, 0);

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
    participants,
    participantNames: ownerSummary || 'Direct Chat',
    description: lastMessage.length > 160 ? `${lastMessage.slice(0, 157)}…` : lastMessage,
    lastMessageText: lastMessage,
    lastMessageSenderId:
      typeof data.lastMessageSenderId === 'string' ? data.lastMessageSenderId : '',
    unreadTotal,
    link: `/chat/${id}`,
    status: normalizeConversationStatus(data.status),
    companyName: ownerSummary || 'Direct Chat',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt || data.lastMessageTimestamp || data.createdAt),
    ...(typeof data.rejectionReason === 'string' && data.rejectionReason
      ? { rejectionReason: data.rejectionReason }
      : {}),
  };
}

export interface AdminMessageDTO {
  id: string;
  messageId: string;
  chatId: string;
  platformId: string;
  senderId: string;
  senderName: string;
  text: string;
  status: 'Active' | 'Edited' | 'Deleted';
  deliveryStatus: 'sent' | 'read';
  edited: boolean;
  deleted: boolean;
  hasReply: boolean;
  reactionCount: number;
  createdAt: string;
  updatedAt: string;
}

export function mapMessageToAdmin(
  chatId: string,
  messageId: string,
  data: Record<string, unknown>
): AdminMessageDTO {
  const deleted = !!data.deleted;
  const edited = !!data.edited;
  const reactions =
    data.reactions && typeof data.reactions === 'object'
      ? (data.reactions as Record<string, unknown[]>)
      : {};
  const reactionCount = Object.values(reactions).reduce(
    (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
    0
  );
  const rawText = typeof data.text === 'string' ? data.text : '';
  const createdAt = toIsoString(data.timestamp);

  return {
    id: `${chatId}__${messageId}`,
    messageId,
    chatId,
    platformId: PLATFORM_ID,
    senderId: typeof data.senderId === 'string' ? data.senderId : '',
    senderName: typeof data.senderName === 'string' && data.senderName ? data.senderName : 'Unknown',
    text: deleted ? '[Deleted message]' : rawText,
    status: deleted ? 'Deleted' : edited ? 'Edited' : 'Active',
    deliveryStatus: data.status === 'read' ? 'read' : 'sent',
    edited,
    deleted,
    hasReply: !!data.replyTo,
    reactionCount,
    createdAt,
    updatedAt: createdAt,
  };
}

export interface AdminBlockDTO {
  id: string;
  platformId: string;
  blockerId: string;
  blockerName: string;
  blockerUsername: string;
  blockedId: string;
  blockedName: string;
  blockedUsername: string;
  status: 'Active';
  createdAt: string;
}

// ---- Query / Pagination helper ----

export function parseListQuery(searchParams: URLSearchParams) {
  const search = (searchParams.get('search') || searchParams.get('q') || '').trim().toLowerCase();
  const status = (searchParams.get('status') || '').trim().toLowerCase();
  const sortBy = (searchParams.get('sortBy') || '').trim();
  const sortOrder: 'asc' | 'desc' =
    (searchParams.get('sortOrder') || 'desc').trim().toLowerCase() === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const rawLimit = parseInt(searchParams.get('limit') || '25', 10);
  const limit = Math.min(200, Math.max(1, isNaN(rawLimit) ? 25 : rawLimit));
  return { search, status, sortBy, sortOrder, page, limit };
}

export function sortAndPaginate<T extends Record<string, unknown>>(
  items: T[],
  page: number,
  limit: number,
  sortBy: string,
  sortOrder: 'asc' | 'desc',
  defaultSortField: string
) {
  const field = sortBy || defaultSortField;
  const dir = sortOrder === 'asc' ? 1 : -1;

  const sorted = [...items].sort((a, b) => {
    const av = a[field];
    const bv = b[field];
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
    if (typeof av === 'boolean' && typeof bv === 'boolean') {
      return (Number(av) - Number(bv)) * dir;
    }
    return String(av ?? '').localeCompare(String(bv ?? '')) * dir;
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  return {
    items: sorted.slice(start, start + limit),
    pagination: {
      total,
      page: safePage,
      limit,
      totalPages,
    },
  };
}

// ---- Time-series builder (real DB timestamps only) ----

export function buildDailySeries(
  daysCount: number,
  userDates: Date[],
  chatDates: Date[],
  messageDates: Date[]
) {
  const now = new Date();
  const buckets: { key: string; label: string; users: number; conversations: number; messages: number }[] = [];
  const map = new Map<string, (typeof buckets)[number]>();

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    const bucket = { key, label, users: 0, conversations: 0, messages: 0 };
    buckets.push(bucket);
    map.set(key, bucket);
  }

  for (const d of userDates) {
    const b = map.get(d.toISOString().slice(0, 10));
    if (b) b.users++;
  }
  for (const d of chatDates) {
    const b = map.get(d.toISOString().slice(0, 10));
    if (b) b.conversations++;
  }
  for (const d of messageDates) {
    const b = map.get(d.toISOString().slice(0, 10));
    if (b) b.messages++;
  }

  return buckets.map((b) => ({
    date: b.key,
    label: b.label,
    value: b.messages + b.conversations + b.users,
    messages: b.messages,
    conversations: b.conversations,
    users: b.users,
  }));
}

export function buildMonthlySeries(
  monthsCount: number,
  userDates: Date[],
  chatDates: Date[],
  messageDates: Date[]
) {
  const now = new Date();
  const buckets: { key: string; label: string; users: number; conversations: number; messages: number }[] = [];
  const map = new Map<string, (typeof buckets)[number]>();

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    const bucket = { key, label, users: 0, conversations: 0, messages: 0 };
    buckets.push(bucket);
    map.set(key, bucket);
  }

  for (const d of userDates) {
    const b = map.get(d.toISOString().slice(0, 7));
    if (b) b.users++;
  }
  for (const d of chatDates) {
    const b = map.get(d.toISOString().slice(0, 7));
    if (b) b.conversations++;
  }
  for (const d of messageDates) {
    const b = map.get(d.toISOString().slice(0, 7));
    if (b) b.messages++;
  }

  return buckets.map((b) => ({
    month: b.key,
    label: b.label,
    value: b.messages + b.conversations + b.users,
    messages: b.messages,
    conversations: b.conversations,
    users: b.users,
  }));
}
