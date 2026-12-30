import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { formatDbErrorMessage, getSubDocument, updateSubDocument } from '@/lib/adminDb';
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

export async function POST(request: NextRequest, context: RouteContext) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  const parsed = splitCompositeId(id);
  if (!parsed) {
    return adminError('Invalid message ID', 400, 'Expected composite ID format "<chatId>__<messageId>".');
  }

  try {
    const existing = await getSubDocument('chats', parsed.chatId, 'messages', parsed.messageId);
    if (!existing) return adminError('Message not found', 404);

    const restoredText =
      typeof existing.data.moderatedOriginalText === 'string' &&
      existing.data.moderatedOriginalText.length > 0
        ? existing.data.moderatedOriginalText
        : typeof existing.data.text === 'string'
        ? existing.data.text
        : '';

    await updateSubDocument('chats', parsed.chatId, 'messages', parsed.messageId, {
      deleted: false,
      text: restoredText,
      moderatedOriginalText: '',
    });

    const updated = await getSubDocument('chats', parsed.chatId, 'messages', parsed.messageId);
    return adminJson({
      ...mapMessageToAdmin(parsed.chatId, updated!.id, updated!.data),
      message: 'Message restored successfully',
    });
  } catch (error) {
    console.error(`Admin POST /messages/${id}/restore error:`, error);
    return adminError('Failed to restore message', 500, formatDbErrorMessage(error));
  }
}
