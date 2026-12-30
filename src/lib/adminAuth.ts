import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

export const ADMIN_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export interface AdminJwtPayload {
  sub?: string;
  role?: string;
  platform?: string;
  iss?: string;
  iat?: number;
  exp?: number;
}

function base64UrlToBuffer(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyHs256Jwt(token: string, secret: string): AdminJwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  if (!headerB64 || !payloadB64 || !signatureB64) return null;

  try {
    const header = JSON.parse(base64UrlToBuffer(headerB64).toString('utf8')) as {
      alg?: string;
      typ?: string;
    };
    if (header.alg !== 'HS256') return null;

    const signingInput = `${headerB64}.${payloadB64}`;
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(signingInput)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

    if (!timingSafeEqualStr(signatureB64, expectedSig)) return null;

    const payload = JSON.parse(
      base64UrlToBuffer(payloadB64).toString('utf8')
    ) as AdminJwtPayload;

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp === 'number' && payload.exp <= now) {
      return null;
    }

    if (payload.role && payload.role !== 'admin') {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function adminOptions(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: ADMIN_CORS_HEADERS,
  });
}

export function adminJson<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: ADMIN_CORS_HEADERS,
  });
}

export function adminError(
  error: string,
  status = 500,
  message?: string
): NextResponse {
  return NextResponse.json(
    message ? { error, message } : { error },
    {
      status,
      headers: ADMIN_CORS_HEADERS,
    }
  );
}

/**
 * Validates `Authorization: Bearer <TOKEN>` against `ADMIN_JWT_TOKEN`
 * (timing-safe exact match) or HS256 signature verified with `ADMIN_API_SECRET_KEY`.
 * Returns `null` when authorized, or a `401` NextResponse when unauthorized.
 */
export function requireAdminAuth(request: NextRequest): NextResponse | null {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return adminError('Unauthorized: Invalid or missing Bearer token', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return adminError('Unauthorized: Invalid or missing Bearer token', 401);
  }

  const configuredToken = process.env.ADMIN_JWT_TOKEN?.trim();
  const configuredSecret = process.env.ADMIN_API_SECRET_KEY?.trim();

  if (!configuredToken && !configuredSecret) {
    return adminError(
      'Admin API is not configured on the server',
      500,
      'Set ADMIN_API_SECRET_KEY and ADMIN_JWT_TOKEN environment variables.'
    );
  }

  if (configuredToken && timingSafeEqualStr(token, configuredToken)) {
    return null;
  }

  if (configuredSecret) {
    const payload = verifyHs256Jwt(token, configuredSecret);
    if (payload) {
      return null;
    }
  }

  return adminError('Unauthorized: Invalid or missing Bearer token', 401);
}
