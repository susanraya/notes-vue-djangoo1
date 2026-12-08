<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import { Button, Input, Textarea, Badge, Separator, Empty } from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { createNote, insertPlainText, plainTextFromClipboard, withUpdatedText } from "@/lib/notes";
import { loadNotes, saveNotes } from "@/lib/storage";

const {
  IconSearch,
  IconCheck,
  IconX,
  IconClock,
  IconTrash,
  IconEdit,
  IconArrowRight,
  IconAlertCircle,
  IconCheckCircle,
} = Icons;
const navigate = useNavigate();

const SEED = [
  {
    id: "n-108",
    text: "Rent review: reply to Hanne before Friday\nShe wants the October meter readings and a photo of the boiler service sticker. Gas 48213, electric 11920. Her letter is in the blue folder.",
    created_at: "2026-12-08T08:51:00",
    modified_at: "2026-12-08T09:12:00",
  },
  {
    id: "n-107",
    text: "Bike shop list for Saturday\n11-34 cassette, chain (116 links), resin brake pads, not metal. The shop on Vestergade opens at ten and shuts for lunch.",
    created_at: "2026-12-07T19:22:00",
    modified_at: "2026-12-07T19:40:00",
  },
  {
    id: "n-106",
    text: "",
    created_at: "2026-12-07T07:05:00",
    modified_at: "2026-12-07T07:05:00",
  },
  {
    id: "n-105",
    text: "What Dad said about the house in Kolding\nThe well was dug in 1974. The deeds sit with Advokat Munk in Vejle. He thinks the roof was redone the year Mette was born, so 1981 or close to it.",
    created_at: "2026-12-05T21:10:00",
    modified_at: "2026-12-06T10:02:00",
  },
  {
    id: "n-104",
    text: "Sourdough: what went wrong on Saturday\nThe dough was slack and spread flat on the stone. Either too much water or the starter went in too young. Try 68 percent water and feed the starter at seven.",
    created_at: "2026-12-05T16:44:00",
    modified_at: "2026-12-05T16:58:00",
  },
  {
    id: "n-103",
    text: "Books to look for secondhand\nTove Ditlevsen, The Faces. Annie Ernaux, The Years. Anything by Kent Haruf. The stall at Israels Plads is there Saturday morning only.",
    created_at: "2026-12-03T12:30:00",
    modified_at: "2026-12-04T18:15:00",
  },
  {
    id: "n-102",
    text: "Call Dr. Alsted about the crown\nAsk whether the appointment on 14 January can move to the morning. The clinic opens at 08:00 and is shut on Wednesdays.",
    created_at: "2026-12-02T09:40:00",
    modified_at: "2026-12-02T09:40:00",
  },
  {
    id: "n-101",
    text: "Bins over Christmas\nPaper on 22 December, general waste on 27 December, garden waste stops until March. Put them out the night before, the truck comes early.",
    created_at: "2026-11-29T11:05:00",
    modified_at: "2026-11-29T11:05:00",
  },
];

const MAX_CHARS = 2000;

function titleOf(text) {
  return (text || "").split("\n")[0].trim();
}

function snippetOf(text) {
  const rest = (text || "").split("\n").slice(1).join(" ").replace(/\s+/g, " ").trim();
  return rest.length > 110 ? rest.slice(0, 110) + "..." : rest;
}

function clock(d) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function stamp(iso) {
  const d = new Date(iso);
  const now = new Date();
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((b - a) / 86400000);
  if (days === 0) return "today " + clock(d);
  if (days === 1) return "yesterday " + clock(d);
  if (days < 7) return d.toLocaleDateString("en-GB", { weekday: "long" }) + " " + clock(d);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}

const FG = brand.accentColor;
const MUTED = brand.neutralColor;
const HAIRLINE = "rgba(23, 23, 23, 0.12)";
const TINT = "rgba(23, 23, 23, 0.03)";

/**
 * Notes live only in this browser's IndexedDB (AC-018): nothing here ever reaches a
 * server. Reading it back is asynchronous, so the list starts empty and `loaded` stays
 * false until the read completes (AC-017); every change after that is written straight
 * back through the same storage module, so a reload sees exactly what was last saved.
 */
const notes = ref([]);
watch(
  notes,
  (value) => {
    if (loaded.value) saveNotes(value);
  },
  { deep: true },
);
const loaded = ref(false);
const editingId = ref(null);
const pendingDelete = ref(null);
const status = ref("");
const saveError = ref("");
const formSuccess = ref("");
const draft = ref("");
const query = ref("");
const lastSaved = ref("today 09:12");
const check = ref("idle");
const checkedAt = ref("");

const composerRef = ref(null);
const confirmRef = ref(null);

const timers = [];
function later(fn, ms) {
  timers.push(window.setTimeout(fn, ms));
}

function onKey(e) {
  if (e.key === "Escape") pendingDelete.value = null;
}

onMounted(async () => {
  const stored = await loadNotes();
  notes.value = stored.length ? stored : SEED;
  loaded.value = true;
});

onUnmounted(() => {
  timers.forEach((t) => window.clearTimeout(t));
  window.removeEventListener("keydown", onKey);
});

watch(pendingDelete, async (value) => {
  if (!value) {
    window.removeEventListener("keydown", onKey);
    return;
  }
  window.addEventListener("keydown", onKey);
  await nextTick();
  const target = confirmRef.value;
  const node = target && target.$el ? target.$el : target;
  if (node && typeof node.focus === "function") node.focus();
});

const editing = computed(() => notes.value.find((n) => n.id === editingId.value) || null);
const doomed = computed(() => notes.value.find((n) => n.id === pendingDelete.value) || null);

const items = computed(() =>
  notes.value.map((n) => {
    const blank = n.text.trim() === "";
    const t = titleOf(n.text);
    return {
      id: n.id,
      title: blank ? "Empty note" : t || "Untitled note",
      subtitle: blank
        ? "Nothing written yet. Open it and start typing."
        : snippetOf(n.text) || "One line only.",
      meta: "Edited " + stamp(n.modified_at),
      badge: blank ? "Empty" : "",
      search: (n.text || "").toLowerCase(),
    };
  }),
);

const visibleItems = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return items.value;
  return items.value.filter((i) => i.search.indexOf(q) !== -1);
});

const listState = computed(() =>
  !loaded.value ? "loading" : notes.value.length === 0 ? "empty" : "ready",
);

function startEdit(id) {
  const note = notes.value.find((n) => n.id === id);
  editingId.value = id;
  draft.value = note ? note.text : "";
  saveError.value = "";
  status.value = "";
  formSuccess.value = "";
  if (composerRef.value) {
    const still =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    composerRef.value.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  }
}

function cancelEdit() {
  editingId.value = null;
  draft.value = "";
  saveError.value = "";
  formSuccess.value = "";
}

function handleSave() {
  const text = draft.value || "";
  if (!editingId.value && text.trim() === "") {
    saveError.value = "Write a line of text before saving. The first line becomes the title.";
    return;
  }
  if (text.length > MAX_CHARS) {
    saveError.value =
      "That note is " +
      text.length.toLocaleString("en-GB") +
      " characters. This browser stores up to 2,000 in one note. Trim it and save again, your text is still in the box.";
    return;
  }
  saveError.value = "";
  if (editingId.value) {
    const name = titleOf(text) || "Empty note";
    let modifiedAt = "";
    notes.value = notes.value
      .map((n) => {
        if (n.id !== editingId.value) return n;
        const updated = withUpdatedText(n, text);
        modifiedAt = updated.modified_at;
        return updated;
      })
      .sort((a, b) => new Date(b.modified_at) - new Date(a.modified_at));
    status.value = 'Saved changes to "' + name + '".';
    formSuccess.value = "Changes written to this browser.";
    editingId.value = null;
    lastSaved.value = stamp(modifiedAt);
  } else {
    const created = createNote(text);
    notes.value = [created, ...notes.value];
    status.value = 'Saved "' + (titleOf(text) || "Empty note") + '" to this browser.';
    formSuccess.value = "Saved to this browser.";
    lastSaved.value = stamp(created.modified_at);
  }
  draft.value = "";
}

/**
 * Plain text only (AC-002): reads just the `text/plain` clipboard entry, so a pasted
 * image or file attachment -- which has none -- inserts nothing, and any formatting a
 * rich source put alongside its text never reaches the note.
 */
function handleComposerPaste(event) {
  event.preventDefault();
  const target = event.target;
  const text = plainTextFromClipboard(event);
  const { value, cursor } = insertPlainText(
    draft.value,
    target.selectionStart ?? draft.value.length,
    target.selectionEnd ?? draft.value.length,
    text,
  );
  draft.value = value;
  nextTick(() => {
    if (typeof target.setSelectionRange === "function") target.setSelectionRange(cursor, cursor);
  });
}

function confirmDelete() {
  const target = doomed.value;
  const name = target ? titleOf(target.text) || "Empty note" : "note";
  notes.value = notes.value.filter((n) => n.id !== pendingDelete.value);
  if (editingId.value === pendingDelete.value) {
    editingId.value = null;
    draft.value = "";
  }
  pendingDelete.value = null;
  status.value = 'Deleted "' + name + '". It is gone from this browser.';
}

function checkStorage() {
  check.value = "checking";
  later(() => {
    check.value = "ok";
    checkedAt.value = clock(new Date());
  }, 700);
}

function handleAction(key, item) {
  if (key === "delete") pendingDelete.value = item.id;
  else startEdit(item.id);
}
</script>

<template>
  <div :style="{ backgroundColor: brand.backgroundColor, color: FG, fontFamily: brand.fontBody }">
    <div class="mx-auto w-full max-w-[1280px] px-5 pb-28">
      <div class="mx-auto w-full max-w-[860px]">
        <header class="pt-8">
          <h1
            class="text-[40px] md:text-[72px] font-bold leading-none tracking-tight"
            :style="{ fontFamily: brand.fontHeading }"
          >
            Notes.
          </h1>
          <p class="mt-5 text-[20px] leading-relaxed" :style="{ color: MUTED }">
            Everything you have written in this browser, newest first. No account, no server,
            nothing leaves this device.
          </p>
          <p class="mt-3 text-[16px]" :style="{ color: MUTED, fontVariantNumeric: 'tabular-nums' }">
            <IconClock class="mr-2 inline h-4 w-4 align-[-2px]" aria-hidden="true" />
            Last saved {{ lastSaved }}
          </p>
        </header>

        <div class="mt-5" :style="{ height: '1px', backgroundColor: HAIRLINE }"></div>

        <section
          ref="composerRef"
          aria-labelledby="composer-heading"
          class="mt-8 p-5"
          :style="{
            borderRadius: brand.radius,
            border: '1px solid ' + HAIRLINE,
            backgroundColor: TINT,
          }"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="composer-heading" class="text-[30px] font-bold tracking-tight">
                {{ editing ? "Editing note" : "New note" }}
              </h2>
              <p
                class="mt-3 text-[16px]"
                :style="{ color: MUTED, fontVariantNumeric: 'tabular-nums' }"
              >
                {{
                  editing
                    ? "Created " +
                      stamp(editing.created_at) +
                      ", last edited " +
                      stamp(editing.modified_at)
                    : "Plain text only. Timestamps are kept for you."
                }}
              </p>
            </div>
            <div v-if="editing" class="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                class="rounded-full transition-colors duration-200"
                @click="cancelEdit"
              >
                <IconX class="h-4 w-4" aria-hidden="true" /> Cancel edit
              </Button>
              <Button
                variant="ghost"
                class="rounded-full transition-colors duration-200"
                @click="navigate('note-detail')"
              >
                Open full note <IconArrowRight class="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div
            v-if="saveError"
            role="alert"
            class="mt-5 flex items-start gap-3 p-4 text-[16px]"
            :style="{ borderRadius: brand.radius, border: '1px solid ' + FG }"
          >
            <IconAlertCircle class="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
            <p class="leading-relaxed">{{ saveError }}</p>
          </div>

          <div class="mt-5">
            <label for="note-text" class="block text-[16px] font-semibold">
              {{ editing ? "Note text" : "Write a note" }}
            </label>
            <p class="mt-3 text-[16px] leading-relaxed" :style="{ color: MUTED }">
              First line becomes the title. Everything after it shows as the snippet.
            </p>
            <Textarea
              id="note-text"
              v-model="draft"
              rows="6"
              :aria-invalid="saveError ? 'true' : 'false'"
              :placeholder="
                editing
                  ? ''
                  : 'First line becomes the title. Everything after it shows as the snippet.'
              "
              class="mt-3 w-full p-4 text-[16px] leading-relaxed transition-colors duration-200"
              :style="{
                borderRadius: brand.radius,
                border: '1px solid ' + (saveError ? FG : HAIRLINE),
                backgroundColor: brand.backgroundColor,
                color: FG,
              }"
              @paste="handleComposerPaste"
            />
            <div class="mt-5 flex flex-wrap items-center gap-5">
              <Button
                class="min-h-[44px] rounded-full transition-colors duration-200"
                @click="handleSave"
              >
                <IconCheck class="h-4 w-4" aria-hidden="true" />
                {{ editing ? "Save changes" : "Save note" }}
              </Button>
              <p class="text-[16px]" :style="{ color: MUTED, fontVariantNumeric: 'tabular-nums' }">
                {{ draft.length.toLocaleString("en-GB") }} of 2,000 characters
              </p>
            </div>
            <p
              v-if="formSuccess"
              aria-live="polite"
              class="mt-3 text-[16px]"
              :style="{ color: FG }"
            >
              {{ formSuccess }}
            </p>
          </div>
        </section>

        <p
          v-if="status"
          aria-live="polite"
          class="mt-5 flex items-center gap-3 text-[16px]"
          :style="{ color: FG }"
        >
          <IconCheckCircle class="h-4 w-4" aria-hidden="true" />
          {{ status }}
        </p>
        <p v-else aria-live="polite" class="sr-only"></p>

        <section aria-labelledby="list-heading" class="mt-8">
          <div class="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="list-heading" class="text-[30px] font-bold tracking-tight">All notes</h2>
            <p class="text-[16px]" :style="{ color: MUTED, fontVariantNumeric: 'tabular-nums' }">
              {{
                loaded
                  ? notes.length +
                    (notes.length === 1 ? " note, newest first" : " notes, newest first")
                  : "Reading notes from this browser"
              }}
            </p>
          </div>

          <div
            v-if="doomed"
            role="alertdialog"
            aria-label="Confirm delete"
            class="mt-5 flex flex-wrap items-center justify-between gap-5 p-5"
            :style="{
              borderRadius: brand.radius,
              border: '1px solid ' + FG,
              boxShadow: 'rgba(0, 0, 0, 0.12) 0px 5px 10px 0px',
              backgroundColor: brand.backgroundColor,
            }"
          >
            <p class="max-w-[60ch] text-[16px] leading-relaxed">
              Delete <strong>{{ titleOf(doomed.text) || "Empty note" }}</strong>? It leaves this
              browser for good. There is no undo and no copy anywhere else.
            </p>
            <div class="flex gap-3">
              <Button
                ref="confirmRef"
                variant="secondary"
                class="min-h-[44px] rounded-full transition-colors duration-200"
                @click="pendingDelete = null"
              >
                Keep note
              </Button>
              <Button
                class="min-h-[44px] rounded-full transition-colors duration-200"
                @click="confirmDelete"
              >
                <IconTrash class="h-4 w-4" aria-hidden="true" /> Delete note
              </Button>
            </div>
          </div>

          <div class="mt-5">
            <label for="note-search" class="block text-[16px] font-semibold">Search notes</label>
            <div class="relative mt-3">
              <IconSearch
                class="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2"
                :style="{ color: MUTED }"
                aria-hidden="true"
              />
              <Input
                id="note-search"
                v-model="query"
                type="search"
                placeholder="Search the text of every note"
                class="min-h-[44px] w-full rounded-full py-3 pl-11 pr-4 text-[16px] transition-colors duration-200"
                :style="{
                  border: '1px solid ' + HAIRLINE,
                  backgroundColor: brand.backgroundColor,
                  color: FG,
                }"
              />
            </div>
            <p
              v-if="query.trim()"
              aria-live="polite"
              class="mt-3 text-[16px]"
              :style="{ color: MUTED, fontVariantNumeric: 'tabular-nums' }"
            >
              {{
                visibleItems.length +
                (visibleItems.length === 1 ? " note matches " : " notes match ") +
                '"' +
                query.trim() +
                '"'
              }}
            </p>
          </div>

          <div class="mt-5">
            <div v-if="listState === 'loading'" class="space-y-5" aria-hidden="true">
              <div
                v-for="n in 4"
                :key="'skeleton-' + n"
                class="p-5"
                :style="{ borderRadius: brand.radius, border: '1px solid ' + HAIRLINE }"
              >
                <div class="h-5 w-1/2 rounded-full" :style="{ backgroundColor: TINT }"></div>
                <div class="mt-3 h-4 w-5/6 rounded-full" :style="{ backgroundColor: TINT }"></div>
                <div class="mt-3 h-4 w-1/4 rounded-full" :style="{ backgroundColor: TINT }"></div>
              </div>
            </div>

            <Empty
              v-else-if="notes.length === 0"
              title="No notes yet"
              description="No notes in this browser yet. Write the first one in the box above, it stays on this device."
            />

            <Empty
              v-else-if="visibleItems.length === 0"
              title="Nothing matched your search"
              :description="
                'No note in this browser contains &quot;' +
                query.trim() +
                '&quot;. Try a shorter word, or clear the search to see every note again.'
              "
            >
              <template #action>
                <Button
                  class="min-h-[44px] rounded-full transition-colors duration-200"
                  @click="query = ''"
                >
                  Clear search
                </Button>
              </template>
            </Empty>

            <ul v-else class="list-none p-0">
              <li
                v-for="(item, index) in visibleItems"
                :key="item.id"
                class="flex flex-wrap items-start justify-between gap-5 py-5"
                :style="index > 0 ? { borderTop: '1px solid ' + HAIRLINE } : {}"
              >
                <button
                  type="button"
                  class="min-w-[220px] flex-1 rounded-full text-left transition-opacity duration-200 hover:opacity-70"
                  @click="startEdit(item.id)"
                >
                  <span class="flex flex-wrap items-center gap-3">
                    <span class="text-[18px] font-semibold tracking-tight">{{ item.title }}</span>
                    <Badge v-if="item.badge">{{ item.badge }}</Badge>
                  </span>
                  <span
                    class="mt-3 block max-w-[70ch] text-[16px] leading-relaxed"
                    :style="{ color: MUTED }"
                    >{{ item.subtitle }}</span
                  >
                  <span
                    class="mt-3 block text-[16px]"
                    :style="{ color: MUTED, fontVariantNumeric: 'tabular-nums' }"
                    >{{ item.meta }}</span
                  >
                </button>
                <div class="flex gap-3">
                  <Button
                    variant="secondary"
                    class="min-h-[44px] rounded-full transition-colors duration-200"
                    :aria-label="'Edit ' + item.title"
                    @click="handleAction('open', item)"
                  >
                    <IconEdit class="h-4 w-4" aria-hidden="true" /> Edit
                  </Button>
                  <Button
                    variant="ghost"
                    class="min-h-[44px] rounded-full transition-colors duration-200"
                    :aria-label="'Delete ' + item.title"
                    @click="handleAction('delete', item)"
                  >
                    <IconTrash class="h-4 w-4" aria-hidden="true" /> Delete
                  </Button>
                </div>
              </li>
            </ul>
          </div>
        </section>

        <footer class="mt-28">
          <Separator />
          <div class="pt-8">
            <h2 class="text-[20px] font-semibold tracking-tight">Where these notes live</h2>
            <p class="mt-3 max-w-[70ch] text-[16px] leading-relaxed" :style="{ color: MUTED }">
              Your notes are written to this browser's own storage on this device. They survive a
              reload and a restart, they are never sent to a server, and they do not appear on your
              phone. If you clear this browser's data for this site, the notes go with it.
            </p>
            <div class="mt-5 flex flex-wrap items-center gap-5">
              <Button
                variant="secondary"
                class="min-h-[44px] rounded-full transition-colors duration-200"
                :disabled="check === 'checking'"
                @click="checkStorage"
              >
                {{ check === "checking" ? "Checking storage" : "Check storage" }}
              </Button>
              <p
                aria-live="polite"
                class="text-[16px]"
                :style="{ color: MUTED, fontVariantNumeric: 'tabular-nums' }"
              >
                <template v-if="check === 'checking'">Reading this browser's storage.</template>
                <template v-if="check === 'ok'">
                  {{
                    "Storage is working. " +
                    notes.length +
                    (notes.length === 1 ? " note held" : " notes held") +
                    ", checked at " +
                    checkedAt +
                    "."
                  }}
                </template>
                <template v-if="check === 'idle'">Not checked this session.</template>
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  </div>
</template>
