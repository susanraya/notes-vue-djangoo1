import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * This story (US-006) moves persistence off `localStorage` and onto the IndexedDB
 * layer in `@/lib/storage` (AC-018). The screen only calls `loadNotes`/`saveNotes`
 * through that module, so the module is mocked here with a small in-memory stand-in --
 * real IndexedDB behaviour (the actual read/write/reload mechanics) is covered once,
 * directly, in `src/lib/storage.test.ts`.
 */
const { backing } = vi.hoisted(() => ({ backing: { notes: [] as unknown[] } }));

vi.mock("@/lib/storage", () => ({
  loadNotes: vi.fn(async () => backing.notes.map((n) => ({ ...(n as object) }))),
  saveNotes: vi.fn(async (notes: unknown[]) => {
    backing.notes = notes.map((n) => ({ ...(n as object) }));
  }),
  isStorageAvailable: vi.fn(async () => true),
}));

import Notes from "./Notes.vue";

async function mountNotes() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/notes", component: Notes },
      { path: "/note-detail", component: { template: "<div />" } },
    ],
  });
  await router.push("/notes");
  await router.isReady();
  const wrapper = mount(Notes, { global: { plugins: [router] } });
  await flushPromises();
  return wrapper;
}

function pasteEvent(entries: Record<string, string>) {
  const event = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent & {
    clipboardData: DataTransfer;
  };
  Object.defineProperty(event, "clipboardData", {
    value: { getData: (type: string) => entries[type] ?? "" },
  });
  return event;
}

describe("Notes", () => {
  beforeEach(() => {
    backing.notes = [];
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("[AC-001] a new note typed into the composer is created and appears in the note list", async () => {
    const wrapper = await mountNotes();

    const beforeCount = wrapper.findAll("li").length;
    const text = "Pick up the parcel\nIt is at the depot on Nørrebrogade.";
    await wrapper.find("#note-text").setValue(text);
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    await saveButton!.trigger("click");
    await flushPromises();

    expect(wrapper.text()).toContain("Pick up the parcel");
    expect(wrapper.findAll("li").length).toBe(beforeCount + 1);
    expect(wrapper.text()).toContain('Saved "Pick up the parcel" to this browser.');
  });

  it("[AC-001] the text of a saved note is exactly the text typed, no more and no less", async () => {
    const wrapper = await mountNotes();

    const text = "Exact note text, nothing added.";
    await wrapper.find("#note-text").setValue(text);
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    await saveButton!.trigger("click");
    await flushPromises();

    expect(backing.notes[0]).toMatchObject({ text });
  });

  it("[AC-002] pasting a file/attachment (no text/plain on the clipboard) inserts nothing", async () => {
    const wrapper = await mountNotes();

    const textarea = wrapper.find("#note-text");
    textarea.element.dispatchEvent(pasteEvent({ "text/html": "<img src='x.png'>" }));
    await flushPromises();

    expect((textarea.element as HTMLTextAreaElement).value).toBe("");
  });

  it("[AC-002] pasting rich text keeps only its plain-text content, no markup", async () => {
    const wrapper = await mountNotes();

    const textarea = wrapper.find("#note-text");
    textarea.element.dispatchEvent(
      pasteEvent({
        "text/plain": "Grocery list",
        "text/html": "<b>Grocery list</b>",
      }),
    );
    await flushPromises();

    expect((textarea.element as HTMLTextAreaElement).value).toBe("Grocery list");
    expect((textarea.element as HTMLTextAreaElement).value).not.toContain("<b>");
  });

  it("[AC-003] a saved note gets a created and a last-modified timestamp without any input", async () => {
    const wrapper = await mountNotes();

    await wrapper.find("#note-text").setValue("Timestamped note");
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    await saveButton!.trigger("click");
    await flushPromises();

    const created = backing.notes[0] as { created_at: string; modified_at: string };
    expect(created.created_at).toBeTruthy();
    expect(created.modified_at).toBeTruthy();
    expect(new Date(created.created_at).toString()).not.toBe("Invalid Date");
    expect(created.modified_at).toBe(created.created_at);
  });

  it("[AC-007] deleting a note removes it from the list and from this browser's storage", async () => {
    const wrapper = await mountNotes();

    const text = `Note to delete ${crypto.randomUUID()}`;
    await wrapper.find("#note-text").setValue(text);
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    await saveButton!.trigger("click");
    await flushPromises();

    expect(wrapper.text()).toContain(text);

    const deleteButton = wrapper
      .findAll("button")
      .find((b) => b.attributes("aria-label") === "Delete " + text);
    await deleteButton!.trigger("click");
    await flushPromises();

    const confirmButton = wrapper.findAll("button").find((b) => b.text().includes("Delete note"));
    await confirmButton!.trigger("click");
    await flushPromises();

    const listText = wrapper
      .findAll("li")
      .map((li) => li.text())
      .join(" ");
    expect(listText).not.toContain(text);
    expect(backing.notes.find((n) => (n as { text: string }).text === text)).toBeUndefined();
    expect(wrapper.text()).toContain("It is gone from this browser.");
  });

  it("[AC-008] a deleted note does not reappear after the app is reloaded", async () => {
    const wrapper = await mountNotes();

    const text = `Note gone after reload ${crypto.randomUUID()}`;
    await wrapper.find("#note-text").setValue(text);
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    await saveButton!.trigger("click");
    await flushPromises();

    const deleteButton = wrapper
      .findAll("button")
      .find((b) => b.attributes("aria-label") === "Delete " + text);
    await deleteButton!.trigger("click");
    await flushPromises();
    const confirmButton = wrapper.findAll("button").find((b) => b.text().includes("Delete note"));
    await confirmButton!.trigger("click");
    await flushPromises();

    wrapper.unmount();

    const reloaded = await mountNotes();

    expect(reloaded.text()).not.toContain(text);
    expect(backing.notes.find((n) => (n as { text: string }).text === text)).toBeUndefined();
  });

  it("[AC-017] notes saved in a previous session are read back from storage on load", async () => {
    backing.notes = [
      {
        id: "n-prior",
        text: "Survived a reload\nSecond line stays too.",
        created_at: "2026-12-01T10:00:00.000Z",
        modified_at: "2026-12-02T11:30:00.000Z",
      },
    ];

    const wrapper = await mountNotes();

    expect(wrapper.text()).toContain("Survived a reload");
  });

  it("[AC-017] the list shows a loading state before the stored notes resolve", async () => {
    const storage = await import("@/lib/storage");
    type StoredNote = Awaited<ReturnType<typeof storage.loadNotes>>[number];
    let resolveLoad!: (value: StoredNote[]) => void;
    vi.mocked(storage.loadNotes).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveLoad = resolve;
      }),
    );

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/notes", component: Notes }],
    });
    await router.push("/notes");
    await router.isReady();
    const wrapper = mount(Notes, { global: { plugins: [router] } });
    await flushPromises();

    expect(wrapper.text()).toContain("Reading notes from this browser");

    resolveLoad([]);
    await flushPromises();
    expect(wrapper.text()).not.toContain("Reading notes from this browser");
  });

  it("[AC-018] saving a note calls only the IndexedDB-backed storage module, no fetch/axios", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const storage = await import("@/lib/storage");

    const wrapper = await mountNotes();
    await wrapper.find("#note-text").setValue("Local only note");
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    await saveButton!.trigger("click");
    await flushPromises();

    expect(storage.saveNotes).toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("[AC-019] the page tells the user notes are local only and lost if browser data is cleared", async () => {
    const wrapper = await mountNotes();

    expect(wrapper.text()).toContain("Where these notes live");
    expect(wrapper.text()).toContain(
      "If you clear this browser's data for this site, the notes go with it.",
    );
  });
});
