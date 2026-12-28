import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ContactMethod,
  PublicRosterEntry,
  RegistrationEntry,
  RosterApprovalInput,
  ScreenshotSubmissionInput,
  ServerCode,
} from '../types';
import { BLUEPRINT_LIMITS, parseMeritInput } from '../utils/allianceLogic';

function toIso(value: unknown): string | undefined {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return undefined;
}

function clampMerit(raw: string): number {
  const parsed = parseMeritInput(raw) ?? 0;
  return Math.max(BLUEPRINT_LIMITS.meritMin, Math.min(BLUEPRINT_LIMITS.meritMax, Math.floor(parsed)));
}

export async function fetchPublicRoster(): Promise<PublicRosterEntry[]> {
  const path = 'roster';
  try {
    const q = query(collection(db, path), where('status', '==', 'approved'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        inGameName: String(data.inGameName ?? ''),
        playerId: String(data.playerId ?? ''),
        server: data.server as ServerCode,
        country: String(data.country ?? ''),
        meritSS1: Number(data.meritSS1 ?? 0),
        meritSS2: Number(data.meritSS2 ?? 0),
        meritSS3: Number(data.meritSS3 ?? 0),
        status: 'approved',
        submittedByUid: String(data.submittedByUid ?? ''),
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchRegistrations(ownerUid?: string): Promise<RegistrationEntry[]> {
  const path = 'registrations';
  try {
    const q = ownerUid
      ? query(collection(db, path), where('ownerId', '==', ownerUid), limit(50))
      : query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        screenshotDataUrl:
          typeof data.screenshotDataUrl === 'string' ? data.screenshotDataUrl : undefined,
        screenshotWidth:
          typeof data.screenshotWidth === 'number' ? data.screenshotWidth : undefined,
        screenshotHeight:
          typeof data.screenshotHeight === 'number' ? data.screenshotHeight : undefined,
        inGameName: typeof data.inGameName === 'string' ? data.inGameName : undefined,
        playerId: typeof data.playerId === 'string' ? data.playerId : undefined,
        server: typeof data.server === 'string' ? (data.server as ServerCode) : undefined,
        country: typeof data.country === 'string' ? data.country : undefined,
        contactMethod:
          typeof data.contactMethod === 'string'
            ? (data.contactMethod as ContactMethod)
            : undefined,
        contact: typeof data.contact === 'string' ? data.contact : undefined,
        meritSS1: typeof data.meritSS1 === 'number' ? data.meritSS1 : undefined,
        meritSS2: typeof data.meritSS2 === 'number' ? data.meritSS2 : undefined,
        meritSS3: typeof data.meritSS3 === 'number' ? data.meritSS3 : undefined,
        notes: typeof data.notes === 'string' ? data.notes : undefined,
        status: data.status as RegistrationEntry['status'],
        ownerId: String(data.ownerId ?? ''),
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitRegistrationToFirestore(
  input: ScreenshotSubmissionInput,
  ownerUid: string,
): Promise<string> {
  const docId = `reg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `registrations/${docId}`;
  try {
    await setDoc(doc(db, 'registrations', docId), {
      screenshotDataUrl: input.screenshotDataUrl,
      screenshotWidth: Math.floor(input.screenshotWidth),
      screenshotHeight: Math.floor(input.screenshotHeight),
      status: 'pending',
      ownerId: ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Atomically publishes an officer-verified non-PII record to `/roster/{regId}`
 * and marks `/registrations/{regId}` as `approved`.
 */
export async function approveRegistrationAtomically(
  entry: RegistrationEntry,
  verified: RosterApprovalInput,
): Promise<void> {
  const batch = writeBatch(db);
  const rosterRef = doc(db, 'roster', entry.id);
  const regRef = doc(db, 'registrations', entry.id);

  batch.set(rosterRef, {
    inGameName: verified.inGameName.trim().slice(0, BLUEPRINT_LIMITS.inGameNameMax),
    playerId: verified.playerId.trim().slice(0, BLUEPRINT_LIMITS.playerIdMax),
    server: verified.server as ServerCode,
    country: verified.country.trim().slice(0, BLUEPRINT_LIMITS.countryMax),
    meritSS1: 0,
    meritSS2: 0,
    meritSS3: clampMerit(verified.meritSS3),
    status: 'approved',
    submittedByUid: entry.ownerId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(regRef, {
    status: 'approved',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `registrations/${entry.id}`);
  }
}

export async function rejectRegistration(regId: string): Promise<void> {
  const path = `registrations/${regId}`;
  try {
    await updateDoc(doc(db, 'registrations', regId), {
      status: 'rejected',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRegistration(regId: string): Promise<void> {
  const path = `registrations/${regId}`;
  try {
    await deleteDoc(doc(db, 'registrations', regId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteRosterEntry(memberId: string): Promise<void> {
  const path = `roster/${memberId}`;
  try {
    await deleteDoc(doc(db, 'roster', memberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
