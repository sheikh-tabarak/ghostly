import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import {
  deleteSubDocument,
  formatDbErrorMessage,
  getSubDocument,
  updateSubDocument,
} from '@/lib/adminDb';
import { isValidFirestoreId, mapMessageToAdmin } from '@/lib/adminMappers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

function splitCompositeId(rawId: string): { chatId: string; messageId: string } | null {
  const sep = rawId.lastIndexOf('__');
  if (sep <= 0) return null;
  const chatId = rawId.slice(0, sep);
  const messageId = rawId.slice(sep + 2);
  if (!isValidFirestoreId(chatId) || !isValidFirestoreId(messageId)) return null;
  return { chatId, messageId };
}

export async function OPTIONS() {
  return adminOptions();
}

export async function GET(request: NextRequest, context: RouteContext) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  const parsed = splitCompositeId(id);
  if (!parsed) {
    return adminError('Invalid message ID', 400, 'Expected composite ID format "<chatId>__<messageId>".');
  }

  try {
    const doc = await getSubDocument('chats', parsed.chatId, 'messages', parsed.messageId);
    if (!doc) return adminError('Message not found', 404);
    return adminJson(mapMessageToAdmin(parsed.chatId, doc.id, doc.data));
  } catch (error) {
    console.error(`Admin GET /messages/${id} error:`, error);
    return adminError('Failed to fetch message', 500, formatDbErrorMessage(error));
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  const parsed = splitCompositeId(id);
  if (!parsed) {
    return adminError('Invalid message ID', 400, 'Expected composite ID format "<chatId>__<messageId>".');
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return adminError('Invalid JSON body', 400);
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.text === 'string') {
    updates.text = body.text.trim();
    updates.edited = true;
  }
  if (typeof body.deleted === 'boolean') {
    updates.deleted = body.deleted;
  }

  if (Object.keys(updates).length === 0) {
    return adminError('No valid fields provided to update', 400);
  }

  try {
    const existing = await getSubDocument('chats', parsed.chatId, 'messages', parsed.messageId);
    if (!existing) return adminError('Message not found', 404);

    await updateSubDocument('chats', parsed.chatId, 'messages', parsed.messageId, updates);
    const updated = await getSubDocument('chats', parsed.chatId, 'messages', parsed.messageId);
    return adminJson(mapMessageToAdmin(parsed.chatId, updated!.id, updated!.data));
  } catch (error) {
    console.error(`Admin PATCH /messages/${id} error:`, error);
    return adminError('Failed to update message', 500, formatDbErrorMessage(error));
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  const parsed = splitCompositeId(id);
  if (!parsed) {
    return adminError('Invalid message ID', 400, 'Expected composite ID format "<chatId>__<messageId>".');
  }

  const hardDelete = new URL(request.url).searchParams.get('hard') === 'true';

  try {
    const existing = await getSubDocument('chats', parsed.chatId, 'messages', parsed.messageId);
    if (!existing) return adminError('Message not found', 404);

    if (hardDelete) {
      await deleteSubDocument('chats', parsed.chatId, 'messages', parsed.messageId);
      return adminJson({
        message: 'Message permanently deleted',
        id,
        mode: 'hard',
      });
    }

    await updateSubDocument('chats', parsed.chatId, 'messages', parsed.messageId, {
      deleted: true,
      moderatedOriginalText:
        typeof existing.data.text === 'string' ? existing.data.text : '',
      text: '',
    });

    return adminJson({
      message: 'Message removed (soft-deleted)',
      id,
      mode: 'soft',
    });
  } catch (error) {
    console.error(`Admin DELETE /messages/${id} error:`, error);
    return adminError('Failed to delete message', 500, formatDbErrorMessage(error));
  }
}
