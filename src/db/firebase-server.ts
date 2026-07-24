import fs from 'fs';
import path from 'path';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';

// Fallback JSON Paths
const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
const UNITS_FILE = path.join(DATA_DIR, 'units.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SIGNUPS_FILE = path.join(DATA_DIR, 'signup_requests.json');
const NOTIFICATIONS_FILE = path.join(DATA_DIR, 'notifications.json');

// Helper to read local JSON
const readLocalJSON = <T>(filePath: string, defaultValue: T): T => {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2), 'utf-8');
    return defaultValue;
  }
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(data) as T;
    if (Array.isArray(parsed) && parsed.length === 0 && Array.isArray(defaultValue) && defaultValue.length > 0) {
      fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2), 'utf-8');
      return defaultValue;
    }
    return parsed;
  } catch (e) {
    console.error(`Error reading local JSON file ${filePath}:`, e);
    return defaultValue;
  }
};

// Helper to write local JSON
const writeLocalJSON = <T>(filePath: string, data: T) => {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.error(`Error writing local JSON file ${filePath}:`, e);
  }
};

// Initialize Firebase JS SDK
let db: any = null;
let isFirebaseEnabled = false;

try {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    
    if (firebaseConfig && firebaseConfig.projectId) {
      const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
      db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');
      isFirebaseEnabled = true;
      console.log(`[FIREBASE-CLIENT-SDK] Successfully connected to Firestore database: ${firebaseConfig.firestoreDatabaseId || '(default)'}`);
    }
  } else {
    console.warn('[FIREBASE-CLIENT-SDK] firebase-applet-config.json not found. Operating in local JSON fallback mode.');
  }
} catch (e) {
  console.error('[FIREBASE-CLIENT-SDK] Failed to initialize Firebase:', e);
}

function sanitizeForFirestore(data: any): any {
  if (data === null || data === undefined) return null;
  return JSON.parse(JSON.stringify(data));
}

// Global functions with Firebase + local fallback synchronization
export async function getUnits(defaultUnits: any[]): Promise<any[]> {
  if (!isFirebaseEnabled || !db) {
    return readLocalJSON(UNITS_FILE, defaultUnits);
  }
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
      console.log('[FIREBASE-CLIENT-SDK] No seed status and no units in Firestore, seeding defaults...');
      const seedRef = doc(db, 'units', 'seed_status_metadata');
      await setDoc(seedRef, { seeded: true });
      const local = readLocalJSON(UNITS_FILE, defaultUnits);
      await saveUnits(local);
      return local;
    } else if (!isSeededInDb && units.length > 0) {
      console.log('[FIREBASE-CLIENT-SDK] Units found but no seed status document. Writing seed status...');
      const seedRef = doc(db, 'units', 'seed_status_metadata');
      await setDoc(seedRef, { seeded: true });
    }
    
    // Update local cache
    writeLocalJSON(UNITS_FILE, units);
    return units;
  } catch (e) {
    console.error('[FIREBASE-CLIENT-SDK] Error fetching units from Firestore, falling back to local file:', e);
    return readLocalJSON(UNITS_FILE, defaultUnits);
  }
}

export async function saveUnits(units: any[]): Promise<void> {
  // Always update local file cache first
  writeLocalJSON(UNITS_FILE, units);

  if (!isFirebaseEnabled || !db) return;

  // Sync to Firestore in background without blocking response
  (async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'units'));
      const existingIds = new Set<string>();
      querySnapshot.forEach((docSnap) => {
        existingIds.add(docSnap.id);
      });

      const newIds = new Set(units.map(u => u.id));

      // Batch writes for performance
      const batch = writeBatch(db);

      // Save/update existing or new units
      for (const unit of units) {
        if (!unit.id) continue;
        const docRef = doc(db, 'units', unit.id);
        batch.set(docRef, sanitizeForFirestore(unit));
      }

      // Delete units that are no longer in the list
      for (const id of existingIds) {
        // CRITICAL: Do not delete the seed_status_metadata document
        if (!newIds.has(id) && id !== 'seed_status_metadata') {
          const docRef = doc(db, 'units', id);
          batch.delete(docRef);
        }
      }

      await batch.commit();
      console.log('[FIREBASE-SERVER] Successfully saved units to Firestore in background.');
    } catch (e) {
      console.error('[FIREBASE-SERVER] Failed to save units to Firestore:', e);
    }
  })();
}

export async function getUsers(defaultUsers: any[]): Promise<any[]> {
  if (!isFirebaseEnabled || !db) {
    return readLocalJSON(USERS_FILE, defaultUsers);
  }
  try {
    const querySnapshot = await getDocs(collection(db, 'users'));
    const users: any[] = [];
    querySnapshot.forEach((docSnap) => {
      users.push(docSnap.data());
    });

    if (users.length === 0) {
      console.log('[FIREBASE-CLIENT-SDK] No users in Firestore, seeding defaults...');
      const local = readLocalJSON(USERS_FILE, defaultUsers);
      await saveUsers(local);
      return local;
    }

    writeLocalJSON(USERS_FILE, users);
    return users;
  } catch (e) {
    console.error('[FIREBASE-CLIENT-SDK] Error fetching users from Firestore, falling back to local file:', e);
    return readLocalJSON(USERS_FILE, defaultUsers);
  }
}

export async function saveUsers(users: any[]): Promise<void> {
  writeLocalJSON(USERS_FILE, users);

  if (!isFirebaseEnabled || !db) return;

  (async () => {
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
      console.log('[FIREBASE-SERVER] Successfully saved users to Firestore in background.');
    } catch (e) {
      console.error('[FIREBASE-SERVER] Failed to save users to Firestore:', e);
    }
  })();
}

export async function getSignupRequests(): Promise<any[]> {
  if (!isFirebaseEnabled || !db) {
    return readLocalJSON(SIGNUPS_FILE, []);
  }
  try {
    const querySnapshot = await getDocs(collection(db, 'signup_requests'));
    const requests: any[] = [];
    querySnapshot.forEach((docSnap) => {
      requests.push(docSnap.data());
    });

    writeLocalJSON(SIGNUPS_FILE, requests);
    return requests;
  } catch (e) {
    console.error('[FIREBASE-SERVER] Error fetching signup requests, falling back to local:', e);
    return readLocalJSON(SIGNUPS_FILE, []);
  }
}

export async function saveSignupRequests(requests: any[]): Promise<void> {
  writeLocalJSON(SIGNUPS_FILE, requests);

  if (!isFirebaseEnabled || !db) return;

  (async () => {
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
      console.log('[FIREBASE-SERVER] Successfully saved signup requests to Firestore in background.');
    } catch (e) {
      console.error('[FIREBASE-SERVER] Failed to save signup requests to Firestore:', e);
    }
  })();
}

export async function getNotifications(): Promise<any[]> {
  if (!isFirebaseEnabled || !db) {
    return readLocalJSON(NOTIFICATIONS_FILE, []);
  }
  try {
    const querySnapshot = await getDocs(collection(db, 'notifications'));
    const notifications: any[] = [];
    querySnapshot.forEach((docSnap) => {
      notifications.push(docSnap.data());
    });

    writeLocalJSON(NOTIFICATIONS_FILE, notifications);
    return notifications;
  } catch (e) {
    console.error('[FIREBASE-SERVER] Error fetching notifications, falling back to local:', e);
    return readLocalJSON(NOTIFICATIONS_FILE, []);
  }
}

export async function saveNotifications(notifications: any[]): Promise<void> {
  writeLocalJSON(NOTIFICATIONS_FILE, notifications);

  if (!isFirebaseEnabled || !db) return;

  (async () => {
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
      console.log('[FIREBASE-SERVER] Successfully saved notifications to Firestore in background.');
    } catch (e) {
      console.error('[FIREBASE-SERVER] Failed to save notifications to Firestore:', e);
    }
  })();
}
