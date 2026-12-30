import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { formatDbErrorMessage, getDocument, updateDocument } from '@/lib/adminDb';
import { isValidFirestoreId, mapUserToAdmin } from '@/lib/adminMappers';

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
    return adminError('Invalid user ID', 400);
  }

  try {
    const existing = await getDocument('users', id);
    if (!existing) return adminError('User not found', 404);

    await updateDocument('users', id, {
      status: 'Active',
      suspensionReason: '',
    });
    const updated = await getDocument('users', id);
    return adminJson({
      ...mapUserToAdmin(updated!.id, updated!.data),
      message: 'User unsuspended successfully',
    });
  } catch (error) {
    console.error(`Admin POST /users/${id}/unsuspend error:`, error);
    return adminError('Failed to unsuspend user', 500, formatDbErrorMessage(error));
  }
}
