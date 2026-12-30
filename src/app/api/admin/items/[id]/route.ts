import { NextRequest } from 'next/server';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
  type FieldValue,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import {
  isValidFirestoreId,
  mapChatToAdminItem,
  VALID_ITEM_STATUSES,
  type AdminItemStatus,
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
    const chatRef = doc(db, 'chats', id);
    const snap = await getDoc(chatRef);
    if (!snap.exists()) {
      return adminError('Conversation not found', 404);
    }

    const messagesSnap = await getDocs(collection(db, 'chats', id, 'messages'));
    const item = mapChatToAdminItem(snap.id, snap.data() as Record<string, unknown>);
    return adminJson({
      ...item,
      messageCount: messagesSnap.size,
    });
  } catch (error) {
    console.error(`Admin GET /items/${id} error:`, error);
    return adminError('Failed to fetch conversation', 500);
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

  const updates: Record<string, FieldValue | string | undefined> = {};

  if (body.status !== undefined) {
    if (typeof body.status !== 'string' || !VALID_ITEM_STATUSES.has(body.status as AdminItemStatus)) {
      return adminError(
        'Invalid status value',
        400,
        'Allowed values: Approved, Pending, Rejected'
      );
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

  updates.updatedAt = serverTimestamp();

  try {
    const chatRef = doc(db, 'chats', id);
    const snap = await getDoc(chatRef);
    if (!snap.exists()) {
      return adminError('Conversation not found', 404);
    }

    await updateDoc(chatRef, updates);
    const updatedSnap = await getDoc(chatRef);
    return adminJson(
      mapChatToAdminItem(updatedSnap.id, updatedSnap.data() as Record<string, unknown>)
    );
  } catch (error) {
    console.error(`Admin PATCH /items/${id} error:`, error);
    return adminError('Failed to update conversation', 500);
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
    const chatRef = doc(db, 'chats', id);
    const snap = await getDoc(chatRef);
    if (!snap.exists()) {
      return adminError('Conversation not found', 404);
    }

    const messagesSnap = await getDocs(collection(db, 'chats', id, 'messages'));
    await Promise.all(messagesSnap.docs.map((m) => deleteDoc(m.ref)));
    await deleteDoc(chatRef);

    return adminJson({
      message: 'Conversation deleted successfully',
      id,
      deletedMessages: messagesSnap.size,
    });
  } catch (error) {
    console.error(`Admin DELETE /items/${id} error:`, error);
    return adminError('Failed to delete conversation', 500);
  }
}
