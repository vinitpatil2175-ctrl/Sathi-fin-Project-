import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  LanguageCode,
  LedgerEntry,
  SavedScheme,
  ScanSummary,
  UserProfile,
} from '../types/app';

const STORAGE_PREFIX = 'sathi_fin_v2_';

function keyFor(uid: string, slice: string): string {
  return `${STORAGE_PREFIX}${uid}_${slice}`;
}

function readLocal<T>(uid: string, slice: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(keyFor(uid, slice));
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(uid: string, slice: string, data: T): void {
  try {
    localStorage.setItem(keyFor(uid, slice), JSON.stringify(data));
  } catch {
    // Storage quota full — ignore gracefully
  }
}

export function defaultProfile(uid: string, displayName: string, language: LanguageCode = 'en'): UserProfile {
  return {
    ownerId: uid,
    displayName: displayName.slice(0, 120) || 'Citizen',
    language,
    trustedContactName: '',
    trustedContactPhone: '',
    occupation: 'farmer',
    incomeBracket: '1l_to_2_5l',
    stateName: 'Maharashtra',
    landholdingStatus: 'small_land',
    hasGirlChildUnder10: false,
  };
}

export async function loadUserData(
  uid: string,
  displayName: string,
  isDemo: boolean,
): Promise<{
  profile: UserProfile;
  ledger: LedgerEntry[];
  scans: ScanSummary[];
  schemes: SavedScheme[];
}> {
  if (isDemo || !db) {
    const savedProfile = readLocal<UserProfile>(uid, 'profile', defaultProfile(uid, displayName, 'en'));
    const savedLedger = readLocal<LedgerEntry[]>(uid, 'ledger', seedDemoLedger(uid));
    const savedScans = readLocal<ScanSummary[]>(uid, 'scans', []);
    const savedSchemes = readLocal<SavedScheme[]>(uid, 'schemes', []);
    return { profile: savedProfile, ledger: savedLedger, scans: savedScans, schemes: savedSchemes };
  }

  let profile = defaultProfile(uid, displayName, 'en');
  try {
    const pRef = doc(db, 'users', uid);
    const pSnap = await getDoc(pRef);
    if (pSnap.exists()) {
      const data = pSnap.data();
      profile = {
        ...profile,
        displayName: String(data.displayName || profile.displayName),
        language: (data.language as LanguageCode) || 'en',
        trustedContactName: String(data.trustedContactName || ''),
        trustedContactPhone: String(data.trustedContactPhone || ''),
        occupation: (data.occupation as UserProfile['occupation']) || 'farmer',
        incomeBracket: (data.incomeBracket as UserProfile['incomeBracket']) || '1l_to_2_5l',
        stateName: String(data.stateName || 'Maharashtra'),
        landholdingStatus: (data.landholdingStatus as UserProfile['landholdingStatus']) || 'small_land',
        hasGirlChildUnder10: Boolean(data.hasGirlChildUnder10),
      };
    } else {
      await setDoc(pRef, {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  let ledger: LedgerEntry[] = [];
  try {
    const lRef = collection(db, 'users', uid, 'ledger');
    const lQuery = query(lRef, where('ownerId', '==', uid), orderBy('date', 'desc'), limit(100));
    const lSnap = await getDocs(lQuery);
    ledger = lSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId),
        date: String(data.date),
        type: data.type as LedgerEntry['type'],
        category: String(data.category),
        amount: Number(data.amount),
        counterparty: String(data.counterparty || ''),
        note: String(data.note || ''),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/ledger`);
  }

  let scans: ScanSummary[] = [];
  try {
    const sRef = collection(db, 'users', uid, 'scans');
    const sQuery = query(sRef, where('ownerId', '==', uid), orderBy('createdAt', 'desc'), limit(30));
    const sSnap = await getDocs(sQuery);
    scans = sSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId),
        module: data.module as ScanSummary['module'],
        title: String(data.title),
        verdict: data.verdict as ScanSummary['verdict'],
        summary: String(data.summary),
        sourceCitation: String(data.sourceCitation || ''),
        principal: typeof data.principal === 'number' ? data.principal : undefined,
        effectiveApr: typeof data.effectiveApr === 'number' ? data.effectiveApr : undefined,
        emiMonthly: typeof data.emiMonthly === 'number' ? data.emiMonthly : undefined,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/scans`);
  }

  let schemes: SavedScheme[] = [];
  try {
    const scRef = collection(db, 'users', uid, 'schemes');
    const scQuery = query(scRef, where('ownerId', '==', uid), limit(30));
    const scSnap = await getDocs(scQuery);
    schemes = scSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId),
        schemeCode: String(data.schemeCode),
        schemeTitle: String(data.schemeTitle),
        status: data.status as SavedScheme['status'],
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/schemes`);
  }

  return { profile, ledger, scans, schemes };
}

export async function saveUserProfile(
  uid: string,
  profile: UserProfile,
  isDemo: boolean,
): Promise<void> {
  const sanitized = {
    ownerId: uid,
    displayName: profile.displayName.trim().slice(0, 120) || 'Citizen',
    language: profile.language,
    trustedContactName: (profile.trustedContactName || '').trim().slice(0, 80),
    trustedContactPhone: (profile.trustedContactPhone || '').trim().slice(0, 20),
    occupation: profile.occupation,
    incomeBracket: profile.incomeBracket,
    stateName: (profile.stateName || 'Maharashtra').slice(0, 60),
    landholdingStatus: profile.landholdingStatus,
    hasGirlChildUnder10: Boolean(profile.hasGirlChildUnder10),
  };

  if (isDemo || !db) {
    writeLocal(uid, 'profile', sanitized);
    return;
  }

  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await setDoc(
        ref,
        {
          ...sanitized,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } else {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function addLedgerEntryRecord(
  uid: string,
  entry: Omit<LedgerEntry, 'id' | 'ownerId'>,
  currentList: LedgerEntry[],
  isDemo: boolean,
): Promise<LedgerEntry> {
  const id = `led_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const clean: LedgerEntry = {
    id,
    ownerId: uid,
    date: (entry.date || new Date().toISOString().slice(0, 10)).slice(0, 20),
    type: entry.type,
    category: (entry.category || 'General').slice(0, 60),
    amount: Math.max(1, Math.min(100000000, Number(entry.amount) || 0)),
    counterparty: (entry.counterparty || '').slice(0, 100),
    note: (entry.note || '').slice(0, 240),
  };

  if (isDemo || !db) {
    const updated = [clean, ...currentList];
    writeLocal(uid, 'ledger', updated);
    return clean;
  }

  try {
    await setDoc(doc(db, 'users', uid, 'ledger', id), {
      ownerId: uid,
      date: clean.date,
      type: clean.type,
      category: clean.category,
      amount: clean.amount,
      counterparty: clean.counterparty,
      note: clean.note,
      createdAt: serverTimestamp(),
    });
    return clean;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/ledger/${id}`);
  }
}

export async function deleteLedgerEntryRecord(
  uid: string,
  entryId: string,
  currentList: LedgerEntry[],
  isDemo: boolean,
): Promise<void> {
  if (isDemo || !db) {
    writeLocal(
      uid,
      'ledger',
      currentList.filter((x) => x.id !== entryId),
    );
    return;
  }

  try {
    await deleteDoc(doc(db, 'users', uid, 'ledger', entryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/ledger/${entryId}`);
  }
}

export async function addScanSummaryRecord(
  uid: string,
  scan: Omit<ScanSummary, 'id' | 'ownerId'>,
  currentList: ScanSummary[],
  isDemo: boolean,
): Promise<ScanSummary> {
  const id = `scn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const clean: ScanSummary = {
    id,
    ownerId: uid,
    module: scan.module,
    title: scan.title.slice(0, 120),
    verdict: scan.verdict,
    summary: scan.summary.slice(0, 500),
    sourceCitation: (scan.sourceCitation || '').slice(0, 200),
    ...(typeof scan.principal === 'number' ? { principal: scan.principal } : {}),
    ...(typeof scan.effectiveApr === 'number' ? { effectiveApr: scan.effectiveApr } : {}),
    ...(typeof scan.emiMonthly === 'number' ? { emiMonthly: scan.emiMonthly } : {}),
  };

  if (isDemo || !db) {
    const updated = [clean, ...currentList].slice(0, 30);
    writeLocal(uid, 'scans', updated);
    return clean;
  }

  try {
    await setDoc(doc(db, 'users', uid, 'scans', id), {
      ownerId: uid,
      module: clean.module,
      title: clean.title,
      verdict: clean.verdict,
      summary: clean.summary,
      sourceCitation: clean.sourceCitation,
      ...(typeof clean.principal === 'number' ? { principal: clean.principal } : {}),
      ...(typeof clean.effectiveApr === 'number' ? { effectiveApr: clean.effectiveApr } : {}),
      ...(typeof clean.emiMonthly === 'number' ? { emiMonthly: clean.emiMonthly } : {}),
      createdAt: serverTimestamp(),
    });
    return clean;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/scans/${id}`);
  }
}

export async function toggleSavedSchemeRecord(
  uid: string,
  schemeCode: string,
  schemeTitle: string,
  status: SavedScheme['status'],
  currentList: SavedScheme[],
  isDemo: boolean,
): Promise<SavedScheme[]> {
  const existing = currentList.find((s) => s.schemeCode === schemeCode);
  if (existing) {
    const next = currentList.filter((s) => s.schemeCode !== schemeCode);
    if (isDemo || !db) {
      writeLocal(uid, 'schemes', next);
      return next;
    }
    try {
      await deleteDoc(doc(db, 'users', uid, 'schemes', existing.id));
      return next;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/schemes/${existing.id}`);
    }
  } else {
    const id = schemeCode.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
    const created: SavedScheme = {
      id,
      ownerId: uid,
      schemeCode: id,
      schemeTitle: schemeTitle.slice(0, 120),
      status,
    };
    const next = [created, ...currentList];
    if (isDemo || !db) {
      writeLocal(uid, 'schemes', next);
      return next;
    }
    try {
      await setDoc(doc(db, 'users', uid, 'schemes', id), {
        ownerId: uid,
        schemeCode: id,
        schemeTitle: created.schemeTitle,
        status: created.status,
        createdAt: serverTimestamp(),
      });
      return next;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/schemes/${id}`);
    }
  }
}

function seedDemoLedger(uid: string): LedgerEntry[] {
  const today = new Date();
  const fmt = (daysAgo: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };
  return [
    {
      id: 'demo_1',
      ownerId: uid,
      date: fmt(1),
      type: 'income',
      category: 'Dairy & Milk',
      amount: 650,
      counterparty: 'Village Cooperative',
      note: 'Morning & evening milk collection',
    },
    {
      id: 'demo_2',
      ownerId: uid,
      date: fmt(2),
      type: 'expense',
      category: 'Cattle Feed',
      amount: 280,
      counterparty: 'Ramesh Agro Store',
      note: 'Fodder & mineral mix',
    },
    {
      id: 'demo_3',
      ownerId: uid,
      date: fmt(5),
      type: 'savings',
      category: 'SHG Bachat Gat',
      amount: 250,
      counterparty: 'Savita Mahila Bachat Gat',
      note: 'Weekly group saving deposit',
    },
    {
      id: 'demo_4',
      ownerId: uid,
      date: fmt(8),
      type: 'income',
      category: 'Crop Sale',
      amount: 2400,
      counterparty: 'Local Mandi',
      note: 'Fresh vegetables lot',
    },
  ];
}
