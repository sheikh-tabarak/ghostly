import { NextRequest } from 'next/server';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { isValidFirestoreId, mapChatToAdminItem } from '@/lib/adminMappers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return adminOptions();
}

export async function GET(request: NextRequest) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || searchParams.get('q') || '').trim().toLowerCase();
    const statusFilter = (searchParams.get('status') || '').trim().toLowerCase();
    const categoryFilter = (searchParams.get('category') || '').trim().toLowerCase();
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const rawLimit = parseInt(searchParams.get('limit') || '100', 10);
    const limit = Math.min(500, Math.max(1, isNaN(rawLimit) ? 100 : rawLimit));

    const snap = await getDocs(collection(db, 'chats'));
    let items = snap.docs.map((docSnap) =>
      mapChatToAdminItem(docSnap.id, docSnap.data() as Record<string, unknown>)
    );

    if (search) {
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(search) ||
          item.description.toLowerCase().includes(search) ||
          item.companyName.toLowerCase().includes(search) ||
          item.id.toLowerCase().includes(search)
      );
    }

    if (statusFilter && statusFilter !== 'all') {
      items = items.filter((item) => item.status.toLowerCase() === statusFilter);
    }

    if (categoryFilter && categoryFilter !== 'all') {
      items = items.filter((item) => item.category.toLowerCase() === categoryFilter);
    }

    items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const start = (page - 1) * limit;
    return adminJson(items.slice(start, start + limit));
  } catch (error) {
    console.error('Admin GET /items error:', error);
    return adminError(
      'Failed to fetch conversations',
      500,
      error instanceof Error ? error.message : 'Unexpected Firestore error.'
    );
  }
}

export async function POST(request: NextRequest) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return adminError('Invalid JSON body', 400);
  }

  const participants = Array.isArray(body.participants)
    ? body.participants.filter((p): p is string => isValidFirestoreId(p as string))
    : [];

  if (participants.length !== 2 || participants[0] === participants[1]) {
    return adminError(
      'Invalid participants',
      400,
      'Provide exactly two distinct valid user IDs in "participants".'
    );
  }

  try {
    const sorted = [...participants].sort();
    const [u1Snap, u2Snap] = await Promise.all([
      getDoc(doc(db, 'users', sorted[0])),
      getDoc(doc(db, 'users', sorted[1])),
    ]);

    if (!u1Snap.exists() || !u2Snap.exists()) {
      return adminError('One or both participant users were not found', 404);
    }

    const u1 = u1Snap.data();
    const u2 = u2Snap.data();
    const chatId = sorted.join('_');
    const chatRef = doc(db, 'chats', chatId);
    const existing = await getDoc(chatRef);
    if (existing.exists()) {
      return adminJson(mapChatToAdminItem(existing.id, existing.data() as Record<string, unknown>), 200);
    }

    const now = serverTimestamp();
    const payload: Record<string, unknown> = {
      participants: sorted,
      participantInfo: {
        [sorted[0]]: {
          name: u1.name || u1.username || 'User',
          username: u1.username || '',
          avatar: u1.avatar || '',
          unreadCount: 0,
        },
        [sorted[1]]: {
          name: u2.name || u2.username || 'User',
          username: u2.username || '',
          avatar: u2.avatar || '',
          unreadCount: 0,
        },
      },
      typingStatus: {
        [sorted[0]]: false,
        [sorted[1]]: false,
      },
      status: 'Approved',
      lastMessageText: '',
      lastMessageTimestamp: now,
      lastMessageSenderId: '',
      createdAt: now,
      updatedAt: now,
    };

    if (typeof body.title === 'string' && body.title.trim()) {
      payload.title = body.title.trim().slice(0, 100);
    }

    await setDoc(chatRef, payload);
    const createdSnap = await getDoc(chatRef);
    return adminJson(
      mapChatToAdminItem(createdSnap.id, createdSnap.data() as Record<string, unknown>),
      201
    );
  } catch (error) {
    console.error('Admin POST /items error:', error);
    return adminError(
      'Failed to create conversation',
      500,
      error instanceof Error ? error.message : 'Unexpected Firestore error.'
    );
  }
}
