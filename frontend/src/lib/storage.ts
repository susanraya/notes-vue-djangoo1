/**
 * Local-only note persistence (US-006).
 *
 * A note is written to this browser's own IndexedDB and nowhere else: there is no
 * network call here, so the same browser on the same device is the only place a note
 * ever exists (AC-018). Reading it back -- on a reload, or simply reopening the app --
 * returns exactly the text and the timestamps that were written, because both screens
 * read and write through the one small wrapper below rather than keeping their own copy
 * (AC-017). If this browser's data for the app is ever cleared, the database goes with
 * it: that loss is an accepted limit of this story (AC-019), not a bug to work around.
 */
import { openDB, type DBSchema, type IDBPDatabase } from "idb";

import type { Note } from "@/lib/notes";

const DB_NAME = "notes-app";
const DB_VERSION = 1;
const STORE_NAME = "notes";

interface NotesSchema extends DBSchema {
  notes: {
    key: string;
    value: Note;
  };
}

let dbPromise: Promise<IDBPDatabase<NotesSchema>> | null = null;

function database(): Promise<IDBPDatabase<NotesSchema>> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB is not available in this browser"));
  }
  if (!dbPromise) {
    dbPromise = openDB<NotesSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      },
    }).catch((error) => {
      // A failed open must not be cached: the next call gets a fresh attempt rather
      // than repeating a stale rejection forever.
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

/**
 * Every note this browser has stored, in no particular order -- callers sort as they
 * need. An unreachable database (no IndexedDB, a locked-down context, a browser that
 * refuses it) reads back as no notes rather than throwing, so a screen can still render.
 */
export async function loadNotes(): Promise<Note[]> {
  try {
    const db = await database();
    const tx = db.transaction(STORE_NAME, "readonly");
    const notes = await tx.objectStore(STORE_NAME).getAll();
    await tx.done;
    return notes;
  } catch {
    return [];
  }
}

/**
 * Replaces the whole stored set with `notes`, the same list each screen already keeps
 * in memory. Resolves even when the write failed (storage blocked, quota refused): the
 * caller's in-memory copy still renders, it simply will not survive a reload.
 */
export async function saveNotes(notes: Note[]): Promise<void> {
  try {
    const db = await database();
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    await store.clear();
    await Promise.all(notes.map((note) => store.put(note)));
    await tx.done;
  } catch {
    // See the note on loadNotes: a blocked store must not crash the screen.
  }
}

/** Whether this browser's IndexedDB is reachable and writable right now. */
export async function isStorageAvailable(): Promise<boolean> {
  try {
    await database();
    return true;
  } catch {
    return false;
  }
}
