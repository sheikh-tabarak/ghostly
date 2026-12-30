import { NextRequest } from 'next/server';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { formatDbErrorMessage, listCollection } from '@/lib/adminDb';
import { mapUserToAdmin, parseListQuery, sortAndPaginate } from '@/lib/adminMappers';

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
    const { search, status, sortBy, sortOrder, page, limit } = parseListQuery(searchParams);
    const onlineFilter = (searchParams.get('online') || '').trim().toLowerCase();

    const docs = await listCollection('users');
    const allUsers = docs.map((d) => mapUserToAdmin(d.id, d.data));

    const counts = {
      all: allUsers.length,
      active: allUsers.filter((u) => u.status === 'Active').length,
      suspended: allUsers.filter((u) => u.status === 'Suspended').length,
      pending: allUsers.filter((u) => u.status === 'Pending Approval').length,
      rejected: allUsers.filter((u) => u.status === 'Rejected').length,
      online: allUsers.filter((u) => u.online).length,
    };

    let filtered = allUsers;

    if (search) {
      filtered = filtered.filter(
        (u) =>
          u.name.toLowerCase().includes(search) ||
          u.username.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search) ||
          u.id.toLowerCase().includes(search)
      );
    }

    if (status && status !== 'all') {
      filtered = filtered.filter((u) => u.status.toLowerCase() === status);
    }

    if (onlineFilter === 'true' || onlineFilter === 'false') {
      const wantOnline = onlineFilter === 'true';
      filtered = filtered.filter((u) => u.online === wantOnline);
    }

    const result = sortAndPaginate(
      filtered as unknown as Record<string, unknown>[],
      page,
      limit,
      sortBy,
      sortOrder,
      'createdAt'
    );

    return adminJson({
      ...result,
      counts,
    });
  } catch (error) {
    console.error('Admin GET /users error:', error);
    return adminError('Failed to fetch users', 500, formatDbErrorMessage(error));
  }
}
