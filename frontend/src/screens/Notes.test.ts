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

  it("[AC-009] all notes appear in one flat list ordered by most recent first", async () => {
    backing.notes = [
      {
        id: "n-old",
        text: "Oldest note",
        created_at: "2026-12-01T10:00:00.000Z",
        modified_at: "2026-12-01T10:00:00.000Z",
      },
      {
        id: "n-newest",
        text: "Newest note",
        created_at: "2026-12-07T10:00:00.000Z",
        modified_at: "2026-12-07T10:00:00.000Z",
      },
      {
        id: "n-middle",
        text: "Middle note",
        created_at: "2026-12-04T10:00:00.000Z",
        modified_at: "2026-12-04T10:00:00.000Z",
      },
    ];

    const wrapper = await mountNotes();

    const titles = wrapper.findAll("li").map((li) => li.text());
    expect(titles[0]).toContain("Newest note");
    expect(titles[1]).toContain("Middle note");
    expect(titles[2]).toContain("Oldest note");
  });

  it("[AC-009] editing an older note brings it back to the top of the list", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    backing.notes = [
      {
        id: "n-a",
        text: "Note A newest",
        created_at: "2026-12-07T10:00:00.000Z",
        modified_at: "2026-12-07T10:00:00.000Z",
      },
      {
        id: "n-b",
        text: "Note B oldest",
        created_at: "2026-12-01T10:00:00.000Z",
        modified_at: "2026-12-01T10:00:00.000Z",
      },
    ];

    const wrapper = await mountNotes();

    const editButton = wrapper
      .findAll("button")
      .find((b) => b.attributes("aria-label") === "Edit Note B oldest");
    await editButton!.trigger("click");
    const textarea = wrapper.find("#note-text");
    await textarea.setValue("Note B oldest\nnow edited");
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save changes"));
    await saveButton!.trigger("click");
    await flushPromises();

    const titles = wrapper.findAll("li").map((li) => li.text());
    expect(titles[0]).toContain("Note B oldest");
    expect(titles[1]).toContain("Note A newest");
  });

  it("[AC-010] a note's first line is shown as the title and the following text as a snippet beneath it", async () => {
    backing.notes = [
      {
        id: "n-multiline",
        text: "Pack for the trip\nPassport, charger, the blue jacket, and the spare key for the flat.",
        created_at: "2026-12-07T10:00:00.000Z",
        modified_at: "2026-12-07T10:00:00.000Z",
      },
    ];

    const wrapper = await mountNotes();

    const item = wrapper.find("li");
    expect(item.text()).toContain("Pack for the trip");
    expect(item.text()).toContain(
      "Passport, charger, the blue jacket, and the spare key for the flat.",
    );
  });

  it("[AC-011] only the flat list and the search box are offered, with no tags, folders or pinning controls", async () => {
    backing.notes = [
      {
        id: "n-only",
        text: "A single note",
        created_at: "2026-12-07T10:00:00.000Z",
        modified_at: "2026-12-07T10:00:00.000Z",
      },
    ];

    const wrapper = await mountNotes();

    expect(wrapper.find("#note-search").exists()).toBe(true);
    const text = wrapper.text().toLowerCase();
    expect(text).not.toContain("tag");
    expect(text).not.toContain("folder");
    expect(text).not.toContain("pin");
  });

  it("[AC-012] the list stays usable and responsive with a few thousand notes", async () => {
    backing.notes = Array.from({ length: 2500 }, (_, i) => ({
      id: `n-bulk-${i}`,
      text: `Bulk note ${i}\nSome following text for note number ${i}.`,
      created_at: new Date(2026, 0, 1, 0, 0, i).toISOString(),
      modified_at: new Date(2026, 0, 1, 0, 0, i).toISOString(),
    }));

    const start = performance.now();
    const wrapper = await mountNotes();
    const elapsed = performance.now() - start;

    expect(wrapper.findAll("li").length).toBe(2500);
    expect(elapsed).toBeLessThan(15000);

    const searchStart = performance.now();
    await wrapper.find("#note-search").setValue("number 10");
    await flushPromises();
    const searchElapsed = performance.now() - searchStart;

    expect(searchElapsed).toBeLessThan(15000);
    expect(wrapper.findAll("li").length).toBeGreaterThan(0);
  }, 20000);

  it("[AC-013] typing into the search box filters the list live to matching notes", async () => {
    backing.notes = [
      {
        id: "n-bike",
        text: "Bike shop list for Saturday\nCassette and chain.",
        created_at: "2026-12-07T19:22:00.000Z",
        modified_at: "2026-12-07T19:22:00.000Z",
      },
      {
        id: "n-dentist",
        text: "Call Dr. Alsted about the crown\nAsk about the morning slot.",
        created_at: "2026-12-02T09:40:00.000Z",
        modified_at: "2026-12-02T09:40:00.000Z",
      },
    ];

    const wrapper = await mountNotes();
    expect(wrapper.findAll("li").length).toBe(2);

    await wrapper.find("#note-search").setValue("bike");
    await flushPromises();

    const titles = wrapper.findAll("li").map((li) => li.text());
    expect(titles.length).toBe(1);
    expect(titles[0]).toContain("Bike shop list for Saturday");
    expect(wrapper.text()).not.toContain("Call Dr. Alsted");
  });

  it("[AC-014] a search in a different letter case still matches the note text", async () => {
    backing.notes = [
      {
        id: "n-case",
        text: "Sourdough recipe notes\nTry 68 percent water.",
        created_at: "2026-12-05T16:44:00.000Z",
        modified_at: "2026-12-05T16:44:00.000Z",
      },
    ];

    const wrapper = await mountNotes();

    await wrapper.find("#note-search").setValue("SOURDOUGH");
    await flushPromises();

    const titles = wrapper.findAll("li").map((li) => li.text());
    expect(titles.length).toBe(1);
    expect(titles[0]).toContain("Sourdough recipe notes");
  });

  it("[AC-015] clearing the search box shows the full reverse-chronological list again", async () => {
    backing.notes = [
      {
        id: "n-old",
        text: "Oldest note",
        created_at: "2026-12-01T10:00:00.000Z",
        modified_at: "2026-12-01T10:00:00.000Z",
      },
      {
        id: "n-newest",
        text: "Newest note",
        created_at: "2026-12-07T10:00:00.000Z",
        modified_at: "2026-12-07T10:00:00.000Z",
      },
    ];

    const wrapper = await mountNotes();

    await wrapper.find("#note-search").setValue("newest");
    await flushPromises();
    expect(wrapper.findAll("li").length).toBe(1);

    await wrapper.find("#note-search").setValue("");
    await flushPromises();

    const titles = wrapper.findAll("li").map((li) => li.text());
    expect(titles.length).toBe(2);
    expect(titles[0]).toContain("Newest note");
    expect(titles[1]).toContain("Oldest note");
  });

  it("[AC-016] a search term that matches nothing shows no notes and says so clearly", async () => {
    backing.notes = [
      {
        id: "n-only",
        text: "A single note about groceries",
        created_at: "2026-12-07T10:00:00.000Z",
        modified_at: "2026-12-07T10:00:00.000Z",
      },
    ];

    const wrapper = await mountNotes();

    await wrapper.find("#note-search").setValue("zzz-no-match-zzz");
    await flushPromises();

    expect(wrapper.findAll("li").length).toBe(0);
    expect(wrapper.text()).toContain("Nothing matched your search");
    expect(wrapper.text()).toContain(
      'No note in this browser contains "zzz-no-match-zzz". Try a shorter word, or clear the search to see every note again.',
    );
  });

  it("[AC-020] the page is laid out as a centred, readable column for a wide screen", async () => {
    const wrapper = await mountNotes();

    const html = wrapper.html();
    expect(html).toContain("max-w-[1280px]");
    expect(html).toContain("max-w-[860px]");
    expect(wrapper.find("#note-text").exists()).toBe(true);
    expect(wrapper.find("#note-search").exists()).toBe(true);
    expect(wrapper.findAll("li").length).toBeGreaterThan(0);
  });

  it("[AC-021] create, search, edit and delete all stay usable at a narrow mobile viewport", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 375 });
    window.dispatchEvent(new Event("resize"));

    const wrapper = await mountNotes();

    const text = `Mobile note ${crypto.randomUUID()}`;
    await wrapper.find("#note-text").setValue(text);
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    await saveButton!.trigger("click");
    await flushPromises();
    expect(wrapper.text()).toContain(text);

    await wrapper.find("#note-search").setValue(text);
    await flushPromises();
    expect(wrapper.findAll("li").length).toBe(1);
    await wrapper.find("#note-search").setValue("");
    await flushPromises();

    const editButton = wrapper
      .findAll("button")
      .find((b) => b.attributes("aria-label") === "Edit " + text);
    await editButton!.trigger("click");
    expect((wrapper.find("#note-text").element as HTMLTextAreaElement).value).toContain(text);
    await wrapper.find("#note-text").setValue(text + " edited");
    const saveChanges = wrapper.findAll("button").find((b) => b.text().includes("Save changes"));
    await saveChanges!.trigger("click");
    await flushPromises();

    const deleteButton = wrapper
      .findAll("button")
      .find((b) => b.attributes("aria-label") === "Delete " + text + " edited");
    await deleteButton!.trigger("click");
    const confirmButton = wrapper.findAll("button").find((b) => b.text().includes("Delete note"));
    await confirmButton!.trigger("click");
    await flushPromises();
    const listText = wrapper
      .findAll("li")
      .map((li) => li.text())
      .join(" ");
    expect(listText).not.toContain(text + " edited");

    Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
  });

  it("[AC-021] every action button offers at least a 44px touch target for mobile use", async () => {
    backing.notes = [
      {
        id: "n-touch",
        text: "Touch target note",
        created_at: "2026-12-07T10:00:00.000Z",
        modified_at: "2026-12-07T10:00:00.000Z",
      },
    ];
    const wrapper = await mountNotes();

    const editButton = wrapper
      .findAll("button")
      .find((b) => b.attributes("aria-label") === "Edit Touch target note");
    const deleteButton = wrapper
      .findAll("button")
      .find((b) => b.attributes("aria-label") === "Delete Touch target note");
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));

    expect(editButton!.classes().join(" ")).toContain("min-h-[44px]");
    expect(deleteButton!.classes().join(" ")).toContain("min-h-[44px]");
    expect(saveButton!.classes().join(" ")).toContain("min-h-[44px]");

    await editButton!.trigger("click");
    const cancelButton = wrapper.findAll("button").find((b) => b.text().includes("Cancel edit"));
    const openFullButton = wrapper
      .findAll("button")
      .find((b) => b.text().includes("Open full note"));
    expect(cancelButton!.classes().join(" ")).toContain("min-h-[44px]");
    expect(openFullButton!.classes().join(" ")).toContain("min-h-[44px]");
  });

  it("[AC-022] the app is usable immediately with no login, account or payment prompt", async () => {
    const wrapper = await mountNotes();

    await wrapper.find("#note-text").setValue("No account needed for this note");
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    await saveButton!.trigger("click");
    await flushPromises();
    expect(wrapper.text()).toContain("No account needed for this note");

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
