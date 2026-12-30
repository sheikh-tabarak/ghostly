import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { formatDbErrorMessage, getAdminDbMode, listCollection, listCollectionGroup } from '@/lib/adminDb';
import {
  getGhostlyLiveUrl,
  isOnlineTimestamp,
  normalizeConversationStatus,
  normalizeUserStatus,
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

    const liveUrl = getGhostlyLiveUrl();
    const dbMode = getAdminDbMode();

    const [users, chats] = await Promise.all([
      listCollection('users'),
      listCollection('chats'),
    ]);

    let messagesCount = 0;
    let deletedMessages = 0;
    try {
      const msgs = await listCollectionGroup('messages');
      messagesCount = msgs.length;
      for (const m of msgs) {
        if (m.data.deleted) deletedMessages++;
      }
    } catch {
      // Non-fatal if collectionGroup index/rules differ
    }

    let onlineUsers = 0;
    let suspendedUsers = 0;
    let pendingUsers = 0;
    let totalBlocks = 0;

    for (const u of users) {
      const status = normalizeUserStatus(u.data.status);
      if (status === 'Suspended') suspendedUsers++;
      if (status === 'Pending Approval') pendingUsers++;
      if (isOnlineTimestamp(u.data.lastSeen)) onlineUsers++;
      if (Array.isArray(u.data.blockedUsers)) totalBlocks += u.data.blockedUsers.length;
    }

    let pendingConversations = 0;
    let flaggedConversations = 0;
    for (const c of chats) {
      const status = normalizeConversationStatus(c.data.status);
      if (status === 'Pending') pendingConversations++;
      if (status === 'Rejected') flaggedConversations++;
    }

    return adminJson({
      appName: 'Ghostly',
      platformId: 'ghostly',
      status: 'healthy',
      liveUrl,
      dbConnected: true,
      dbMode,
      metrics: {
        totalUsers: users.length,
        onlineUsers,
        suspendedUsers,
        totalConversations: chats.length,
        totalMessages: messagesCount,
        deletedMessages,
        flaggedConversations,
        pendingApprovals: pendingUsers + pendingConversations,
        totalBlocks,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Admin health check failed:', error);
    return adminError('Database connectivity error', 500, formatDbErrorMessage(error));
  }
}
