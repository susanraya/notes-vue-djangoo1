<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import { Button, Textarea, Label } from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { insertPlainText, plainTextFromClipboard, withUpdatedText } from "@/lib/notes";
import { loadNotes, saveNotes } from "@/lib/storage";

const { IconCheck, IconClock, IconTrash, IconEdit, IconArrowLeft, IconAlertCircle } = Icons;
const navigate = useNavigate();

const PRODUCT = "notes vue django";

/* --- colour roles, all derived from the brand --- */
function rgba(hex, a) {
  const h = hex.replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
const ink = brand.primaryColor;
const accent = brand.accentColor;
const muted = brand.neutralColor;
const paper = brand.backgroundColor;
const line = rgba(brand.neutralColor, 0.3);
const rule = rgba(brand.neutralColor, 0.45);
const surface = rgba(brand.neutralColor, 0.07);
const ease = "cubic-bezier(0.4, 0, 0.2, 1)";

const pageStyle = {
  backgroundColor: paper,
  color: ink,
  fontFamily: brand.fontBody,
};

/* --- the note --- */
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SEED = `Standing desk return
Call Jens at Kontorstol about the return window before Friday. Invoice 88-41320, the frame shipped from Malmö on 2 December.
Measure the alcove again: 142 cm wide, 71 cm deep.
If the window has closed, ask what the floor model costs.`;

const NOTE_ID = "n-0481";
const DEFAULT_NOTE = {
  id: NOTE_ID,
  text: SEED,
  created_at: "2026-12-03T09:14",
  modified_at: "2026-12-08T10:42",
};

const note = ref({ ...DEFAULT_NOTE });
const draft = ref(note.value.text);
const view = ref("loading"); // ready | loading | error | deleted
const saveState = ref("idle"); // idle | saving | saved | error
const storageBlocked = ref(false);
const confirming = ref(false);
const removed = ref(null);
const cancelRef = ref(null);

/**
 * This screen opens the same note every time it is mounted (there is no note-detail
 * route param), so "the next time I view it" (AC-004) is modelled by reading the note
 * back from this browser's own IndexedDB (AC-018): if a save already wrote it there,
 * that saved text and timestamps are what reopening the screen shows (AC-017), not the
 * seed copy -- and the read is asynchronous, so the screen shows its loading state
 * until it resolves.
 */
onMounted(async () => {
  const stored = await loadNotes();
  const found = stored.find((n) => n.id === NOTE_ID) || null;
  note.value = found || { ...DEFAULT_NOTE };
  draft.value = note.value.text;
  view.value = "ready";
});

function stamp(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const p = (v) => String(v).padStart(2, "0");
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`;
}

const title = computed(() => {
  const first = draft.value
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.length);
  return first ? first.slice(0, 80) : "";
});
const dirty = computed(() => draft.value !== note.value.text);
const words = computed(() => (draft.value.trim() ? draft.value.trim().split(/\s+/).length : 0));
const chars = computed(() => draft.value.length);

const status = computed(() => {
  if (saveState.value === "saving") return { key: "saving", text: "Saving to this browser" };
  if (saveState.value === "error") return { key: "error", text: "Not saved" };
  if (dirty.value) return { key: "dirty", text: "Unsaved changes" };
  return { key: "saved", text: "Saved on this device" };
});

watch(draft, () => {
  if (saveState.value === "saved") saveState.value = "idle";
});

let timer = null;
/**
 * Saving writes the edited text alongside the rest of this browser's notes (AC-004),
 * refreshing only `modified_at` while `created_at` stays put (AC-005). `withUpdatedText`
 * is the same helper the Notes list uses, so an emptied draft (AC-006) is stored as a
 * note with empty text -- not removed -- and the stored list stays a well-formed array.
 */
function saveNote() {
  if (!dirty.value || saveState.value === "saving") return;
  saveState.value = "saving";
  clearTimeout(timer);
  timer = setTimeout(async () => {
    if (storageBlocked.value) {
      saveState.value = "error";
      return;
    }
    const updated = withUpdatedText(note.value, draft.value);
    const rest = (await loadNotes()).filter((n) => n.id !== updated.id);
    await saveNotes([updated, ...rest]);
    note.value = updated;
    saveState.value = "saved";
  }, 420);
}
onUnmounted(() => clearTimeout(timer));

function askDelete() {
  confirming.value = true;
  nextTick(() => {
    const el = cancelRef.value && (cancelRef.value.$el || cancelRef.value);
    if (el && el.focus) el.focus();
  });
}
/**
 * Deleting removes the note from this browser's shared storage (AC-007), not only from
 * the screen, so a reload of the app -- which reads straight from that storage -- never
 * shows it again (AC-008).
 */
async function reallyDelete() {
  removed.value = { ...note.value, text: draft.value };
  const rest = (await loadNotes()).filter((n) => n.id !== note.value.id);
  await saveNotes(rest);
  confirming.value = false;
  view.value = "deleted";
}
/**
 * Plain text only (AC-002): reads just the `text/plain` clipboard entry, so a pasted
 * image or file attachment -- which carries none -- inserts nothing, and any formatting
 * a rich source put alongside its text never reaches the note.
 */
function handlePaste(event) {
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

async function undoDelete() {
  note.value = { ...removed.value };
  draft.value = removed.value.text;
  const rest = (await loadNotes()).filter((n) => n.id !== note.value.id);
  await saveNotes([note.value, ...rest]);
  removed.value = null;
  view.value = "ready";
  saveState.value = "saved";
}

const PREVIEWS = [
  { key: "ready", label: "Writing" },
  { key: "loading", label: "Opening" },
  { key: "blocked", label: "Storage blocked" },
  { key: "error", label: "Will not open" },
  { key: "deleted", label: "Deleted" },
];
function preview(key) {
  confirming.value = false;
  storageBlocked.value = key === "blocked";
  if (key === "blocked") {
    draft.value = note.value.text + "\nAsk what the floor model costs with the cable tray.";
    saveState.value = "error";
    view.value = "ready";
    return;
  }
  draft.value = note.value.text;
  saveState.value = "idle";
  view.value = key;
}
</script>

<template>
  <div class="min-h-screen w-full" :style="pageStyle">
    <div class="mx-auto w-full max-w-[1280px] px-[20px] py-[32px] sm:px-[32px]">
      <div class="mx-auto w-full max-w-[720px]">
        <!-- top bar -->
        <div class="flex flex-wrap items-center justify-between gap-[16px]">
          <Button
            class="inline-flex min-h-[44px] items-center gap-[12px] rounded-full border bg-transparent px-[20px] text-[16px] font-medium transition-colors duration-200 motion-reduce:transition-none"
            :style="{
              borderColor: line,
              color: ink,
              outlineColor: ink,
              transitionTimingFunction: ease,
            }"
            @click="navigate('notes')"
          >
            <IconArrowLeft class="h-4 w-4" aria-hidden="true" />
            All notes
          </Button>

          <p
            v-if="view === 'ready'"
            role="status"
            aria-live="polite"
            class="inline-flex items-center gap-[12px] text-[16px]"
            :style="{ color: status.key === 'saved' ? muted : ink }"
          >
            <IconCheck v-if="status.key === 'saved'" class="h-4 w-4" aria-hidden="true" />
            <IconClock
              v-else-if="status.key === 'saving'"
              class="h-4 w-4 animate-pulse motion-reduce:animate-none"
              aria-hidden="true"
            />
            <IconAlertCircle
              v-else-if="status.key === 'error'"
              class="h-4 w-4"
              aria-hidden="true"
            />
            <IconEdit v-else class="h-4 w-4" aria-hidden="true" />
            {{ status.text }}
          </p>
        </div>

        <!-- READY -->
        <article v-if="view === 'ready'" class="mt-[32px]">
          <h1
            class="text-[30px] font-bold leading-[1.1] tracking-tight sm:text-[40px]"
            :style="{ fontFamily: brand.fontHeading, color: title ? ink : muted }"
          >
            {{ title || "Untitled note" }}
          </h1>

          <dl class="mt-[20px] flex flex-wrap gap-x-[32px] gap-y-[12px] text-[16px]">
            <div class="flex gap-[12px]">
              <dt :style="{ color: muted }">Started</dt>
              <dd style="font-variant-numeric: tabular-nums">{{ stamp(note.created_at) }}</dd>
            </div>
            <div class="flex gap-[12px]">
              <dt :style="{ color: muted }">Last changed</dt>
              <dd style="font-variant-numeric: tabular-nums">{{ stamp(note.modified_at) }}</dd>
            </div>
          </dl>

          <div class="mt-[32px] h-px w-full" :style="{ backgroundColor: line }"></div>

          <!-- save error keeps the text the user typed -->
          <div
            v-if="saveState === 'error'"
            class="mt-[20px] rounded-[20px] border p-[20px]"
            :style="{ borderColor: ink, backgroundColor: surface }"
          >
            <h2
              class="flex items-center gap-[12px] text-[20px] font-semibold"
              :style="{ fontFamily: brand.fontHeading }"
            >
              <IconAlertCircle class="h-5 w-5" aria-hidden="true" />
              This browser refused the save
            </h2>
            <p class="mt-[12px] text-[16px] leading-[1.6]" :style="{ color: muted }">
              Your text is still on screen, nothing was lost. Notes are written to this browser's
              storage, and private browsing or a full disk can block it. Try again, or copy the text
              somewhere safe first.
            </p>
            <Button
              class="mt-[20px] inline-flex min-h-[44px] items-center gap-[12px] rounded-full border bg-transparent px-[20px] text-[16px] font-medium transition-colors duration-200 motion-reduce:transition-none"
              :style="{ borderColor: line, color: ink, outlineColor: ink }"
              @click="
                storageBlocked = false;
                saveState = 'idle';
                saveNote();
              "
            >
              Try saving again
            </Button>
          </div>

          <div class="mt-[20px] flex items-end justify-between gap-[16px]">
            <Label for="note-text" class="text-[16px] font-medium">Note text</Label>
            <p class="text-[16px]" :style="{ color: muted, fontVariantNumeric: 'tabular-nums' }">
              {{ words }} words, {{ chars }} characters
            </p>
          </div>

          <!-- the sheet: a margin rule down the left, the way a manuscript is marked up -->
          <div
            class="mt-[12px] rounded-[24px] border p-[20px] sm:p-[32px]"
            :style="{ borderColor: line, backgroundColor: paper }"
          >
            <div class="border-l pl-[20px] sm:pl-[32px]" :style="{ borderColor: rule }">
              <Textarea
                id="note-text"
                v-model="draft"
                rows="10"
                spellcheck="true"
                placeholder="Start typing. The first line becomes the title."
                class="w-full resize-y border-0 bg-transparent p-0 text-[20px] leading-[1.7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[12px]"
                :style="{ color: ink, outlineColor: ink, minHeight: '240px' }"
                @keydown.ctrl.enter="saveNote"
                @keydown.meta.enter="saveNote"
                @paste="handlePaste"
              />
            </div>
          </div>

          <p class="mt-[12px] text-[16px] leading-[1.6]" :style="{ color: muted }">
            Plain text only. Symbols such as ## or ** stay exactly as you type them, and pasted
            pictures are dropped.
          </p>
          <p
            v-if="!draft.trim()"
            class="mt-[12px] text-[16px] leading-[1.6]"
            :style="{ color: ink }"
          >
            This note is empty. It stays in your list, with its timestamps, until you delete it.
          </p>

          <div class="mt-[32px] flex flex-wrap items-center gap-[16px]">
            <Button
              :disabled="!dirty || saveState === 'saving'"
              class="inline-flex min-h-[44px] items-center gap-[12px] rounded-full px-[32px] text-[18px] font-semibold transition-opacity duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
              :style="{
                backgroundColor: accent,
                color: paper,
                outlineColor: ink,
                transitionTimingFunction: ease,
              }"
              @click="saveNote"
            >
              <IconCheck v-if="saveState !== 'saving'" class="h-4 w-4" aria-hidden="true" />
              <IconClock
                v-else
                class="h-4 w-4 animate-pulse motion-reduce:animate-none"
                aria-hidden="true"
              />
              {{ saveState === "saving" ? "Saving" : "Save note" }}
            </Button>

            <Button
              class="inline-flex min-h-[44px] items-center gap-[12px] rounded-full border bg-transparent px-[20px] text-[16px] font-medium transition-colors duration-200 motion-reduce:transition-none"
              :style="{ borderColor: line, color: ink, outlineColor: ink }"
              @click="askDelete"
            >
              <IconTrash class="h-4 w-4" aria-hidden="true" />
              Delete note
            </Button>

            <p class="text-[16px]" :style="{ color: muted }">Ctrl and Enter saves.</p>
          </div>

          <Transition
            enter-active-class="transition duration-200 motion-reduce:transition-none"
            enter-from-class="opacity-0 -translate-y-1"
            leave-active-class="transition duration-200 motion-reduce:transition-none"
            leave-to-class="opacity-0"
          >
            <div
              v-if="confirming"
              role="group"
              aria-labelledby="confirm-heading"
              class="mt-[20px] rounded-[24px] border p-[20px] sm:p-[32px]"
              :style="{
                borderColor: ink,
                backgroundColor: surface,
                transitionTimingFunction: ease,
              }"
              @keydown.esc="confirming = false"
            >
              <h2
                id="confirm-heading"
                class="text-[20px] font-semibold"
                :style="{ fontFamily: brand.fontHeading }"
              >
                Delete this note?
              </h2>
              <p class="mt-[12px] text-[16px] leading-[1.6]" :style="{ color: muted }">
                It leaves your list and is erased from this browser. Nothing is kept anywhere else,
                so this is the last chance to keep it.
              </p>
              <div class="mt-[20px] flex flex-wrap gap-[12px]">
                <Button
                  class="inline-flex min-h-[44px] items-center gap-[12px] rounded-full px-[20px] text-[16px] font-semibold transition-opacity duration-200 hover:opacity-90 motion-reduce:transition-none"
                  :style="{ backgroundColor: accent, color: paper, outlineColor: ink }"
                  @click="reallyDelete"
                >
                  <IconTrash class="h-4 w-4" aria-hidden="true" />
                  Delete note
                </Button>
                <Button
                  ref="cancelRef"
                  class="inline-flex min-h-[44px] items-center rounded-full border bg-transparent px-[20px] text-[16px] font-medium transition-colors duration-200 motion-reduce:transition-none"
                  :style="{ borderColor: line, color: ink, outlineColor: ink }"
                  @click="confirming = false"
                >
                  Keep note
                </Button>
              </div>
            </div>
          </Transition>
        </article>

        <!-- LOADING -->
        <div v-else-if="view === 'loading'" class="mt-[32px]" aria-busy="true">
          <h1
            class="text-[30px] font-bold leading-[1.1] tracking-tight sm:text-[40px]"
            :style="{ fontFamily: brand.fontHeading, color: muted }"
          >
            Opening note
          </h1>
          <div
            class="mt-[20px] h-[16px] w-[280px] animate-pulse rounded-full motion-reduce:animate-none"
            :style="{ backgroundColor: surface }"
          ></div>
          <div
            class="mt-[32px] rounded-[24px] border p-[20px] sm:p-[32px]"
            :style="{ borderColor: line }"
          >
            <div class="border-l pl-[20px] sm:pl-[32px]" :style="{ borderColor: rule }">
              <div
                v-for="(w, i) in ['100%', '92%', '76%', '88%', '54%']"
                :key="i"
                class="mb-[16px] h-[20px] animate-pulse rounded-full motion-reduce:animate-none"
                :style="{ backgroundColor: surface, width: w }"
              ></div>
            </div>
          </div>
        </div>

        <!-- ERROR: the note would not open -->
        <div v-else-if="view === 'error'" class="mt-[32px]">
          <h1
            class="text-[30px] font-bold leading-[1.1] tracking-tight sm:text-[40px]"
            :style="{ fontFamily: brand.fontHeading }"
          >
            This note did not open
          </h1>
          <p class="mt-[20px] max-w-[60ch] text-[18px] leading-[1.6]" :style="{ color: muted }">
            The browser's storage would not hand over note {{ note.id }}. That usually clears on a
            second try. If it keeps failing, the storage for this site may have been reset or
            blocked by the browser.
          </p>
          <div class="mt-[32px] flex flex-wrap gap-[16px]">
            <Button
              class="inline-flex min-h-[44px] items-center gap-[12px] rounded-full px-[32px] text-[18px] font-semibold transition-opacity duration-200 hover:opacity-90 motion-reduce:transition-none"
              :style="{ backgroundColor: accent, color: paper, outlineColor: ink }"
              @click="preview('ready')"
            >
              Try opening it again
            </Button>
            <Button
              class="inline-flex min-h-[44px] items-center rounded-full border bg-transparent px-[20px] text-[16px] font-medium"
              :style="{ borderColor: line, color: ink, outlineColor: ink }"
              @click="navigate('notes')"
            >
              Back to all notes
            </Button>
          </div>
        </div>

        <!-- DELETED -->
        <div v-else class="mt-[32px]">
          <h1
            class="text-[30px] font-bold leading-[1.1] tracking-tight sm:text-[40px]"
            :style="{ fontFamily: brand.fontHeading }"
          >
            Note deleted
          </h1>
          <p class="mt-[20px] max-w-[60ch] text-[18px] leading-[1.6]" :style="{ color: muted }">
            &ldquo;{{ (removed && removed.text.split("\n")[0]) || "Untitled note" }}&rdquo; is gone
            from this browser. You can put it back while you are still on this screen.
          </p>
          <div class="mt-[32px] flex flex-wrap gap-[16px]">
            <Button
              class="inline-flex min-h-[44px] items-center gap-[12px] rounded-full px-[32px] text-[18px] font-semibold transition-opacity duration-200 hover:opacity-90 motion-reduce:transition-none"
              :style="{ backgroundColor: accent, color: paper, outlineColor: ink }"
              @click="undoDelete"
            >
              <IconArrowLeft class="h-4 w-4" aria-hidden="true" />
              Put the note back
            </Button>
            <Button
              class="inline-flex min-h-[44px] items-center rounded-full border bg-transparent px-[20px] text-[16px] font-medium"
              :style="{ borderColor: line, color: ink, outlineColor: ink }"
              @click="navigate('notes')"
            >
              Back to all notes
            </Button>
          </div>
        </div>

        <!-- footer -->
        <footer class="mt-[32px] sm:mt-[112px]">
          <div class="h-px w-full" :style="{ backgroundColor: line }"></div>
          <h2
            class="mt-[32px] text-[20px] font-semibold"
            :style="{ fontFamily: brand.fontHeading }"
          >
            Kept on this device
          </h2>
          <p class="mt-[12px] max-w-[60ch] text-[16px] leading-[1.6]" :style="{ color: muted }">
            {{ PRODUCT }} writes your notes to this browser's own storage, so they are here after a
            reload with their text and timestamps intact. No account, no sync, no copy on a server.
            Clearing this browser's data for the site erases them.
          </p>

          <div class="mt-[32px] flex flex-wrap items-center gap-x-[20px] gap-y-[12px] text-[16px]">
            <span :style="{ color: muted }">Preview a state:</span>
            <Button
              v-for="p in PREVIEWS"
              :key="p.key"
              class="min-h-[44px] rounded-full bg-transparent px-[12px] text-[16px] underline underline-offset-4 transition-opacity duration-200 hover:opacity-70 motion-reduce:transition-none"
              :style="{
                color:
                  view === p.key || (p.key === 'blocked' && storageBlocked && view === 'ready')
                    ? ink
                    : muted,
                outlineColor: ink,
              }"
              @click="preview(p.key)"
            >
              {{ p.label }}
            </Button>
          </div>
        </footer>
      </div>
    </div>
  </div>
</template>
