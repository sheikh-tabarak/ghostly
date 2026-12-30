import { cert, getApps as getAdminApps, initializeApp as initAdminApp, type App as AdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import {
  FieldValue as AdminFieldValue,
  getFirestore as getAdminFirestore,
  type Firestore as AdminFirestore,
} from 'firebase-admin/firestore';
import {
  arrayRemove as clientArrayRemove,
  collection as clientCollection,
  collectionGroup as clientCollectionGroup,
  deleteDoc as clientDeleteDoc,
  doc as clientDoc,
  getDoc as clientGetDoc,
  getDocs as clientGetDocs,
  serverTimestamp as clientServerTimestamp,
  setDoc as clientSetDoc,
  updateDoc as clientUpdateDoc,
  type FieldValue as ClientFieldValue,
} from 'firebase/firestore';
import { db as clientDb } from './firebase';

export interface DbDoc {
  id: string;
  data: Record<string, unknown>;
}

export interface SubDbDoc {
  id: string;
  parentId: string;
  data: Record<string, unknown>;
}

let cachedAdminApp: AdminApp | null | undefined;
let cachedAdminDb: AdminFirestore | null = null;

function getAdminAppInstance(): AdminApp | null {
  if (cachedAdminApp !== undefined) return cachedAdminApp;

  try {
    const existing = getAdminApps();
    if (existing.length > 0) {
      cachedAdminApp = existing[0];
      return cachedAdminApp;
    }

    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
    if (serviceAccountJson) {
      const parsed = JSON.parse(serviceAccountJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        cachedAdminApp = initAdminApp({
          credential: cert({
            projectId: parsed.project_id,
            clientEmail: parsed.client_email,
            privateKey: parsed.private_key.replace(/\\n/g, '\n'),
          }),
        });
        return cachedAdminApp;
      }
    }

    const projectId =
      process.env.FIREBASE_PROJECT_ID?.trim() ||
      process.env.NEXT_PUBLIC_FIREBASE_projectId?.trim();
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n').trim();

    if (projectId && clientEmail && privateKey) {
      cachedAdminApp = initAdminApp({
        credential: cert({ projectId, clientEmail, privateKey }),
      });
      return cachedAdminApp;
    }
  } catch (err) {
    console.error('Failed to initialize firebase-admin:', err);
  }

  cachedAdminApp = null;
  return null;
}

function getAdminFirestoreInstance(): AdminFirestore | null {
  if (cachedAdminDb) return cachedAdminDb;
  const app = getAdminAppInstance();
  if (!app) return null;
  cachedAdminDb = getAdminFirestore(app);
  return cachedAdminDb;
}

export function getAdminDbMode(): 'firebase-admin' | 'firebase-client' {
  return getAdminFirestoreInstance() ? 'firebase-admin' : 'firebase-client';
}

export function formatDbErrorMessage(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error || 'Database error');
  if (msg.toLowerCase().includes('missing or insufficient permissions') || msg.toLowerCase().includes('permission_denied')) {
    return 'Firestore Security Rules denied unauthenticated server access. Add FIREBASE_SERVICE_ACCOUNT_KEY (or FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY) to Ghostly env vars so firebase-admin can access Firestore.';
  }
  return msg;
}

export async function listCollection(name: string): Promise<DbDoc[]> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    const snap = await adminDb.collection(name).get();
    return snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
  }
  const snap = await clientGetDocs(clientCollection(clientDb, name));
  return snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
}

export async function listSubcollection(
  parentCollection: string,
  parentId: string,
  subName: string
): Promise<DbDoc[]> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    const snap = await adminDb
      .collection(parentCollection)
      .doc(parentId)
      .collection(subName)
      .get();
    return snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
  }
  const snap = await clientGetDocs(clientCollection(clientDb, parentCollection, parentId, subName));
  return snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
}

export async function listCollectionGroup(subName: string): Promise<SubDbDoc[]> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    const snap = await adminDb.collectionGroup(subName).get();
    return snap.docs.map((d) => ({
      id: d.id,
      parentId: d.ref.parent.parent?.id || '',
      data: d.data() as Record<string, unknown>,
    }));
  }
  const snap = await clientGetDocs(clientCollectionGroup(clientDb, subName));
  return snap.docs.map((d) => ({
    id: d.id,
    parentId: d.ref.parent.parent?.id || '',
    data: d.data() as Record<string, unknown>,
  }));
}

export async function getDocument(col: string, id: string): Promise<DbDoc | null> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    const snap = await adminDb.collection(col).doc(id).get();
    return snap.exists ? { id: snap.id, data: snap.data() as Record<string, unknown> } : null;
  }
  const snap = await clientGetDoc(clientDoc(clientDb, col, id));
  return snap.exists() ? { id: snap.id, data: snap.data() as Record<string, unknown> } : null;
}

export async function getSubDocument(
  parentCollection: string,
  parentId: string,
  subName: string,
  docId: string
): Promise<DbDoc | null> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    const snap = await adminDb
      .collection(parentCollection)
      .doc(parentId)
      .collection(subName)
      .doc(docId)
      .get();
    return snap.exists ? { id: snap.id, data: snap.data() as Record<string, unknown> } : null;
  }
  const snap = await clientGetDoc(clientDoc(clientDb, parentCollection, parentId, subName, docId));
  return snap.exists() ? { id: snap.id, data: snap.data() as Record<string, unknown> } : null;
}

export async function setDocument(
  col: string,
  id: string,
  data: Record<string, unknown>,
  touchTimestamps = true
): Promise<void> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    const payload = touchTimestamps
      ? {
          ...data,
          createdAt: data.createdAt ?? AdminFieldValue.serverTimestamp(),
          updatedAt: AdminFieldValue.serverTimestamp(),
          ...(data.lastMessageTimestamp === '__NOW__'
            ? { lastMessageTimestamp: AdminFieldValue.serverTimestamp() }
            : {}),
        }
      : data;
    await adminDb.collection(col).doc(id).set(payload);
    return;
  }
  const payload = touchTimestamps
    ? {
        ...data,
        createdAt: data.createdAt ?? clientServerTimestamp(),
        updatedAt: clientServerTimestamp(),
        ...(data.lastMessageTimestamp === '__NOW__'
          ? { lastMessageTimestamp: clientServerTimestamp() }
          : {}),
      }
    : data;
  await clientSetDoc(clientDoc(clientDb, col, id), payload);
}

export async function updateDocument(
  col: string,
  id: string,
  updates: Record<string, unknown>,
  touchUpdatedAt = true
): Promise<void> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    const payload = touchUpdatedAt
      ? { ...updates, updatedAt: AdminFieldValue.serverTimestamp() }
      : updates;
    await adminDb.collection(col).doc(id).update(payload);
    return;
  }
  const payload: Record<string, ClientFieldValue | string | number | boolean | null | undefined> = {};
  for (const [k, v] of Object.entries(updates)) {
    payload[k] = v as ClientFieldValue | string | number | boolean | null | undefined;
  }
  if (touchUpdatedAt) {
    payload.updatedAt = clientServerTimestamp();
  }
  await clientUpdateDoc(clientDoc(clientDb, col, id), payload);
}

export async function updateSubDocument(
  parentCollection: string,
  parentId: string,
  subName: string,
  docId: string,
  updates: Record<string, unknown>
): Promise<void> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    await adminDb
      .collection(parentCollection)
      .doc(parentId)
      .collection(subName)
      .doc(docId)
      .update(updates);
    return;
  }
  const payload: Record<string, ClientFieldValue | string | number | boolean | null | undefined> = {};
  for (const [k, v] of Object.entries(updates)) {
    payload[k] = v as ClientFieldValue | string | number | boolean | null | undefined;
  }
  await clientUpdateDoc(
    clientDoc(clientDb, parentCollection, parentId, subName, docId),
    payload
  );
}

export async function deleteDocument(col: string, id: string): Promise<void> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    await adminDb.collection(col).doc(id).delete();
    return;
  }
  await clientDeleteDoc(clientDoc(clientDb, col, id));
}

export async function deleteSubDocument(
  parentCollection: string,
  parentId: string,
  subName: string,
  docId: string
): Promise<void> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    await adminDb
      .collection(parentCollection)
      .doc(parentId)
      .collection(subName)
      .doc(docId)
      .delete();
    return;
  }
  await clientDeleteDoc(clientDoc(clientDb, parentCollection, parentId, subName, docId));
}

export async function deleteSubcollection(
  parentCollection: string,
  parentId: string,
  subName: string
): Promise<number> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    const snap = await adminDb
      .collection(parentCollection)
      .doc(parentId)
      .collection(subName)
      .get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
    return snap.size;
  }
  const snap = await clientGetDocs(clientCollection(clientDb, parentCollection, parentId, subName));
  await Promise.all(snap.docs.map((d) => clientDeleteDoc(d.ref)));
  return snap.size;
}

export async function removeArrayElement(
  col: string,
  id: string,
  field: string,
  value: string
): Promise<void> {
  const adminDb = getAdminFirestoreInstance();
  if (adminDb) {
    await adminDb
      .collection(col)
      .doc(id)
      .update({
        [field]: AdminFieldValue.arrayRemove(value),
        updatedAt: AdminFieldValue.serverTimestamp(),
      });
    return;
  }
  await clientUpdateDoc(clientDoc(clientDb, col, id), {
    [field]: clientArrayRemove(value),
    updatedAt: clientServerTimestamp(),
  });
}

export async function tryDeleteAuthUser(uid: string): Promise<boolean> {
  const app = getAdminAppInstance();
  if (!app) return false;
  try {
    await getAdminAuth(app).deleteUser(uid);
    return true;
  } catch {
    return false;
  }
}
