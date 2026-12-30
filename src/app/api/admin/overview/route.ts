import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import {
  formatDbErrorMessage,
  listCollection,
  listCollectionGroup,
} from '@/lib/adminDb';
import {
  buildDailySeries,
  buildMonthlySeries,
  isOnlineTimestamp,
  mapChatToAdminItem,
  mapUserToAdmin,
  timestampToDate,
} from '@/lib/adminMappers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return adminOptions();
}

export async function GET(request: NextRequest) {
  try {
    const unauthorized = requireAdminAuth(request);
    if (unauthorized) return unauthorized;

    const { searchParams } = new URL(request.url);
    const range = (searchParams.get('range') || '14d').toLowerCase();
    const dailyDays = range === '7d' ? 7 : range === '30d' ? 30 : 14;
    const monthlyMonths = range === '12m' ? 12 : 6;

    const [usersRaw, chatsRaw, messagesRaw] = await Promise.all([
      listCollection('users'),
      listCollection('chats'),
      listCollectionGroup('messages').catch(() => []),
    ]);

    const users = usersRaw.map((u) => mapUserToAdmin(u.id, u.data));
    const chats = chatsRaw.map((c) => mapChatToAdminItem(c.id, c.data));

    const userDates: Date[] = [];
    const chatDates: Date[] = [];
    const messageDates: Date[] = [];

    let onlineUsers = 0;
    let suspendedUsers = 0;
    let pendingUsers = 0;
    let totalBlocks = 0;
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    let newUsersLast7d = 0;

    for (const u of usersRaw) {
      const d = timestampToDate(u.data.createdAt);
      if (d) {
        userDates.push(d);
        if (d.getTime() >= sevenDaysAgo) newUsersLast7d++;
      }
      if (isOnlineTimestamp(u.data.lastSeen)) onlineUsers++;
      if (Array.isArray(u.data.blockedUsers)) totalBlocks += u.data.blockedUsers.length;
    }

    for (const u of users) {
      if (u.status === 'Suspended') suspendedUsers++;
      if (u.status === 'Pending Approval') pendingUsers++;
    }

    let flaggedConversations = 0;
    let pendingConversations = 0;
    for (const c of chatsRaw) {
      const d = timestampToDate(c.data.createdAt);
      if (d) chatDates.push(d);
    }
    for (const c of chats) {
      if (c.status === 'Rejected') flaggedConversations++;
      if (c.status === 'Pending') pendingConversations++;
    }

    let activeMessages = 0;
    let deletedMessages = 0;
    let messagesLast7d = 0;
    for (const m of messagesRaw) {
      if (m.data.deleted) deletedMessages++;
      else activeMessages++;
      const d = timestampToDate(m.data.timestamp);
      if (d) {
        messageDates.push(d);
        if (d.getTime() >= sevenDaysAgo) messagesLast7d++;
      }
    }

    const recentUsers = [...users]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map((u) => ({
        type: 'user_signup',
        id: u.id,
        title: `${u.name} (@${u.username}) joined Ghostly`,
        status: u.status,
        timestamp: u.createdAt,
      }));

    const recentChats = [...chats]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 5)
      .map((c) => ({
        type: 'conversation_activity',
        id: c.id,
        title: c.title,
        subtitle: c.lastMessageText,
        status: c.status,
        timestamp: c.updatedAt,
      }));

    const recentActivity = [...recentUsers, ...recentChats]
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 10);

    const flaggedQueueItems = chats.filter((c) => c.status === 'Rejected' || c.status === 'Pending');
    const suspendedQueueItems = users.filter((u) => u.status === 'Suspended');
    const pendingUserQueueItems = users.filter((u) => u.status === 'Pending Approval');

    return adminJson({
      kpis: {
        totalUsers: users.length,
        onlineUsers,
        suspendedUsers,
        newUsersLast7d,
        totalConversations: chats.length,
        totalMessages: messagesRaw.length,
        activeMessages,
        deletedMessages,
        messagesLast7d,
        flaggedConversations,
        pendingApprovals: pendingUsers + pendingConversations,
        totalBlocks,
      },
      charts: {
        daily: buildDailySeries(dailyDays, userDates, chatDates, messageDates),
        monthly: buildMonthlySeries(monthlyMonths, userDates, chatDates, messageDates),
      },
      traffic: {
        available: false,
        reason:
          'No pageview or visitor analytics collection exists in Ghostly Firestore yet. Consider logging lightweight daily events or connecting Vercel Web Analytics.',
      },
      recentActivity,
      pendingQueues: [
        {
          key: 'flaggedConversations',
          label: 'Flagged / Pending Conversations',
          count: flaggedQueueItems.length,
          resourceKey: 'conversations',
          items: flaggedQueueItems.slice(0, 5),
        },
        {
          key: 'suspendedUsers',
          label: 'Suspended Users',
          count: suspendedQueueItems.length,
          resourceKey: 'users',
          items: suspendedQueueItems.slice(0, 5),
        },
        {
          key: 'pendingUsers',
          label: 'Pending User Approvals',
          count: pendingUserQueueItems.length,
          resourceKey: 'users',
          items: pendingUserQueueItems.slice(0, 5),
        },
      ],
    });
  } catch (error) {
    console.error('Admin GET /overview error:', error);
    return adminError('Failed to build overview telemetry', 500, formatDbErrorMessage(error));
  }
}
