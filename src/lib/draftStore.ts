"use client";

import { type BoxDraft, emptyDraft } from "@/lib/schemas";

const DB_NAME = "a-little-love";
const DB_VERSION = 1;
const STORE = "drafts";
const DRAFT_KEY = "current";

interface DraftRecord extends BoxDraft {
  id: string;
  mediaBlobs: Record<string, Blob>;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadDraft(): Promise<{ draft: BoxDraft; mediaBlobs: Record<string, Blob> } | null> {
  if (typeof indexedDB === "undefined") return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(DRAFT_KEY);
    req.onsuccess = () => {
      db.close();
      const rec = req.result as DraftRecord | undefined;
      if (!rec) return resolve(null);
      const { id: _id, mediaBlobs, ...draft } = rec;
      resolve({ draft: { ...emptyDraft(), ...draft }, mediaBlobs: mediaBlobs ?? {} });
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function saveDraft(
  draft: BoxDraft,
  mediaBlobs: Record<string, Blob>
): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const rec: DraftRecord = { ...draft, id: DRAFT_KEY, mediaBlobs, updatedAt: Date.now() };
    tx.objectStore(STORE).put(rec);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function clearDraft(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(DRAFT_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function readDraftSummary(): Promise<{ itemCount: number } | null> {
  try {
    const loaded = await loadDraft();
    if (!loaded) return null;
    const { draftItemCount } = await import("@/lib/schemas");
    const count = draftItemCount(loaded.draft);
    return count > 0 ? { itemCount: count } : null;
  } catch {
    return null;
  }
}
