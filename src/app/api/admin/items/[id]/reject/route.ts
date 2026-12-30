import { NextRequest } from 'next/server';
import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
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

  let reason = '';
  try {
    const body = (await request.json()) as { reason?: unknown };
    if (typeof body?.reason === 'string') {
      reason = body.reason.trim().slice(0, 300);
    }
  } catch {
    // Empty body is valid
  }

  try {
    const chatRef = doc(db, 'chats', id);
    const snap = await getDoc(chatRef);
    if (!snap.exists()) {
      return adminError('Conversation not found', 404);
    }

    await updateDoc(chatRef, {
      status: 'Rejected',
      rejectionReason: reason,
      updatedAt: serverTimestamp(),
    });

    const updatedSnap = await getDoc(chatRef);
    return adminJson({
      ...mapChatToAdminItem(updatedSnap.id, updatedSnap.data() as Record<string, unknown>),
      message: 'Conversation rejected successfully',
    });
  } catch (error) {
    console.error(`Admin POST /items/${id}/reject error:`, error);
    return adminError('Failed to reject conversation', 500);
  }
}
