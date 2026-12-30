import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import {
  deleteDocument,
  formatDbErrorMessage,
  getDocument,
  listCollection,
  listCollectionGroup,
  tryDeleteAuthUser,
  updateDocument,
} from '@/lib/adminDb';
import {
  isValidFirestoreId,
  mapChatToAdminItem,
  mapUserToAdmin,
  VALID_USER_STATUSES,
  type AdminUserStatus,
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
    return adminError('Invalid user ID', 400);
  }

  try {
    const userDoc = await getDocument('users', id);
    if (!userDoc) {
      return adminError('User not found', 404);
    }

    const [chatsRaw, messagesRaw] = await Promise.all([
      listCollection('chats').catch(() => []),
      listCollectionGroup('messages').catch(() => []),
    ]);

    const userChats = chatsRaw
      .filter((c) => Array.isArray(c.data.participants) && c.data.participants.includes(id))
      .map((c) => mapChatToAdminItem(c.id, c.data))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const messageCount = messagesRaw.filter((m) => m.data.senderId === id).length;

    const blockedUids = Array.isArray(userDoc.data.blockedUsers)
      ? (userDoc.data.blockedUsers as string[])
      : [];

    return adminJson({
      ...mapUserToAdmin(userDoc.id, userDoc.data),
      conversationCount: userChats.length,
      messageCount,
      blockedUserIds: blockedUids,
      recentConversations: userChats.slice(0, 10),
    });
  } catch (error) {
    console.error(`Admin GET /users/${id} error:`, error);
    return adminError('Failed to fetch user', 500, formatDbErrorMessage(error));
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  if (!isValidFirestoreId(id)) {
    return adminError('Invalid user ID', 400);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return adminError('Invalid JSON body', 400);
  }

  const updates: Record<string, unknown> = {};

  if (body.status !== undefined) {
    if (typeof body.status !== 'string' || !VALID_USER_STATUSES.has(body.status as AdminUserStatus)) {
      return adminError(
        'Invalid status value',
        400,
        'Allowed values: Active, Pending Approval, Rejected, Suspended'
      );
    }
    updates.status = body.status;
  }

  if (typeof body.name === 'string' && body.name.trim()) {
    updates.name = body.name.trim().slice(0, 80);
  }

  if (typeof body.email === 'string' && body.email.trim()) {
    updates.email = body.email.trim();
  }

  if (typeof body.role === 'string' && ['Admin', 'Manager', 'Member', 'Free User'].includes(body.role)) {
    updates.role = body.role;
  }

  if (typeof body.statusMessage === 'string') {
    updates.statusMessage = body.statusMessage.trim().slice(0, 120);
  }

  if (typeof body.suspensionReason === 'string') {
    updates.suspensionReason = body.suspensionReason.trim().slice(0, 300);
  }

  if (Object.keys(updates).length === 0) {
    return adminError('No valid fields provided to update', 400);
  }

  try {
    const existing = await getDocument('users', id);
    if (!existing) {
      return adminError('User not found', 404);
    }

    await updateDocument('users', id, updates);
    const updated = await getDocument('users', id);
    return adminJson(mapUserToAdmin(updated!.id, updated!.data));
  } catch (error) {
    console.error(`Admin PATCH /users/${id} error:`, error);
    return adminError('Failed to update user', 500, formatDbErrorMessage(error));
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  if (!isValidFirestoreId(id)) {
    return adminError('Invalid user ID', 400);
  }

  try {
    const existing = await getDocument('users', id);
    if (!existing) {
      return adminError('User not found', 404);
    }

    await deleteDocument('users', id);
    const authUserDeleted = await tryDeleteAuthUser(id);

    return adminJson({
      message: 'User deleted successfully',
      id,
      authUserDeleted,
    });
  } catch (error) {
    console.error(`Admin DELETE /users/${id} error:`, error);
    return adminError('Failed to delete user', 500, formatDbErrorMessage(error));
  }
}
