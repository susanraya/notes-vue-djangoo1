import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("[AC-001] a new note typed into the composer is created and appears in the note list", async () => {
    const wrapper = await mountNotes();
    await vi.runAllTimersAsync();
    await flushPromises();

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
    await vi.runAllTimersAsync();
    await flushPromises();

    const text = "Exact note text, nothing added.";
    await wrapper.find("#note-text").setValue(text);
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    await saveButton!.trigger("click");
    await flushPromises();

    const stored = JSON.parse(window.localStorage.getItem("notes-app:notes") as string);
    expect(stored[0].text).toBe(text);
  });

  it("[AC-002] pasting a file/attachment (no text/plain on the clipboard) inserts nothing", async () => {
    const wrapper = await mountNotes();
    await vi.runAllTimersAsync();
    await flushPromises();

    const textarea = wrapper.find("#note-text");
    textarea.element.dispatchEvent(pasteEvent({ "text/html": "<img src='x.png'>" }));
    await flushPromises();

    expect((textarea.element as HTMLTextAreaElement).value).toBe("");
  });

  it("[AC-002] pasting rich text keeps only its plain-text content, no markup", async () => {
    const wrapper = await mountNotes();
    await vi.runAllTimersAsync();
    await flushPromises();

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
    await vi.runAllTimersAsync();
    await flushPromises();

    await wrapper.find("#note-text").setValue("Timestamped note");
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    await saveButton!.trigger("click");
    await flushPromises();

    const stored = JSON.parse(window.localStorage.getItem("notes-app:notes") as string);
    const created = stored[0];
    expect(created.created_at).toBeTruthy();
    expect(created.modified_at).toBeTruthy();
    expect(new Date(created.created_at).toString()).not.toBe("Invalid Date");
    expect(created.modified_at).toBe(created.created_at);
  });

  it("[AC-007] deleting a note removes it from the list and from this browser's storage", async () => {
    const wrapper = await mountNotes();
    await vi.runAllTimersAsync();
    await flushPromises();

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
    const stored = JSON.parse(window.localStorage.getItem("notes-app:notes") as string);
    expect(stored.find((n: { text: string }) => n.text === text)).toBeUndefined();
    expect(wrapper.text()).toContain("It is gone from this browser.");
  });

  it("[AC-008] a deleted note does not reappear after the app is reloaded", async () => {
    const wrapper = await mountNotes();
    await vi.runAllTimersAsync();
    await flushPromises();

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
    await vi.runAllTimersAsync();
    await flushPromises();

    expect(reloaded.text()).not.toContain(text);
    const stored = JSON.parse(window.localStorage.getItem("notes-app:notes") as string);
    expect(stored.find((n: { text: string }) => n.text === text)).toBeUndefined();
  });
});
