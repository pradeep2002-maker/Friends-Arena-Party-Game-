import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, signInAnonymously, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';

export interface FirebaseStatus {
  configured: boolean;
  projectId: string | null;
  databaseUrl: string | null;
  missingVars: string[];
}

const REQUIRED_VARS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_DATABASE_URL',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

export function getFirebaseEnvConfig() {
  const env = import.meta.env as Record<string, string | undefined>;
  return {
    apiKey: env.VITE_FIREBASE_API_KEY || '',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
    databaseURL: env.VITE_FIREBASE_DATABASE_URL || '',
    projectId: env.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: env.VITE_FIREBASE_APP_ID || '',
  };
}

export function getFirebaseStatus(): FirebaseStatus {
  const env = import.meta.env as Record<string, string | undefined>;
  const missingVars = REQUIRED_VARS.filter((key) => !env[key] || env[key]!.trim() === '');
  return {
    configured: missingVars.length === 0,
    projectId: env.VITE_FIREBASE_PROJECT_ID || null,
    databaseUrl: env.VITE_FIREBASE_DATABASE_URL || null,
    missingVars: [...missingVars],
  };
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Database | null = null;

/**
 * Lazily initializes Firebase Anonymous Auth + Realtime Database when user supplies VITE_FIREBASE_* config.
 * When absent, Friends Arena seamlessly uses the built-in real-time WebSocket multiplayer server.
 */
export function initFirebaseServices(): { app: FirebaseApp; auth: Auth; db: Database } | null {
  const status = getFirebaseStatus();
  if (!status.configured) return null;
  if (cachedApp && cachedAuth && cachedDb) {
    return { app: cachedApp, auth: cachedAuth, db: cachedDb };
  }
  const config = getFirebaseEnvConfig();
  cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(config);
  cachedAuth = getAuth(cachedApp);
  cachedDb = getDatabase(cachedApp);
  return { app: cachedApp, auth: cachedAuth, db: cachedDb };
}

export async function signInGuestWithFirebase(): Promise<string | null> {
  const services = initFirebaseServices();
  if (!services) return null;
  try {
    const cred = await signInAnonymously(services.auth);
    return cred.user.uid;
  } catch (err) {
    console.warn('Firebase Anonymous Auth fallback to WebSocket guest session:', err);
    return null;
  }
}

export const FIREBASE_SETUP_RULES_SNIPPET = `{
  "rules": {
    "rooms": {
      "$roomCode": {
        ".read": "auth != null && (data.child('players').hasChild(auth.uid) || data.child('meta/isPublic').val() === true)",
        "meta": {
          ".write": "auth != null && (!data.exists() || data.child('hostId').val() === auth.uid)",
          "totalRounds": { ".validate": "newData.isNumber() && newData.val() >= 1 && newData.val() <= 30" },
          "maxPlayers": { ".validate": "newData.isNumber() && newData.val() >= 2 && newData.val() <= 60" }
        },
        "teams": {
          ".write": "auth != null && root.child('rooms/' + $roomCode + '/meta/hostId').val() === auth.uid",
          "$teamId": {
            "name": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 22" },
            "maxPlayers": { ".validate": "newData.isNumber() && newData.val() >= 1 && newData.val() <= 10" }
          }
        },
        "questions": {
          "$roundNum": {
            "answers": {
              "$uid": {
                ".write": "auth != null && auth.uid === $uid && !data.exists() && root.child('rooms/' + $roomCode + '/round/drawerId').val() !== auth.uid",
                "submittedAt": { ".validate": "newData.val() === now" }
              }
            }
          }
        },
        "chat": {
          "$msgId": {
            ".write": "auth != null && !data.exists() && root.child('rooms/' + $roomCode + '/players').hasChild(auth.uid) && (root.child('rooms/' + $roomCode + '/meta/phase').val() !== 'playing' || root.child('rooms/' + $roomCode + '/round/drawerId').val() !== auth.uid)"
          }
        },
        "secret": {
          ".read": "auth != null && root.child('rooms/' + $roomCode + '/round/drawerId').val() === auth.uid",
          ".write": "auth != null && root.child('rooms/' + $roomCode + '/meta/hostId').val() === auth.uid"
        },
        "strokes": {
          ".read": "auth != null && root.child('rooms/' + $roomCode + '/players').hasChild(auth.uid)",
          ".write": "auth != null && root.child('rooms/' + $roomCode + '/round/drawerId').val() === auth.uid"
        }
      }
    }
  }
}`;
