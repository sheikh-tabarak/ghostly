import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { formatDbErrorMessage, getDocument, listCollection, setDocument } from '@/lib/adminDb';
import {
  isValidFirestoreId,
  mapChatToAdminItem,
  parseListQuery,
  sortAndPaginate,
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
    const { search, status, sortBy, sortOrder, page, limit } = parseListQuery(searchParams);

    const docs = await listCollection('chats');
    const allItems = docs.map((d) => mapChatToAdminItem(d.id, d.data));

    const counts = {
      all: allItems.length,
      approved: allItems.filter((i) => i.status === 'Approved').length,
      pending: allItems.filter((i) => i.status === 'Pending').length,
      rejected: allItems.filter((i) => i.status === 'Rejected').length,
    };

    let filtered = allItems;
    if (search) {
      filtered = filtered.filter(
        (i) =>
          i.title.toLowerCase().includes(search) ||
          i.lastMessageText.toLowerCase().includes(search) ||
          i.participantNames.toLowerCase().includes(search) ||
          i.id.toLowerCase().includes(search)
      );
    }

    if (status && status !== 'all') {
      filtered = filtered.filter((i) => i.status.toLowerCase() === status);
    }

    const result = sortAndPaginate(
      filtered as unknown as Record<string, unknown>[],
      page,
      limit,
      sortBy,
      sortOrder,
      'updatedAt'
    );

    return adminJson({
      ...result,
      counts,
    });
  } catch (error) {
    console.error('Admin GET /conversations error:', error);
    return adminError('Failed to fetch conversations', 500, formatDbErrorMessage(error));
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

  let participantsInput = body.participants;
  if (typeof participantsInput === 'string') {
    const rawStr = participantsInput;
    try {
      participantsInput = JSON.parse(rawStr);
    } catch {
      participantsInput = rawStr.split(',').map((s: string) => s.trim());
    }
  }

  const participants = Array.isArray(participantsInput)
    ? participantsInput.filter((p): p is string => isValidFirestoreId(p as string))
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
    const [u1, u2] = await Promise.all([
      getDocument('users', sorted[0]),
      getDocument('users', sorted[1]),
    ]);

    if (!u1 || !u2) {
      return adminError('One or both participant users were not found', 404);
    }

    const chatId = sorted.join('_');
    const existing = await getDocument('chats', chatId);
    if (existing) {
      return adminJson(mapChatToAdminItem(existing.id, existing.data), 200);
    }

    const payload: Record<string, unknown> = {
      participants: sorted,
      participantInfo: {
        [sorted[0]]: {
          name: u1.data.name || u1.data.username || 'User',
          username: u1.data.username || '',
          avatar: u1.data.avatar || '',
          unreadCount: 0,
        },
        [sorted[1]]: {
          name: u2.data.name || u2.data.username || 'User',
          username: u2.data.username || '',
          avatar: u2.data.avatar || '',
          unreadCount: 0,
        },
      },
      typingStatus: {
        [sorted[0]]: false,
        [sorted[1]]: false,
      },
      status: 'Approved',
      lastMessageText: '',
      lastMessageTimestamp: '__NOW__',
      lastMessageSenderId: '',
    };

    if (typeof body.title === 'string' && body.title.trim()) {
      payload.title = body.title.trim().slice(0, 100);
    }

    await setDocument('chats', chatId, payload, true);
    const created = await getDocument('chats', chatId);
    return adminJson(mapChatToAdminItem(created!.id, created!.data), 201);
  } catch (error) {
    console.error('Admin POST /conversations error:', error);
    return adminError('Failed to create conversation', 500, formatDbErrorMessage(error));
  }
}
