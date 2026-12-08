import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * jsdom does not implement IndexedDB, so this is a small, purpose-built stand-in: just
 * enough of `indexedDB.open`, object stores and transactions for the `idb` wrapper that
 * `storage.ts` is built on to behave like a real browser database. `idb` tells its own
 * plain IDB objects apart with `instanceof IDBDatabase` / `IDBTransaction` / `IDBRequest`
 * etc., so the fake classes below are installed once, as those very globals, and every
 * fake object is a real instance of one of them -- `idb` reads these type lists once, so
 * swapping in a fresh class per test would make its own earlier `instanceof` checks fail
 * silently against the new classes. The data itself lives in a plain `Map` that
 * `installFakeIndexedDb` recreates each call, so a fresh call models reopening the app
 * in the same browser (same classes, same "hardware") rather than carrying notes over.
 */
class FakeIDBRequest extends EventTarget {
  result: unknown = undefined;
  error: unknown = null;
}
class FakeIDBOpenDBRequest extends FakeIDBRequest {
  transaction: unknown = null;
}
class FakeIDBTransaction extends EventTarget {}
class FakeIDBDatabase {}
class FakeIDBObjectStore {}
class FakeIDBIndex {}
class FakeIDBCursor {}

vi.stubGlobal("IDBRequest", FakeIDBRequest);
vi.stubGlobal("IDBOpenDBRequest", FakeIDBOpenDBRequest);
vi.stubGlobal("IDBTransaction", FakeIDBTransaction);
vi.stubGlobal("IDBDatabase", FakeIDBDatabase);
vi.stubGlobal("IDBObjectStore", FakeIDBObjectStore);
vi.stubGlobal("IDBIndex", FakeIDBIndex);
vi.stubGlobal("IDBCursor", FakeIDBCursor);

function installFakeIndexedDb() {
  const databases = new Map<string, { store: Map<string, unknown> }>();

  function fire(target: EventTarget, type: string) {
    setTimeout(() => target.dispatchEvent(new Event(type)), 0);
  }

  function makeObjectStore(record: { store: Map<string, unknown> }, onOp: () => void) {
    const store = Object.create(FakeIDBObjectStore.prototype) as {
      clear(): FakeIDBRequest;
      put(value: { id: string }): FakeIDBRequest;
      getAll(): FakeIDBRequest;
    };
    Object.assign(store, {
      clear() {
        onOp();
        const request = new FakeIDBRequest();
        setTimeout(() => {
          record.store.clear();
          fire(request, "success");
        }, 0);
        return request;
      },
      put(value: { id: string }) {
        onOp();
        const request = new FakeIDBRequest();
        setTimeout(() => {
          record.store.set(value.id, value);
          request.result = value.id;
          fire(request, "success");
        }, 0);
        return request;
      },
      getAll() {
        onOp();
        const request = new FakeIDBRequest();
        setTimeout(() => {
          request.result = Array.from(record.store.values());
          fire(request, "success");
        }, 0);
        return request;
      },
    });
    return store;
  }

  function makeTransaction(record: { store: Map<string, unknown> }) {
    const tx = new FakeIDBTransaction();
    let pending = 0;
    let finished = false;
    let checkScheduled = false;
    function scheduleCheck() {
      if (checkScheduled || finished) return;
      checkScheduled = true;
      setTimeout(() => {
        checkScheduled = false;
        if (pending === 0 && !finished) {
          finished = true;
          tx.dispatchEvent(new Event("complete"));
        } else if (!finished) {
          scheduleCheck();
        }
      }, 0);
    }
    const store = makeObjectStore(record, () => {
      pending += 1;
      setTimeout(() => {
        pending -= 1;
        scheduleCheck();
      }, 0);
    });
    scheduleCheck();
    return Object.assign(tx, { objectStore: () => store });
  }

  function makeDatabase(record: { store: Map<string, unknown> }) {
    const db = Object.create(FakeIDBDatabase.prototype) as {
      objectStoreNames: { contains(name: string): boolean };
      createObjectStore: () => unknown;
      transaction: () => unknown;
    };
    Object.assign(db, {
      objectStoreNames: { contains: () => true },
      createObjectStore: () => makeObjectStore(record, () => {}),
      transaction: () => makeTransaction(record),
    });
    return db;
  }

  const fakeIndexedDB = {
    open(name: string) {
      const request = new FakeIDBOpenDBRequest();
      setTimeout(() => {
        let record = databases.get(name);
        const isNew = !record;
        if (!record) {
          record = { store: new Map() };
          databases.set(name, record);
        }
        const db = makeDatabase(record);
        request.result = db;
        if (isNew) {
          const upgradeEvent = Object.assign(new Event("upgradeneeded"), {
            oldVersion: 0,
            newVersion: 1,
          });
          request.dispatchEvent(upgradeEvent);
        }
        fire(request, "success");
      }, 0);
      return request;
    },
  };

  vi.stubGlobal("indexedDB", fakeIndexedDB);
}

describe("storage", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("[AC-018] saving a note never calls out to the network, only IndexedDB", async () => {
    installFakeIndexedDb();
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const storage = await import("./storage");

    await storage.saveNotes([
      { id: crypto.randomUUID(), text: "Local only", created_at: "t", modified_at: "t" },
    ]);

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("[AC-017] a note written before a reload is read back with its text and timestamps intact", async () => {
    installFakeIndexedDb();
    const storage = await import("./storage");
    const note = {
      id: crypto.randomUUID(),
      text: "Buy stamps before the post office shuts",
      created_at: "2026-12-08T08:00:00.000Z",
      modified_at: "2026-12-08T08:00:00.000Z",
    };

    await storage.saveNotes([note]);
    const reloaded = await storage.loadNotes();

    expect(reloaded).toEqual([note]);
  });

  it("[AC-017] several notes all survive a reload, not just the most recent one", async () => {
    installFakeIndexedDb();
    const storage = await import("./storage");
    const notes = [
      { id: crypto.randomUUID(), text: "First", created_at: "a", modified_at: "a" },
      { id: crypto.randomUUID(), text: "Second", created_at: "b", modified_at: "b" },
      { id: crypto.randomUUID(), text: "Third", created_at: "c", modified_at: "c" },
    ];

    await storage.saveNotes(notes);
    const reloaded = await storage.loadNotes();

    expect(reloaded).toHaveLength(3);
    expect(reloaded.map((n) => n.text).sort()).toEqual(["First", "Second", "Third"]);
  });

  it("[AC-017] saving again replaces the stored set, so a deleted note does not come back", async () => {
    installFakeIndexedDb();
    const storage = await import("./storage");
    const kept = { id: crypto.randomUUID(), text: "Kept", created_at: "a", modified_at: "a" };
    const deleted = {
      id: crypto.randomUUID(),
      text: "Deleted",
      created_at: "b",
      modified_at: "b",
    };

    await storage.saveNotes([kept, deleted]);
    await storage.saveNotes([kept]);
    const reloaded = await storage.loadNotes();

    expect(reloaded).toEqual([kept]);
  });

  it("[AC-018] with no IndexedDB in this browser, loading reports no notes instead of throwing", async () => {
    vi.stubGlobal("indexedDB", undefined);
    const storage = await import("./storage");

    await expect(storage.loadNotes()).resolves.toEqual([]);
    await expect(storage.isStorageAvailable()).resolves.toBe(false);
  });

  it("[AC-018] with IndexedDB reachable, storage reports itself available", async () => {
    installFakeIndexedDb();
    const storage = await import("./storage");

    await expect(storage.isStorageAvailable()).resolves.toBe(true);
  });
});
