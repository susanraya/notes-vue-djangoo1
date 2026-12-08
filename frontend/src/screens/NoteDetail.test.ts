import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import { describe, expect, it } from "vitest";

import NoteDetail from "./NoteDetail.vue";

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

describe("NoteDetail", () => {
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
    const saveButton = wrapper.findAll("button").find((b) => b.text().includes("Save note"));
    await saveButton!.trigger("click");
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 450));
    await flushPromises();

    expect(wrapper.text()).not.toContain("Unsaved changes");
    expect(wrapper.text()).toContain("Saved on this device");
  });
});
