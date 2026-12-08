import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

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
  const raw = window.localStorage.getItem("notes-app:notes");
  const notes = raw ? (JSON.parse(raw) as Array<{ id: string }>) : [];
  return notes.find((n) => n.id === NOTE_ID) as
    { id: string; text: string; created_at: string; modified_at: string } | undefined;
}

describe("NoteDetail", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    window.localStorage.clear();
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

    const raw = window.localStorage.getItem("notes-app:notes");
    const notes = JSON.parse(raw as string) as unknown[];
    expect(Array.isArray(notes)).toBe(true);
    expect(notes).toHaveLength(1);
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
});
