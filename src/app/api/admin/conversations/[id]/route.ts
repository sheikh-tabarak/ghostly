import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import {
  deleteDocument,
  deleteSubcollection,
  formatDbErrorMessage,
  getDocument,
  listSubcollection,
  updateDocument,
} from '@/lib/adminDb';
import {
  isValidFirestoreId,
  mapChatToAdminItem,
  mapMessageToAdmin,
  VALID_CONVERSATION_STATUSES,
  type AdminConversationStatus,
} from '@/lib/adminMappers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS() {
  return adminOptions();
}

export async function GET(request: NextRequest, context: RouteContext) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  if (!isValidFirestoreId(id)) {
    return adminError('Invalid conversation ID', 400);
  }

  try {
    const chatDoc = await getDocument('chats', id);
    if (!chatDoc) {
      return adminError('Conversation not found', 404);
    }

    const messagesRaw = await listSubcollection('chats', id, 'messages').catch(() => []);
    const recentMessages = messagesRaw
      .map((m) => mapMessageToAdmin(id, m.id, m.data))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 25);

    return adminJson({
      ...mapChatToAdminItem(chatDoc.id, chatDoc.data),
      messageCount: messagesRaw.length,
      recentMessages,
    });
  } catch (error) {
    console.error(`Admin GET /conversations/${id} error:`, error);
    return adminError('Failed to fetch conversation', 500, formatDbErrorMessage(error));
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  if (!isValidFirestoreId(id)) {
    return adminError('Invalid conversation ID', 400);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return adminError('Invalid JSON body', 400);
  }

  const updates: Record<string, unknown> = {};

  if (body.status !== undefined) {
    if (
      typeof body.status !== 'string' ||
      !VALID_CONVERSATION_STATUSES.has(body.status as AdminConversationStatus)
    ) {
      return adminError('Invalid status value', 400, 'Allowed values: Approved, Pending, Rejected');
    }
    updates.status = body.status;
  }

  if (typeof body.title === 'string') {
    updates.title = body.title.trim().slice(0, 100);
  }

  if (typeof body.reason === 'string') {
    updates.rejectionReason = body.reason.trim().slice(0, 300);
  }

  if (Object.keys(updates).length === 0) {
    return adminError('No valid fields provided to update', 400);
  }

  try {
    const existing = await getDocument('chats', id);
    if (!existing) {
      return adminError('Conversation not found', 404);
    }

    await updateDocument('chats', id, updates);
    const updated = await getDocument('chats', id);
    return adminJson(mapChatToAdminItem(updated!.id, updated!.data));
  } catch (error) {
    console.error(`Admin PATCH /conversations/${id} error:`, error);
    return adminError('Failed to update conversation', 500, formatDbErrorMessage(error));
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  if (!isValidFirestoreId(id)) {
    return adminError('Invalid conversation ID', 400);
  }

  try {
    const existing = await getDocument('chats', id);
    if (!existing) {
      return adminError('Conversation not found', 404);
    }

    const deletedMessages = await deleteSubcollection('chats', id, 'messages');
    await deleteDocument('chats', id);

    return adminJson({
      message: 'Conversation deleted successfully',
      id,
      deletedMessages,
    });
  } catch (error) {
    console.error(`Admin DELETE /conversations/${id} error:`, error);
    return adminError('Failed to delete conversation', 500, formatDbErrorMessage(error));
  }
}
