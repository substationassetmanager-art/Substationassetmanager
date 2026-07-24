import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc, writeBatch } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

let db: any = null;
export let isFirebaseClientEnabled = false;

try {
  if (firebaseConfig && firebaseConfig.projectId) {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');
    isFirebaseClientEnabled = true;
    console.log(`[FIREBASE-CLIENT] Successfully connected to Firestore: ${firebaseConfig.firestoreDatabaseId || '(default)'}`);
  }
} catch (e) {
  console.warn('[FIREBASE-CLIENT] Failed to initialize Firebase client SDK:', e);
}

function sanitizeForFirestore(data: any): any {
  if (data === null || data === undefined) return null;
  return JSON.parse(JSON.stringify(data));
}

export async function fetchUnitsClient(defaultUnits: any[]): Promise<any[]> {
  if (!isFirebaseClientEnabled || !db) return defaultUnits;
  try {
    const querySnapshot = await getDocs(collection(db, 'units'));
    const units: any[] = [];
    let isSeededInDb = false;
    querySnapshot.forEach((docSnap) => {
      if (docSnap.id === 'seed_status_metadata') {
        isSeededInDb = true;
      } else {
        units.push(docSnap.data());
      }
    });

    if (!isSeededInDb && units.length === 0) {
      console.log('[FIREBASE-CLIENT] Seeding initial default units to Firestore...');
      const seedRef = doc(db, 'units', 'seed_status_metadata');
      await setDoc(seedRef, { seeded: true });
      await saveUnitsClient(defaultUnits);
      return defaultUnits;
    }

    return units.length > 0 ? units : defaultUnits;
  } catch (e) {
    console.error('[FIREBASE-CLIENT] Error fetching units from Firestore:', e);
    return defaultUnits;
  }
}

export async function saveUnitsClient(units: any[]): Promise<void> {
  if (!isFirebaseClientEnabled || !db) return;
  try {
    const querySnapshot = await getDocs(collection(db, 'units'));
    const existingIds = new Set<string>();
    querySnapshot.forEach((docSnap) => {
      existingIds.add(docSnap.id);
    });

    const newIds = new Set(units.map(u => u.id));
    const batch = writeBatch(db);

    for (const unit of units) {
      if (!unit.id) continue;
      const docRef = doc(db, 'units', unit.id);
      batch.set(docRef, sanitizeForFirestore(unit));
    }

    for (const id of existingIds) {
      if (!newIds.has(id) && id !== 'seed_status_metadata') {
        const docRef = doc(db, 'units', id);
        batch.delete(docRef);
      }
    }

    await batch.commit();
    console.log('[FIREBASE-CLIENT] Successfully synced units to Firestore.');
  } catch (e) {
    console.error('[FIREBASE-CLIENT] Error saving units to Firestore:', e);
  }
}

export async function fetchUsersClient(defaultUsers: any[]): Promise<any[]> {
  if (!isFirebaseClientEnabled || !db) return defaultUsers;
  try {
    const querySnapshot = await getDocs(collection(db, 'users'));
    const users: any[] = [];
    querySnapshot.forEach((docSnap) => {
      users.push(docSnap.data());
    });

    if (users.length === 0) {
      console.log('[FIREBASE-CLIENT] Seeding initial default users to Firestore...');
      await saveUsersClient(defaultUsers);
      return defaultUsers;
    }

    return users;
  } catch (e) {
    console.error('[FIREBASE-CLIENT] Error fetching users from Firestore:', e);
    return defaultUsers;
  }
}

export async function saveUsersClient(users: any[]): Promise<void> {
  if (!isFirebaseClientEnabled || !db) return;
  try {
    const querySnapshot = await getDocs(collection(db, 'users'));
    const existingIds = new Set<string>();
    querySnapshot.forEach((docSnap) => {
      existingIds.add(docSnap.id);
    });

    const newIds = new Set(users.map(u => u.id));
    const batch = writeBatch(db);

    for (const user of users) {
      if (!user.id) continue;
      const docRef = doc(db, 'users', user.id);
      batch.set(docRef, sanitizeForFirestore(user));
    }

    for (const id of existingIds) {
      if (!newIds.has(id)) {
        const docRef = doc(db, 'users', id);
        batch.delete(docRef);
      }
    }

    await batch.commit();
    console.log('[FIREBASE-CLIENT] Successfully synced users to Firestore.');
  } catch (e) {
    console.error('[FIREBASE-CLIENT] Error saving users to Firestore:', e);
  }
}

export async function fetchSignupRequestsClient(): Promise<any[]> {
  if (!isFirebaseClientEnabled || !db) return [];
  try {
    const querySnapshot = await getDocs(collection(db, 'signup_requests'));
    const requests: any[] = [];
    querySnapshot.forEach((docSnap) => {
      requests.push(docSnap.data());
    });
    return requests;
  } catch (e) {
    console.error('[FIREBASE-CLIENT] Error fetching signup requests from Firestore:', e);
    return [];
  }
}

export async function saveSignupRequestsClient(requests: any[]): Promise<void> {
  if (!isFirebaseClientEnabled || !db) return;
  try {
    const querySnapshot = await getDocs(collection(db, 'signup_requests'));
    const existingIds = new Set<string>();
    querySnapshot.forEach((docSnap) => {
      existingIds.add(docSnap.id);
    });

    const newIds = new Set(requests.map(r => r.id));
    const batch = writeBatch(db);

    for (const req of requests) {
      if (!req.id) continue;
      const docRef = doc(db, 'signup_requests', req.id);
      batch.set(docRef, sanitizeForFirestore(req));
    }

    for (const id of existingIds) {
      if (!newIds.has(id)) {
        const docRef = doc(db, 'signup_requests', id);
        batch.delete(docRef);
      }
    }

    await batch.commit();
    console.log('[FIREBASE-CLIENT] Successfully synced signup requests to Firestore.');
  } catch (e) {
    console.error('[FIREBASE-CLIENT] Error saving signup requests to Firestore:', e);
  }
}

export async function fetchNotificationsClient(): Promise<any[]> {
  if (!isFirebaseClientEnabled || !db) return [];
  try {
    const querySnapshot = await getDocs(collection(db, 'notifications'));
    const notifications: any[] = [];
    querySnapshot.forEach((docSnap) => {
      notifications.push(docSnap.data());
    });
    return notifications;
  } catch (e) {
    console.error('[FIREBASE-CLIENT] Error fetching notifications from Firestore:', e);
    return [];
  }
}

export async function saveNotificationsClient(notifications: any[]): Promise<void> {
  if (!isFirebaseClientEnabled || !db) return;
  try {
    const querySnapshot = await getDocs(collection(db, 'notifications'));
    const existingIds = new Set<string>();
    querySnapshot.forEach((docSnap) => {
      existingIds.add(docSnap.id);
    });

    const newIds = new Set(notifications.map(n => n.id));
    const batch = writeBatch(db);

    for (const notif of notifications) {
      if (!notif.id) continue;
      const docRef = doc(db, 'notifications', notif.id);
      batch.set(docRef, sanitizeForFirestore(notif));
    }

    for (const id of existingIds) {
      if (!newIds.has(id)) {
        const docRef = doc(db, 'notifications', id);
        batch.delete(docRef);
      }
    }

    await batch.commit();
    console.log('[FIREBASE-CLIENT] Successfully synced notifications to Firestore.');
  } catch (e) {
    console.error('[FIREBASE-CLIENT] Error saving notifications to Firestore:', e);
  }
}
