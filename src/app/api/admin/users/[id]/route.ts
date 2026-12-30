import { NextRequest } from 'next/server';
import { deleteDoc, doc, getDoc, serverTimestamp, updateDoc, type FieldValue } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import {
  isValidFirestoreId,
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
    const snap = await getDoc(doc(db, 'users', id));
    if (!snap.exists()) {
      return adminError('User not found', 404);
    }
    return adminJson(mapUserToAdmin(snap.id, snap.data() as Record<string, unknown>));
  } catch (error) {
    console.error(`Admin GET /users/${id} error:`, error);
    return adminError('Failed to fetch user', 500);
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

  const updates: Record<string, FieldValue | string | undefined> = {};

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

  if (Object.keys(updates).length === 0) {
    return adminError('No valid fields provided to update', 400);
  }

  updates.updatedAt = serverTimestamp();

  try {
    const userRef = doc(db, 'users', id);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      return adminError('User not found', 404);
    }

    await updateDoc(userRef, updates);
    const updatedSnap = await getDoc(userRef);
    return adminJson(mapUserToAdmin(updatedSnap.id, updatedSnap.data() as Record<string, unknown>));
  } catch (error) {
    console.error(`Admin PATCH /users/${id} error:`, error);
    return adminError(
      'Failed to update user',
      500,
      error instanceof Error ? error.message : 'Unexpected Firestore error.'
    );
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
    const userRef = doc(db, 'users', id);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      return adminError('User not found', 404);
    }

    await deleteDoc(userRef);
    return adminJson({
      message: 'User deleted successfully',
      id,
    });
  } catch (error) {
    console.error(`Admin DELETE /users/${id} error:`, error);
    return adminError(
      'Failed to delete user',
      500,
      error instanceof Error ? error.message : 'Unexpected Firestore error.'
    );
  }
}
