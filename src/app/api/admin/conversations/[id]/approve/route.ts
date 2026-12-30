import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { formatDbErrorMessage, getDocument, updateDocument } from '@/lib/adminDb';
import { isValidFirestoreId, mapChatToAdminItem } from '@/lib/adminMappers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS() {
  return adminOptions();
}

export async function POST(request: NextRequest, context: RouteContext) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  if (!isValidFirestoreId(id)) {
    return adminError('Invalid conversation ID', 400);
  }

  try {
    const existing = await getDocument('chats', id);
    if (!existing) return adminError('Conversation not found', 404);

    await updateDocument('chats', id, {
      status: 'Approved',
      rejectionReason: '',
    });

    const updated = await getDocument('chats', id);
    return adminJson({
      ...mapChatToAdminItem(updated!.id, updated!.data),
      message: 'Conversation approved successfully',
    });
  } catch (error) {
    console.error(`Admin POST /conversations/${id}/approve error:`, error);
    return adminError('Failed to approve conversation', 500, formatDbErrorMessage(error));
  }
}
