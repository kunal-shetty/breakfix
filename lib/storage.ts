"use client";

// Saved chats live in IndexedDB, which can hold far more than localStorage's ~5 MB (large documents
// filled that quickly). One record per chat, so saving after a new message writes only that chat.
// Chats saved in localStorage by earlier versions are moved over on first load. If IndexedDB isn't
// available (some private-browsing modes), localStorage is used as before.

import type { Session } from "./sessions";

const DB_NAME = "docket";
const DB_VERSION = 1;
const STORE = "sessions";
const LEGACY_KEY = "code-fixer.sessions.v1";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB is not available"));
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("IndexedDB is blocked by another tab"));
  });
  dbPromise.catch(() => (dbPromise = null));
  return dbPromise;
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("transaction aborted"));
  });
}

function readLegacy(): Session[] {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    return raw ? (JSON.parse(raw) as Session[]) : [];
  } catch {
    return [];
  }
}

let useLegacy = false;

/** All saved chats, newest first. */
export async function loadSessions(): Promise<Session[]> {
  let db: IDBDatabase;
  try {
    db = await openDb();
  } catch {
    useLegacy = true;
    return readLegacy();
  }

  const all = await new Promise<Session[]>((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result as Session[]);
    req.onerror = () => reject(req.error);
  });

  // One-time move from localStorage.
  const legacy = readLegacy();
  if (legacy.length) {
    const have = new Set(all.map((s) => s.id));
    const moved = legacy.filter((s) => !have.has(s.id));
    try {
      const tx = db.transaction(STORE, "readwrite");
      for (const s of moved) tx.objectStore(STORE).put(s);
      await done(tx);
      localStorage.removeItem(LEGACY_KEY);
      all.push(...moved);
    } catch {
      // keep them in localStorage and try again next time
      all.push(...moved);
    }
  }

  // Ask the browser not to evict the chats under storage pressure (it may say no; that's fine).
  navigator.storage?.persist?.().catch(() => {});

  return all.sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Saves the given chats and deletes the given ids. Returns false if the browser refused (storage full).
 * `all` is only used by the localStorage fallback, which stores everything as one value.
 */
export async function saveChanges(changed: Session[], deletedIds: string[], all: Session[]): Promise<boolean> {
  if (changed.length === 0 && deletedIds.length === 0) return true;
  if (useLegacy) {
    try {
      localStorage.setItem(LEGACY_KEY, JSON.stringify(all.slice(0, 100)));
      return true;
    } catch {
      return false;
    }
  }
  try {
    const db = await openDb();
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    for (const s of changed) store.put(s);
    for (const id of deletedIds) store.delete(id);
    await done(tx);
    return true;
  } catch (err) {
    console.error("Saving chats failed:", err);
    return false;
  }
}
