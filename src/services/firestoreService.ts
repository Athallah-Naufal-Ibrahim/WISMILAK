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
  RegistrationFormInput,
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
        inGameName: String(data.inGameName ?? ''),
        playerId: String(data.playerId ?? ''),
        server: data.server as ServerCode,
        country: String(data.country ?? ''),
        contactMethod: data.contactMethod as ContactMethod,
        contact: String(data.contact ?? ''),
        meritSS1: Number(data.meritSS1 ?? 0),
        meritSS2: Number(data.meritSS2 ?? 0),
        meritSS3: Number(data.meritSS3 ?? 0),
        notes: String(data.notes ?? ''),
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
  input: RegistrationFormInput,
  ownerUid: string,
): Promise<string> {
  const docId = `reg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `registrations/${docId}`;
  try {
    await setDoc(doc(db, 'registrations', docId), {
      inGameName: input.inGameName.trim().slice(0, BLUEPRINT_LIMITS.inGameNameMax),
      playerId: input.playerId.trim().slice(0, BLUEPRINT_LIMITS.playerIdMax),
      server: input.server as ServerCode,
      country: input.country.trim().slice(0, BLUEPRINT_LIMITS.countryMax),
      contactMethod: input.contactMethod as ContactMethod,
      contact: input.contact.trim().slice(0, BLUEPRINT_LIMITS.contactMax),
      meritSS1: clampMerit(input.meritSS1),
      meritSS2: clampMerit(input.meritSS2),
      meritSS3: clampMerit(input.meritSS3),
      notes: input.notes.trim().slice(0, BLUEPRINT_LIMITS.notesMax),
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
 * Atomically publishes a non-PII public record to `/roster/{regId}`
 * and marks `/registrations/{regId}` as `approved`.
 */
export async function approveRegistrationAtomically(entry: RegistrationEntry): Promise<void> {
  const batch = writeBatch(db);
  const rosterRef = doc(db, 'roster', entry.id);
  const regRef = doc(db, 'registrations', entry.id);

  batch.set(rosterRef, {
    inGameName: entry.inGameName,
    playerId: entry.playerId,
    server: entry.server,
    country: entry.country,
    meritSS1: entry.meritSS1,
    meritSS2: entry.meritSS2,
    meritSS3: entry.meritSS3,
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
