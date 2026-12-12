import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  Timestamp,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import {
  CompanyProfile,
  ConnectionRequest,
  ConnectionStatus,
  ActivityLog,
  ActivityType,
  BusinessRole,
  CompanySize,
} from '../types/coredealing';

const VALID_ROLES: BusinessRole[] = ['Buyer', 'Seller', 'Collaborator'];
const VALID_SIZES: CompanySize[] = ['1-10', '11-50', '51-200', '201-500', '500+'];

function cleanString(val: unknown, maxLen: number, fallback = '', minLen = 0): string {
  const trimmed = typeof val === 'string' ? val.trim() : '';
  const resolved = trimmed.length > 0 && trimmed.length >= minLen ? trimmed : fallback;
  return resolved.slice(0, maxLen);
}

function cleanStringArray(val: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? item.trim().slice(0, maxItemLen) : ''))
    .filter(Boolean)
    .slice(0, maxItems);
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

export function sanitizeCompanyPayload(profile: CompanyProfile, uid: string) {
  const safeId = sanitizeId(profile.id || `comp_${uid}`);
  const safeRoles = (profile.businessRoles || [])
    .filter((r): r is BusinessRole => VALID_ROLES.includes(r))
    .slice(0, 3);
  const safeSize: CompanySize = VALID_SIZES.includes(profile.companySize)
    ? profile.companySize
    : '11-50';

  const offerings = cleanStringArray(profile.offerings, 20, 120);
  const capabilities = cleanStringArray(profile.capabilities, 20, 140);
  const regionsServed = cleanStringArray(profile.regionsServed, 20, 80);
  const certifications = cleanStringArray(profile.certifications, 15, 60);
  const requiredCertifications = cleanStringArray(profile.requiredCertifications, 15, 60);

  const safeName = cleanString(profile.name, 140, 'Untitled Company', 2);
  const safeIndustry = cleanString(profile.industry, 80, 'Food Manufacturing', 2);
  const safeCity = cleanString(profile.city, 80, 'Bhopal', 2);
  const safeState = cleanString(profile.state, 80, 'Madhya Pradesh', 2);
  const trimmedDescription = typeof profile.description === 'string' ? profile.description.trim() : '';
  const safeDescription =
    trimmedDescription.length >= 10
      ? trimmedDescription.slice(0, 1500)
      : `${safeName} operating in ${safeIndustry} from ${safeCity}, ${safeState}.`.slice(0, 1500);

  const safeBudgetMin = Math.max(0, Math.min(1000000000, Number(profile.budgetMinInr) || 0));
  const rawBudgetMax = Math.max(0, Math.min(1000000000, Number(profile.budgetMaxInr) || 0));
  const safeBudgetMax = rawBudgetMax > 0 && rawBudgetMax < safeBudgetMin ? safeBudgetMin : rawBudgetMax;

  return {
    id: safeId,
    ownerId: uid,
    name: safeName,
    representativeName: cleanString(profile.representativeName, 120, 'Business Representative', 1),
    description: safeDescription,
    industry: safeIndustry,
    city: safeCity,
    state: safeState,
    companySize: safeSize,
    businessRoles: safeRoles.length > 0 ? safeRoles : (['Buyer', 'Seller'] as BusinessRole[]),
    offerings: offerings.length > 0 ? offerings : ['B2B Products & Services'],
    capabilities: capabilities.length > 0 ? capabilities : ['Regional B2B fulfillment'],
    requirementSummary: cleanString(profile.requirementSummary, 1000),
    requiredProduct: cleanString(profile.requiredProduct, 200),
    requiredIndustry: cleanString(profile.requiredIndustry, 80),
    requiredQuantity: Math.max(0, Math.min(100000000, Number(profile.requiredQuantity) || 0)),
    requiredQuantityUnit: cleanString(profile.requiredQuantityUnit, 60),
    requiredDeliveryRegion: cleanString(profile.requiredDeliveryRegion, 120),
    requiredCertifications,
    requiredBudgetLabel: cleanString(profile.requiredBudgetLabel, 100),
    moq: Math.max(0, Math.min(100000000, Number(profile.moq) || 0)),
    moqUnit: cleanString(profile.moqUnit, 60, 'units/order'),
    budgetMinInr: safeBudgetMin,
    budgetMaxInr: safeBudgetMax,
    regionsServed: regionsServed.length > 0 ? regionsServed : [safeState],
    certifications,
    isPublicDirectory: true,
    isDemo: false,
  };
}

export async function fetchUserAccount(uid: string) {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertUserAccount(
  uid: string,
  email: string,
  representativeName: string,
  companyId: string
) {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        email: cleanString(email, 200),
        representativeName: cleanString(representativeName, 120, 'Representative'),
        companyId: sanitizeId(companyId),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        representativeName: cleanString(representativeName, 120, 'Representative'),
        companyId: sanitizeId(companyId),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchMyCompany(uid: string): Promise<CompanyProfile | null> {
  const companyId = sanitizeId(`comp_${uid}`);
  const path = `companies/${companyId}`;
  try {
    const snap = await getDoc(doc(db, 'companies', companyId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ...(data as CompanyProfile),
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveMyCompany(profile: CompanyProfile): Promise<CompanyProfile> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not signed in');
  const sanitized = sanitizeCompanyPayload({ ...profile, id: `comp_${uid}` }, uid);
  const path = `companies/${sanitized.id}`;
  try {
    const ref = doc(db, 'companies', sanitized.id);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { id: _id, ownerId: _ownerId, isDemo: _isDemo, ...updatable } = sanitized;
      await updateDoc(ref, {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    }
    const nowIso = new Date().toISOString();
    return {
      ...sanitized,
      createdAt: existing.exists() ? toIsoString(existing.data().createdAt) : nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicCompanies(): Promise<CompanyProfile[]> {
  const path = 'companies';
  try {
    const q = query(
      collection(db, path),
      where('isPublicDirectory', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as CompanyProfile),
        id: d.id,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeConnectionRequests(
  uid: string,
  onChange: (requests: ConnectionRequest[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const path = 'connectionRequests';
  let sentList: ConnectionRequest[] = [];
  let receivedList: ConnectionRequest[] = [];

  const emitMerged = () => {
    const map = new Map<string, ConnectionRequest>();
    for (const item of [...sentList, ...receivedList]) {
      map.set(item.id, item);
    }
    const merged = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    onChange(merged);
  };

  const mapDoc = (d: { id: string; data: () => Record<string, unknown> }): ConnectionRequest => {
    const data = d.data();
    return {
      ...(data as unknown as ConnectionRequest),
      id: d.id,
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
    };
  };

  const reportListenerError = (error: unknown) => {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error(
      'Firestore listener error:',
      JSON.stringify({
        error: errMsg,
        operationType: OperationType.LIST,
        path,
        userId: auth.currentUser?.uid || null,
      })
    );
    onError?.('Unable to sync live connection requests. Please refresh or check your permissions.');
  };

  const sentQ = query(collection(db, path), where('senderUserId', '==', uid), limit(50));
  const recvQ = query(collection(db, path), where('targetUserId', '==', uid), limit(50));

  const unsubSent = onSnapshot(
    sentQ,
    (snap) => {
      sentList = snap.docs.map(mapDoc);
      emitMerged();
    },
    reportListenerError
  );

  const unsubRecv = onSnapshot(
    recvQ,
    (snap) => {
      receivedList = snap.docs.map(mapDoc);
      emitMerged();
    },
    reportListenerError
  );

  return () => {
    unsubSent();
    unsubRecv();
  };
}

export async function createConnectionRequestDoc(
  payload: Omit<ConnectionRequest, 'id' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<ConnectionRequest> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not signed in');
  const reqId = sanitizeId(`req_${uid.slice(0, 8)}_${Date.now()}`);
  const path = `connectionRequests/${reqId}`;

  const docData = {
    id: reqId,
    senderUserId: uid,
    senderCompanyId: sanitizeId(payload.senderCompanyId),
    senderCompanyName: cleanString(payload.senderCompanyName, 140),
    targetUserId: sanitizeId(payload.targetUserId),
    targetCompanyId: sanitizeId(payload.targetCompanyId),
    targetCompanyName: cleanString(payload.targetCompanyName, 140),
    targetIsDemo: Boolean(payload.targetIsDemo),
    direction: (payload.direction === 'opportunity' ? 'opportunity' : 'supplier') as 'supplier' | 'opportunity',
    matchScore: Math.max(0, Math.min(100, Math.round(payload.matchScore))),
    matchReasons: cleanStringArray(payload.matchReasons, 8, 240),
    message: cleanString(payload.message, 2000),
    status: 'pending' as ConnectionStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'connectionRequests', reqId), docData);
    const nowIso = new Date().toISOString();
    return {
      ...docData,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateConnectionRequestStatus(
  requestId: string,
  status: 'accepted' | 'rejected'
) {
  const safeId = sanitizeId(requestId);
  const path = `connectionRequests/${safeId}`;
  try {
    await updateDoc(doc(db, 'connectionRequests', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePendingConnectionRequest(requestId: string) {
  const safeId = sanitizeId(requestId);
  const path = `connectionRequests/${safeId}`;
  try {
    await deleteDoc(doc(db, 'connectionRequests', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchActivityLogs(uid: string): Promise<ActivityLog[]> {
  const path = 'activityLogs';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          ...(data as ActivityLog),
          id: d.id,
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createActivityLog(
  uid: string,
  type: ActivityType,
  title: string,
  detail: string
): Promise<ActivityLog> {
  const logId = sanitizeId(`act_${uid.slice(0, 8)}_${Date.now()}`);
  const path = `activityLogs/${logId}`;
  const payload = {
    id: logId,
    ownerId: uid,
    type,
    title: cleanString(title, 160),
    detail: cleanString(detail, 400),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'activityLogs', logId), payload);
    return {
      ...payload,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
