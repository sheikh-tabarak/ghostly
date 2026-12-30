import { NextRequest } from 'next/server';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { adminError, adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { mapUserToAdmin } from '@/lib/adminMappers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return adminOptions();
}

export async function GET(request: NextRequest) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || searchParams.get('q') || '').trim().toLowerCase();
    const statusFilter = (searchParams.get('status') || '').trim().toLowerCase();
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const rawLimit = parseInt(searchParams.get('limit') || '100', 10);
    const limit = Math.min(500, Math.max(1, isNaN(rawLimit) ? 100 : rawLimit));

    const snap = await getDocs(collection(db, 'users'));
    let users = snap.docs.map((docSnap) =>
      mapUserToAdmin(docSnap.id, docSnap.data() as Record<string, unknown>)
    );

    if (search) {
      users = users.filter(
        (u) =>
          u.name.toLowerCase().includes(search) ||
          u.username.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search) ||
          u.id.toLowerCase().includes(search)
      );
    }

    if (statusFilter && statusFilter !== 'all') {
      users = users.filter((u) => u.status.toLowerCase() === statusFilter);
    }

    users.sort((a, b) => (b.registeredDate || '').localeCompare(a.registeredDate || ''));

    const start = (page - 1) * limit;
    return adminJson(users.slice(start, start + limit));
  } catch (error) {
    console.error('Admin GET /users error:', error);
    return adminError(
      'Failed to fetch users',
      500,
      error instanceof Error ? error.message : 'Unexpected Firestore error.'
    );
  }
}
