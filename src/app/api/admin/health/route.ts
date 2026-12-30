import { NextRequest } from 'next/server';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { normalizeItemStatus, normalizeUserStatus, timestampToDate } from '@/lib/adminMappers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return adminOptions();
}

export async function GET(request: NextRequest) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const liveUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:9002');

  try {
    const [usersSnap, chatsSnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'chats')),
    ]);

    const onlineCutoff = Date.now() - 2.5 * 60 * 1000;
    let onlineUsers = 0;
    let suspendedUsers = 0;
    let pendingUsers = 0;
    let blockedLinks = 0;

    usersSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const status = normalizeUserStatus(data.status);
      if (status === 'Suspended') suspendedUsers++;
      if (status === 'Pending Approval') pendingUsers++;
      const lastSeen = timestampToDate(data.lastSeen);
      if (lastSeen && lastSeen.getTime() >= onlineCutoff) onlineUsers++;
      if (Array.isArray(data.blockedUsers)) blockedLinks += data.blockedUsers.length;
    });

    let pendingChats = 0;
    let flaggedChats = 0;
    chatsSnap.forEach((docSnap) => {
      const status = normalizeItemStatus(docSnap.data().status);
      if (status === 'Pending') pendingChats++;
      if (status === 'Rejected') flaggedChats++;
    });

    return adminJson({
      appName: 'Ghostly',
      status: 'healthy',
      liveUrl,
      dbConnected: true,
      metrics: {
        totalUsers: usersSnap.size,
        onlineUsers,
        activeSubscriptions: 0,
        pendingApprovals: pendingUsers + pendingChats,
        totalBusinesses: 0,
        totalItems: chatsSnap.size,
        suspendedUsers,
        flaggedConversations: flaggedChats,
        blockedRelationships: blockedLinks,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Admin health check failed:', error);
    return adminError(
      'Database connectivity error',
      500,
      error instanceof Error ? error.message : 'Could not query Firestore.'
    );
  }
}
