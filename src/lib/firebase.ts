import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { CareerWorkspaceState, DeepResearchReport, ResearchCitation } from '../types/career';
import { getDynamicReadinessScore } from './metrics';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  await syncUserAccount(credential.user);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function clampStr(value: string | undefined, maxLen: number, fallback = ''): string {
  const clean = (value || fallback).trim();
  return clean.length > maxLen ? clean.slice(0, maxLen) : clean;
}

function sanitizeSafeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

export async function syncUserAccount(user: User): Promise<void> {
  const accountPath = `users/${user.uid}/private/account`;
  const accountRef = doc(db, 'users', user.uid, 'private', 'account');
  try {
    const snap = await getDoc(accountRef);
    const email = clampStr(user.email || undefined, 254, 'unknown@example.com');
    const displayName = clampStr(user.displayName || undefined, 120, 'Student');
    const photoURL = clampStr(user.photoURL || undefined, 500, '');

    if (!snap.exists()) {
      await setDoc(accountRef, {
        uid: user.uid,
        email,
        displayName,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(accountRef, {
        email,
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, accountPath);
  }
}

function sanitizeWorkspaceForFirestore(state: CareerWorkspaceState): CareerWorkspaceState {
  return {
    ...state,
    learningModules: state.learningModules.slice(0, 40),
    sevenDayPlan: state.sevenDayPlan.slice(0, 14),
    projects: state.projects.slice(0, 20),
    weeklyActions: state.weeklyActions.slice(0, 20),
    thisWeekGoal: clampStr(state.thisWeekGoal, 500, 'Complete priority sprint tasks'),
    todayAction: clampStr(state.todayAction, 500, 'Complete today’s focus task'),
    forgeHistory: state.forgeHistory.slice(-80),
    lastUpdated: clampStr(state.lastUpdated || new Date().toISOString(), 64),
  };
}

export async function saveWorkspaceToFirestore(
  uid: string,
  state: CareerWorkspaceState
): Promise<void> {
  const docPath = `users/${uid}/workspaces/primary`;
  const wsRef = doc(db, 'users', uid, 'workspaces', 'primary');
  const sanitized = sanitizeWorkspaceForFirestore(state);
  const readiness = Math.max(0, Math.min(100, getDynamicReadinessScore(sanitized)));
  const studentName = clampStr(sanitized.profile.name, 120, 'Student');
  const targetRole = clampStr(sanitized.profile.targetRole, 120, 'Software Developer');

  try {
    const existingSnap = await getDoc(wsRef);
    if (!existingSnap.exists()) {
      await setDoc(wsRef, {
        ownerUid: uid,
        studentName,
        targetRole,
        readinessScore: readiness,
        isDemo: Boolean(sanitized.isDemo),
        workspaceData: sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(wsRef, {
        studentName,
        targetRole,
        readinessScore: readiness,
        isDemo: Boolean(sanitized.isDemo),
        workspaceData: sanitized,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export function subscribeWorkspace(
  uid: string,
  onData: (state: CareerWorkspaceState | null) => void,
  onError?: (err: Error) => void
): () => void {
  const docPath = `users/${uid}/workspaces/primary`;
  const wsRef = doc(db, 'users', uid, 'workspaces', 'primary');
  return onSnapshot(
    wsRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const data = snapshot.data() as { workspaceData?: CareerWorkspaceState };
      onData(data.workspaceData || null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, docPath);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function saveResearchReportToFirestore(
  uid: string,
  report: {
    id: string;
    interactionId: string;
    query: string;
    status: 'in_progress' | 'completed' | 'failed';
    reportMarkdown: string;
    citations: ResearchCitation[];
  }
): Promise<void> {
  const safeId = sanitizeSafeId(report.id);
  const docPath = `users/${uid}/researchReports/${safeId}`;
  const reportRef = doc(db, 'users', uid, 'researchReports', safeId);

  const citations = report.citations.slice(0, 40).map((c) => ({
    title: clampStr(c.title, 200, 'Source'),
    url: clampStr(c.url, 500, ''),
  }));

  try {
    const snap = await getDoc(reportRef);
    if (!snap.exists()) {
      await setDoc(reportRef, {
        ownerUid: uid,
        interactionId: clampStr(report.interactionId, 200),
        query: clampStr(report.query, 1000, 'Research query'),
        status: report.status,
        reportMarkdown: clampStr(report.reportMarkdown, 120000, ''),
        citations,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data() as { status?: string };
      if (existingData.status === 'in_progress') {
        await updateDoc(reportRef, {
          status: report.status,
          reportMarkdown: clampStr(report.reportMarkdown, 120000, ''),
          citations,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export function subscribeResearchReports(
  uid: string,
  onData: (reports: DeepResearchReport[]) => void,
  onError?: (err: Error) => void
): () => void {
  const colPath = `users/${uid}/researchReports`;
  const q = query(
    collection(db, 'users', uid, 'researchReports'),
    where('ownerUid', '==', uid),
    limit(15)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: DeepResearchReport[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as {
          interactionId?: string;
          query?: string;
          status?: 'in_progress' | 'completed' | 'failed';
          reportMarkdown?: string;
          citations?: ResearchCitation[];
          updatedAt?: { toDate?: () => Date };
        };
        return {
          id: docSnap.id,
          interactionId: d.interactionId || docSnap.id,
          query: d.query || '',
          status: d.status || 'completed',
          reportMarkdown: d.reportMarkdown || '',
          citations: Array.isArray(d.citations) ? d.citations : [],
          steps: [],
          updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : new Date().toISOString(),
        };
      });
      items.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, colPath);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}
