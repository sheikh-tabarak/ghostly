import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { formatDbErrorMessage, listCollection } from '@/lib/adminDb';
import {
  parseListQuery,
  PLATFORM_ID,
  sortAndPaginate,
  toIsoString,
  type AdminBlockDTO,
} from '@/lib/adminMappers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return adminOptions();
}

export async function GET(request: NextRequest) {
  try {
    const unauthorized = requireAdminAuth(request);
    if (unauthorized) return unauthorized;

    const { searchParams } = new URL(request.url);
    const { search, sortBy, sortOrder, page, limit } = parseListQuery(searchParams);

    const users = await listCollection('users');
    const userById = new Map(users.map((u) => [u.id, u.data]));

    const blocks: AdminBlockDTO[] = [];
    for (const u of users) {
      const blockedList = Array.isArray(u.data.blockedUsers) ? u.data.blockedUsers : [];
      const blockerName = String(u.data.name || u.data.username || u.id.slice(0, 8));
      const blockerUsername = u.data.username ? `@${u.data.username}` : '';

      for (const blockedUid of blockedList) {
        if (typeof blockedUid !== 'string' || !blockedUid) continue;
        const target = userById.get(blockedUid);
        const blockedName = target
          ? String(target.name || target.username || blockedUid.slice(0, 8))
          : `Deleted user (${blockedUid.slice(0, 6)})`;
        const blockedUsername = target?.username ? `@${target.username}` : '';

        blocks.push({
          id: `${u.id}__${blockedUid}`,
          platformId: PLATFORM_ID,
          blockerId: u.id,
          blockerName,
          blockerUsername,
          blockedId: blockedUid,
          blockedName,
          blockedUsername,
          status: 'Active',
          createdAt: toIsoString(u.data.updatedAt || u.data.createdAt),
        });
      }
    }

    const counts = {
      all: blocks.length,
      active: blocks.length,
    };

    let filtered = blocks;
    if (search) {
      filtered = filtered.filter(
        (b) =>
          b.blockerName.toLowerCase().includes(search) ||
          b.blockerUsername.toLowerCase().includes(search) ||
          b.blockedName.toLowerCase().includes(search) ||
          b.blockedUsername.toLowerCase().includes(search) ||
          b.blockerId.toLowerCase().includes(search) ||
          b.blockedId.toLowerCase().includes(search)
      );
    }

    const result = sortAndPaginate(
      filtered as unknown as Record<string, unknown>[],
      page,
      limit,
      sortBy,
      sortOrder,
      'blockerName'
    );

    return adminJson({
      ...result,
      counts,
    });
  } catch (error) {
    console.error('Admin GET /blocks error:', error);
    return adminError('Failed to fetch blocked pairs', 500, formatDbErrorMessage(error));
  }
}
