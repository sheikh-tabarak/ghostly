import type { App as AdminApp } from 'firebase-admin/app';
import type { Firestore as AdminFirestore } from 'firebase-admin/firestore';

export interface DbDoc {
  id: string;
  data: Record<string, unknown>;
}

export interface SubDbDoc {
  id: string;
  parentId: string;
  data: Record<string, unknown>;
}

interface ParsedServiceAccount {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

let cachedAdminApp: AdminApp | null = null;
let cachedAdminDb: AdminFirestore | null = null;

function stripOuterQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function normalizePrivateKey(rawKey: string): string {
  return stripOuterQuotes(rawKey).replace(/\\n/g, '\n');
}

function parseServiceAccountFromEnv(): ParsedServiceAccount {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

  if (rawJson && rawJson.trim()) {
    const trimmed = rawJson.trim();
    const candidates = [trimmed, stripOuterQuotes(trimmed)];

    // Handle double-escaped JSON strings sometimes created by env dashboards
    if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
      try {
        const unwrapped = JSON.parse(trimmed);
        if (typeof unwrapped === 'string') candidates.push(unwrapped);
      } catch {
        // Ignore unwrap failure and proceed to main parse
      }
    }

    let lastParseError = 'Unknown parse error';
    for (const candidate of candidates) {
      try {
        const parsed = JSON.parse(candidate) as {
          project_id?: string;
          client_email?: string;
          private_key?: string;
        };

        const missing: string[] = [];
        if (!parsed.project_id) missing.push('project_id');
        if (!parsed.client_email) missing.push('client_email');
        if (!parsed.private_key) missing.push('private_key');

        if (missing.length > 0) {
          throw new Error(
            `FIREBASE_SERVICE_ACCOUNT_KEY parsed as JSON but is missing required fields: ${missing.join(', ')}`
          );
        }

        return {
          projectId: parsed.project_id!,
          clientEmail: parsed.client_email!,
          privateKey: normalizePrivateKey(parsed.private_key!),
        };
      } catch (err) {
        lastParseError = err instanceof Error ? err.message : String(err);
      }
    }

    throw new Error(
      `Invalid FIREBASE_SERVICE_ACCOUNT_KEY format (envPresent=true, length=${trimmed.length}, parseError="${lastParseError}"). Provide raw minified JSON without wrapping quotes.`
    );
  }

  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_projectId ||
    ''
  ).trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY || '';

  const missingVars: string[] = [];
  if (!projectId) missingVars.push('FIREBASE_PROJECT_ID');
  if (!clientEmail) missingVars.push('FIREBASE_CLIENT_EMAIL');
  if (!privateKeyRaw.trim()) missingVars.push('FIREBASE_PRIVATE_KEY');

  if (missingVars.length > 0) {
    throw new Error(
      `Firebase Admin credentials missing on server. Set FIREBASE_SERVICE_ACCOUNT_KEY or all of: ${missingVars.join(', ')}`
    );
  }

  return {
    projectId: stripOuterQuotes(projectId),
    clientEmail: stripOuterQuotes(clientEmail),
    privateKey: normalizePrivateKey(privateKeyRaw),
  };
}

/**
 * Lazy-loads firebase-admin only at request time inside handlers
 * so missing/malformed env vars never crash module import with HTML 500.
 */
async function getAdminApp(): Promise<AdminApp> {
  if (cachedAdminApp) return cachedAdminApp;

  const { cert, getApp, getApps, initializeApp } = await import('firebase-admin/app');

  if (getApps().length > 0) {
    cachedAdminApp = getApp();
    return cachedAdminApp;
  }

  const sa = parseServiceAccountFromEnv();

  cachedAdminApp = initializeApp({
    credential: cert({
      projectId: sa.projectId,
      clientEmail: sa.clientEmail,
      privateKey: sa.privateKey,
    }),
  });

  return cachedAdminApp;
}

export async function getAdminDb(): Promise<AdminFirestore> {
  if (cachedAdminDb) return cachedAdminDb;
  const app = await getAdminApp();
  const { getFirestore } = await import('firebase-admin/firestore');
  cachedAdminDb = getFirestore(app);
  return cachedAdminDb;
}

export function getAdminDbMode(): 'firebase-admin' | 'unconfigured' {
  const hasJson = !!process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  const hasSplit =
    !!(process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_projectId)?.trim() &&
    !!process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
    !!process.env.FIREBASE_PRIVATE_KEY?.trim();
  return hasJson || hasSplit ? 'firebase-admin' : 'unconfigured';
}

export function formatDbErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error || 'Unknown database error');
}

export async function listCollection(name: string): Promise<DbDoc[]> {
  const db = await getAdminDb();
  const snap = await db.collection(name).get();
  return snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
}

export async function listSubcollection(
  parentCollection: string,
  parentId: string,
  subName: string
): Promise<DbDoc[]> {
  const db = await getAdminDb();
  const snap = await db.collection(parentCollection).doc(parentId).collection(subName).get();
  return snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
}

export async function listCollectionGroup(subName: string): Promise<SubDbDoc[]> {
  const db = await getAdminDb();
  const snap = await db.collectionGroup(subName).get();
  return snap.docs.map((d) => ({
    id: d.id,
    parentId: d.ref.parent.parent?.id || '',
    data: d.data() as Record<string, unknown>,
  }));
}

export async function getDocument(col: string, id: string): Promise<DbDoc | null> {
  const db = await getAdminDb();
  const snap = await db.collection(col).doc(id).get();
  return snap.exists ? { id: snap.id, data: snap.data() as Record<string, unknown> } : null;
}

export async function getSubDocument(
  parentCollection: string,
  parentId: string,
  subName: string,
  docId: string
): Promise<DbDoc | null> {
  const db = await getAdminDb();
  const snap = await db
    .collection(parentCollection)
    .doc(parentId)
    .collection(subName)
    .doc(docId)
    .get();
  return snap.exists ? { id: snap.id, data: snap.data() as Record<string, unknown> } : null;
}

export async function setDocument(
  col: string,
  id: string,
  data: Record<string, unknown>,
  touchTimestamps = true
): Promise<void> {
  const db = await getAdminDb();
  const { FieldValue } = await import('firebase-admin/firestore');
  const payload = touchTimestamps
    ? {
        ...data,
        createdAt: data.createdAt ?? FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        ...(data.lastMessageTimestamp === '__NOW__'
          ? { lastMessageTimestamp: FieldValue.serverTimestamp() }
          : {}),
      }
    : data;
  await db.collection(col).doc(id).set(payload);
}

export async function updateDocument(
  col: string,
  id: string,
  updates: Record<string, unknown>,
  touchUpdatedAt = true
): Promise<void> {
  const db = await getAdminDb();
  const { FieldValue } = await import('firebase-admin/firestore');
  const payload = touchUpdatedAt
    ? { ...updates, updatedAt: FieldValue.serverTimestamp() }
    : updates;
  await db.collection(col).doc(id).update(payload);
}

export async function updateSubDocument(
  parentCollection: string,
  parentId: string,
  subName: string,
  docId: string,
  updates: Record<string, unknown>
): Promise<void> {
  const db = await getAdminDb();
  await db
    .collection(parentCollection)
    .doc(parentId)
    .collection(subName)
    .doc(docId)
    .update(updates);
}

export async function deleteDocument(col: string, id: string): Promise<void> {
  const db = await getAdminDb();
  await db.collection(col).doc(id).delete();
}

export async function deleteSubDocument(
  parentCollection: string,
  parentId: string,
  subName: string,
  docId: string
): Promise<void> {
  const db = await getAdminDb();
  await db
    .collection(parentCollection)
    .doc(parentId)
    .collection(subName)
    .doc(docId)
    .delete();
}

export async function deleteSubcollection(
  parentCollection: string,
  parentId: string,
  subName: string
): Promise<number> {
  const db = await getAdminDb();
  const snap = await db.collection(parentCollection).doc(parentId).collection(subName).get();
  await Promise.all(snap.docs.map((d) => d.ref.delete()));
  return snap.size;
}

export async function removeArrayElement(
  col: string,
  id: string,
  field: string,
  value: string
): Promise<void> {
  const db = await getAdminDb();
  const { FieldValue } = await import('firebase-admin/firestore');
  await db
    .collection(col)
    .doc(id)
    .update({
      [field]: FieldValue.arrayRemove(value),
      updatedAt: FieldValue.serverTimestamp(),
    });
}

export async function tryDeleteAuthUser(uid: string): Promise<boolean> {
  try {
    const app = await getAdminApp();
    const { getAuth } = await import('firebase-admin/auth');
    await getAuth(app).deleteUser(uid);
    return true;
  } catch {
    return false;
  }
}
