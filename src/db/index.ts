/**
 * FitTrack IndexedDB Layer
 */

import type { WorkoutTemplate, DiaryEntry, UserSettings } from '@/types';

const DB_NAME = 'fittrack_db';
const DB_VERSION = 2;

const STORES = {
  TEMPLATES: 'workout_templates',
  DIARY: 'diary_entries',
  SETTINGS: 'user_settings',
} as const;

let _db: IDBDatabase | null = null;

export async function getDB(): Promise<IDBDatabase> {
  if (_db) return _db;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORES.TEMPLATES)) {
        const ts = db.createObjectStore(STORES.TEMPLATES, { keyPath: 'id' });
        ts.createIndex('updatedAt', 'updatedAt');
      }

      if (!db.objectStoreNames.contains(STORES.DIARY)) {
        const ds = db.createObjectStore(STORES.DIARY, { keyPath: 'date' });
        ds.createIndex('date', 'date');
        ds.createIndex('updatedAt', 'updatedAt');
      }

      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'id' });
      }
    };

    req.onsuccess = () => {
      _db = req.result;
      resolve(_db);
    };

    req.onerror = () => reject(req.error);
  });
}

function tx(db: IDBDatabase, store: string, mode: IDBTransactionMode = 'readonly'): IDBObjectStore {
  return db.transaction(store, mode).objectStore(store);
}

function promisify<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function cursorAll<T>(store: IDBObjectStore): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const results: T[] = [];
    const req = store.openCursor();
    req.onsuccess = (e) => {
      const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result;
      if (cursor) { results.push(cursor.value as T); cursor.continue(); }
      else resolve(results);
    };
    req.onerror = () => reject(req.error);
  });
}

// ─── Templates ───────────────────────────────────────────────────────────────

export async function getAllTemplates(): Promise<WorkoutTemplate[]> {
  const db = await getDB();
  return cursorAll<WorkoutTemplate>(tx(db, STORES.TEMPLATES));
}

export async function saveTemplate(template: WorkoutTemplate): Promise<void> {
  const db = await getDB();
  await promisify(tx(db, STORES.TEMPLATES, 'readwrite').put(template));
}

export async function deleteTemplate(id: string): Promise<void> {
  const db = await getDB();
  await promisify(tx(db, STORES.TEMPLATES, 'readwrite').delete(id));
}

// ─── Diary ───────────────────────────────────────────────────────────────────

export async function getAllDiaryEntries(): Promise<DiaryEntry[]> {
  const db = await getDB();
  return cursorAll<DiaryEntry>(tx(db, STORES.DIARY));
}

export async function saveDiaryEntry(entry: DiaryEntry): Promise<void> {
  const db = await getDB();
  await promisify(tx(db, STORES.DIARY, 'readwrite').put(entry));
}

export async function deleteDiaryEntry(date: string): Promise<void> {
  const db = await getDB();
  await promisify(tx(db, STORES.DIARY, 'readwrite').delete(date));
}

// ─── Settings ────────────────────────────────────────────────────────────────

export async function getSettings(): Promise<UserSettings | undefined> {
  const db = await getDB();
  return promisify<UserSettings>(tx(db, STORES.SETTINGS).get('main'));
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  const db = await getDB();
  await promisify(tx(db, STORES.SETTINGS, 'readwrite').put({ ...settings, id: 'main' }));
}

// ─── Export / Import ─────────────────────────────────────────────────────────

export async function exportAllData(): Promise<{ templates: WorkoutTemplate[]; diary: DiaryEntry[] }> {
  const [templates, diary] = await Promise.all([getAllTemplates(), getAllDiaryEntries()]);
  return { templates, diary };
}

export async function importData(data: { templates: WorkoutTemplate[]; diary: DiaryEntry[] }): Promise<void> {
  const db = await getDB();
  const dbTx = db.transaction([STORES.TEMPLATES, STORES.DIARY], 'readwrite');
  const ts = dbTx.objectStore(STORES.TEMPLATES);
  const ds = dbTx.objectStore(STORES.DIARY);
  data.templates.forEach((t) => ts.put(t));
  data.diary.forEach((e) => ds.put(e));
  await new Promise<void>((resolve, reject) => {
    dbTx.oncomplete = () => resolve();
    dbTx.onerror = () => reject(dbTx.error);
  });
}
