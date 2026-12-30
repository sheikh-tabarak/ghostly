import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { formatDbErrorMessage, listCollectionGroup } from '@/lib/adminDb';
import { mapMessageToAdmin, parseListQuery, sortAndPaginate } from '@/lib/adminMappers';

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
    const chatIdFilter = (searchParams.get('chatId') || '').trim();
    const senderIdFilter = (searchParams.get('senderId') || '').trim();

    const raw = await listCollectionGroup('messages');
    const allMessages = raw
      .filter((m) => !!m.parentId)
      .map((m) => mapMessageToAdmin(m.parentId, m.id, m.data));

    const counts = {
      all: allMessages.length,
      active: allMessages.filter((m) => m.status === 'Active').length,
      edited: allMessages.filter((m) => m.status === 'Edited').length,
      deleted: allMessages.filter((m) => m.status === 'Deleted').length,
    };

    let filtered = allMessages;

    if (chatIdFilter) {
      filtered = filtered.filter((m) => m.chatId === chatIdFilter);
    }

    if (senderIdFilter) {
      filtered = filtered.filter((m) => m.senderId === senderIdFilter);
    }

    if (search) {
      filtered = filtered.filter(
        (m) =>
          m.text.toLowerCase().includes(search) ||
          m.senderName.toLowerCase().includes(search) ||
          m.chatId.toLowerCase().includes(search) ||
          m.senderId.toLowerCase().includes(search)
      );
    }

    if (status && status !== 'all') {
      filtered = filtered.filter((m) => m.status.toLowerCase() === status);
    }

    const result = sortAndPaginate(
      filtered as unknown as Record<string, unknown>[],
      page,
      limit,
      sortBy,
      sortOrder,
      'createdAt'
    );

    return adminJson({
      ...result,
      counts,
    });
  } catch (error) {
    console.error('Admin GET /messages error:', error);
    return adminError('Failed to fetch messages', 500, formatDbErrorMessage(error));
  }
}
