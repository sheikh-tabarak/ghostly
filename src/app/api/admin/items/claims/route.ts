import { NextRequest } from 'next/server';
import { adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return adminOptions();
}

export async function GET(request: NextRequest) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  // Claims are not applicable for Ghostly conversations.
  return adminJson([]);
}
