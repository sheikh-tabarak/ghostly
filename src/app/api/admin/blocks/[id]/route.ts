import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { formatDbErrorMessage, getDocument, removeArrayElement } from '@/lib/adminDb';
import { isValidFirestoreId } from '@/lib/adminMappers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

function splitBlockId(rawId: string): { blockerId: string; blockedId: string } | null {
  const sep = rawId.lastIndexOf('__');
  if (sep <= 0) return null;
  const blockerId = rawId.slice(0, sep);
  const blockedId = rawId.slice(sep + 2);
  if (!isValidFirestoreId(blockerId) || !isValidFirestoreId(blockedId)) return null;
  return { blockerId, blockedId };
}

export async function OPTIONS() {
  return adminOptions();
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  const parsed = splitBlockId(id);
  if (!parsed) {
    return adminError('Invalid block ID', 400, 'Expected composite ID format "<blockerUid>__<blockedUid>".');
  }

  try {
    const blocker = await getDocument('users', parsed.blockerId);
    if (!blocker) return adminError('Blocker user not found', 404);

    await removeArrayElement('users', parsed.blockerId, 'blockedUsers', parsed.blockedId);

    return adminJson({
      message: 'Block relationship removed successfully',
      id,
      blockerId: parsed.blockerId,
      blockedId: parsed.blockedId,
    });
  } catch (error) {
    console.error(`Admin DELETE /blocks/${id} error:`, error);
    return adminError('Failed to remove block', 500, formatDbErrorMessage(error));
  }
}
