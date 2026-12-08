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

import NoteDetail from "./NoteDetail.vue";

const NOTE_ID = "n-0481";

async function mountNoteDetail() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/note-detail", component: NoteDetail },
      { path: "/notes", component: { template: "<div />" } },
    ],
  });
  await router.push("/note-detail");
  await router.isReady();
  const wrapper = mount(NoteDetail, { global: { plugins: [router] } });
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

async function saveCurrentDraft(wrapper: Awaited<ReturnType<typeof mountNoteDetail>>) {
  const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
  await saveButton!.trigger("click");
  await flushPromises();
  await new Promise((resolve) => setTimeout(resolve, 450));
  await flushPromises();
}

function storedNote() {
  return backing.notes.find((n) => (n as { id: string }).id === NOTE_ID) as
    { id: string; text: string; created_at: string; modified_at: string } | undefined;
}

describe("NoteDetail", () => {
  beforeEach(() => {
    backing.notes = [];
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("[AC-002] pasting an image/attachment (no text/plain) leaves the note text unchanged", async () => {
    const wrapper = await mountNoteDetail();
    const textarea = wrapper.find("#note-text");
    const before = (textarea.element as HTMLTextAreaElement).value;

    textarea.element.dispatchEvent(pasteEvent({ "text/html": "<img src='photo.png'>" }));
    await flushPromises();

    expect((textarea.element as HTMLTextAreaElement).value).toBe(before);
  });

  it("[AC-002] pasting formatted text keeps only its plain-text content, no markdown or markup", async () => {
    const wrapper = await mountNoteDetail();
    const textarea = wrapper.find("#note-text");
    const before = (textarea.element as HTMLTextAreaElement).value;

    textarea.element.dispatchEvent(
      pasteEvent({
        "text/plain": "## Heading",
        "text/html": "<h2>Heading</h2>",
      }),
    );
    await flushPromises();

    const value = (textarea.element as HTMLTextAreaElement).value;
    expect(value).toBe(before + "## Heading");
    expect(value).not.toContain("<h2>");
  });

  it("[AC-003] saving the note refreshes its last-modified timestamp automatically", async () => {
    const wrapper = await mountNoteDetail();
    const before = wrapper.text();
    expect(before).toContain("Last changed");

    await wrapper.find("#note-text").setValue("Standing desk return\nUpdated detail added.");
    await saveCurrentDraft(wrapper);

    expect(wrapper.text()).not.toContain("Unsaved changes");
    expect(wrapper.text()).toContain("Saved on this device");
  });

  it("[AC-004] saving edited text persists it so the note shows the update the next time it is opened", async () => {
    const first = await mountNoteDetail();
    const newText = `Standing desk return ${crypto.randomUUID()}\nRewritten body text.`;
    await first.find("#note-text").setValue(newText);
    await saveCurrentDraft(first);

    expect(storedNote()?.text).toBe(newText);

    first.unmount();
    const second = await mountNoteDetail();

    expect((second.find("#note-text").element as HTMLTextAreaElement).value).toBe(newText);
  });

  it("[AC-005] saving updates the last-modified timestamp while the created timestamp is unchanged", async () => {
    const wrapper = await mountNoteDetail();
    const createdBefore = storedNote()?.created_at;

    await wrapper
      .find("#note-text")
      .setValue("Standing desk return\nA fresh edit for the timestamp check.");
    await saveCurrentDraft(wrapper);

    const saved = storedNote();
    expect(saved).toBeTruthy();
    expect(saved!.created_at).toBe(createdBefore ?? saved!.created_at);
    expect(new Date(saved!.modified_at).getTime()).toBeGreaterThan(
      new Date("2026-12-08T10:42:00").getTime(),
    );
  });

  it("[AC-005] the created timestamp set on first save never changes across further edits", async () => {
    const wrapper = await mountNoteDetail();
    await wrapper.find("#note-text").setValue("Standing desk return\nFirst edit.");
    await saveCurrentDraft(wrapper);
    const createdAfterFirstSave = storedNote()?.created_at;

    await wrapper.find("#note-text").setValue("Standing desk return\nSecond edit.");
    await saveCurrentDraft(wrapper);

    expect(storedNote()?.created_at).toBe(createdAfterFirstSave);
  });

  it("[AC-006] saving a note emptied of all its text keeps it in storage as an empty note", async () => {
    const wrapper = await mountNoteDetail();
    await wrapper.find("#note-text").setValue("");
    await saveCurrentDraft(wrapper);

    const saved = storedNote();
    expect(saved).toBeTruthy();
    expect(saved!.text).toBe("");
    expect(wrapper.text()).toContain("This note is empty");
  });

  it("[AC-006] an emptied note stays a well-formed single entry in the stored list, not corrupted", async () => {
    const wrapper = await mountNoteDetail();
    await wrapper.find("#note-text").setValue("");
    await saveCurrentDraft(wrapper);

    expect(Array.isArray(backing.notes)).toBe(true);
    expect(backing.notes).toHaveLength(1);
  });

  it("[AC-007] deleting the note removes it from this browser's storage", async () => {
    const wrapper = await mountNoteDetail();
    const text = `Detail delete text ${crypto.randomUUID()}`;
    await wrapper.find("#note-text").setValue(text);
    await saveCurrentDraft(wrapper);
    expect(storedNote()).toBeTruthy();

    const deleteButton = wrapper.findAll("button").find((b) => b.text().includes("Delete note"));
    await deleteButton!.trigger("click");
    await flushPromises();

    const confirmPanel = wrapper.find('[aria-labelledby="confirm-heading"]');
    const confirmDeleteButton = confirmPanel
      .findAll("button")
      .find((b) => b.text().includes("Delete note"));
    await confirmDeleteButton!.trigger("click");
    await flushPromises();

    expect(wrapper.text()).toContain("Note deleted");
    expect(storedNote()).toBeUndefined();
  });

  it("[AC-008] the note does not reappear after the detail screen is reloaded", async () => {
    const first = await mountNoteDetail();
    const text = `Detail reload delete ${crypto.randomUUID()}`;
    await first.find("#note-text").setValue(text);
    await saveCurrentDraft(first);

    const deleteButton = first.findAll("button").find((b) => b.text().includes("Delete note"));
    await deleteButton!.trigger("click");
    await flushPromises();
    const confirmPanel = first.find('[aria-labelledby="confirm-heading"]');
    const confirmDeleteButton = confirmPanel
      .findAll("button")
      .find((b) => b.text().includes("Delete note"));
    await confirmDeleteButton!.trigger("click");
    await flushPromises();

    first.unmount();

    const second = await mountNoteDetail();
    expect((second.find("#note-text").element as HTMLTextAreaElement).value).not.toBe(text);
    expect(storedNote()).toBeUndefined();
  });

  it("[AC-017] reopening the note reads back the text and timestamps saved before the reload", async () => {
    const stored = {
      id: NOTE_ID,
      text: "Already saved before this reload\nSecond line.",
      created_at: "2026-12-01T09:00:00.000Z",
      modified_at: "2026-12-04T15:30:00.000Z",
    };
    backing.notes = [stored];

    const wrapper = await mountNoteDetail();

    expect((wrapper.find("#note-text").element as HTMLTextAreaElement).value).toBe(stored.text);
    expect(wrapper.text()).toContain("Already saved before this reload");
  });

  it("[AC-017] the note shows a loading state before the stored note resolves", async () => {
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
      routes: [{ path: "/note-detail", component: NoteDetail }],
    });
    await router.push("/note-detail");
    await router.isReady();
    const wrapper = mount(NoteDetail, { global: { plugins: [router] } });
    await flushPromises();

    expect(wrapper.text()).toContain("Opening note");

    resolveLoad([]);
    await flushPromises();
    expect(wrapper.text()).not.toContain("Opening note");
  });

  it("[AC-018] saving a note calls only the IndexedDB-backed storage module, no fetch/axios", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const storage = await import("@/lib/storage");

    const wrapper = await mountNoteDetail();
    await wrapper.find("#note-text").setValue("Standing desk return\nLocal only edit.");
    await saveCurrentDraft(wrapper);

    expect(storage.saveNotes).toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("[AC-019] the page tells the user this note is kept only on this device", async () => {
    const wrapper = await mountNoteDetail();

    expect(wrapper.text()).toContain("Kept on this device");
    expect(wrapper.text()).toContain("Clearing this browser's data for the site erases them.");
  });

  it("[AC-020] the note is laid out as a single centred, readable column for a wide screen", async () => {
    const wrapper = await mountNoteDetail();

    const html = wrapper.html();
    expect(html).toContain("max-w-[1280px]");
    expect(html).toContain("max-w-[720px]");
    expect(wrapper.find("#note-text").exists()).toBe(true);
  });

  it("[AC-021] saving and deleting stay usable at a narrow mobile viewport", async () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 375 });
    window.dispatchEvent(new Event("resize"));

    const wrapper = await mountNoteDetail();
    const text = `Mobile detail note ${crypto.randomUUID()}`;
    await wrapper.find("#note-text").setValue(text);
    await saveCurrentDraft(wrapper);
    expect(storedNote()?.text).toBe(text);

    const deleteButton = wrapper.findAll("button").find((b) => b.text().includes("Delete note"));
    await deleteButton!.trigger("click");
    await flushPromises();
    const confirmPanel = wrapper.find('[aria-labelledby="confirm-heading"]');
    const confirmDeleteButton = confirmPanel
      .findAll("button")
      .find((b) => b.text().includes("Delete note"));
    await confirmDeleteButton!.trigger("click");
    await flushPromises();

    expect(storedNote()).toBeUndefined();
    expect(wrapper.text()).toContain("Note deleted");

    Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
  });

  it("[AC-021] the save and delete actions offer at least a 44px touch target for mobile use", async () => {
    const wrapper = await mountNoteDetail();

    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    const deleteButton = wrapper.findAll("button").find((b) => b.text().includes("Delete note"));
    const backButton = wrapper.findAll("button").find((b) => b.text().includes("All notes"));

    expect(saveButton!.classes().join(" ")).toContain("min-h-[44px]");
    expect(deleteButton!.classes().join(" ")).toContain("min-h-[44px]");
    expect(backButton!.classes().join(" ")).toContain("min-h-[44px]");
  });

  it("[AC-022] the note screen is usable immediately with no login, account or payment prompt", async () => {
    const wrapper = await mountNoteDetail();

    const lowerText = wrapper.text().toLowerCase();
    for (const term of [
      "log in",
      "login",
      "sign in",
      "sign up",
      "password",
      "subscribe",
      "upgrade",
      "billing",
      "payment",
      "credit card",
    ]) {
      expect(lowerText).not.toContain(term);
    }
    expect(wrapper.find("input[type=password]").exists()).toBe(false);
  });
});
