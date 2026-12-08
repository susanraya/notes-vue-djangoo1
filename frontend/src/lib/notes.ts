/**
 * Plain-text note storage shared by the Notes list and the Note screen (US-001).
 *
 * There is no notes endpoint for this story, so a note lives in this browser's own
 * `localStorage`: creating, editing and deleting all go through the helpers here so both
 * screens agree on the shape of a note, on when its timestamps change, and on what
 * "plain text" means when something is pasted into it.
 */

export interface Note {
  id: string;
  text: string;
  created_at: string;
  modified_at: string;
}

const STORAGE_KEY = "notes-app:notes";

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    // Some browsers throw merely reading `localStorage` in a locked-down context.
    return null;
  }
}

/** ISO timestamp for "now" -- used for both `created_at` and `modified_at` (AC-003). */
export function nowIso(): string {
  return new Date().toISOString();
}

export function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/** Every note this browser knows about, newest first is left to the caller. */
export function loadNotes(): Note[] {
  const store = storage();
  if (!store) return [];
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Note[]) : [];
  } catch {
    return [];
  }
}

export function persistNotes(notes: Note[]): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Storage can be blocked (private browsing, a full disk); the in-memory copy still
    // renders, it simply will not survive a reload.
  }
}

/**
 * A new note created from typed plain text: AC-001 says it is created containing exactly
 * the text typed, AC-003 says its created and last-modified timestamps are set without
 * any input from the user.
 */
export function createNote(text: string): Note {
  const timestamp = nowIso();
  return { id: makeId(), text, created_at: timestamp, modified_at: timestamp };
}

/** The same note with new text and a refreshed last-modified timestamp (AC-003). */
export function withUpdatedText(note: Note, text: string): Note {
  return { ...note, text, modified_at: nowIso() };
}

/**
 * Reads only the plain text of a paste (AC-002). A pasted image or file attachment has
 * no `text/plain` entry on the clipboard, so reading only that MIME type already drops
 * it; reading only that MIME type (rather than `text/html`) also drops any markup or
 * formatting a rich source put on the clipboard alongside its plain text, so a note never
 * stores anything but the literal characters that were typed or pasted.
 */
export function plainTextFromClipboard(event: ClipboardEvent): string {
  const data = event.clipboardData;
  if (!data) return "";
  return data.getData("text/plain") ?? "";
}

/**
 * The first line of a note's text, shown as its title in the flat list (AC-010). An
 * empty or whitespace-only note has no title of its own; the caller decides what to
 * show in that case.
 */
export function titleOf(text: string): string {
  return (text || "").split("\n")[0].trim();
}

/**
 * A short snippet of the text that follows a note's first line (AC-010), collapsed to
 * one line of whitespace and capped so the flat list stays scannable at a glance even
 * for a note with many lines.
 */
export function snippetOf(text: string): string {
  const rest = (text || "").split("\n").slice(1).join(" ").replace(/\s+/g, " ").trim();
  return rest.length > 110 ? rest.slice(0, 110) + "..." : rest;
}

/**
 * Every note newest first (AC-009), ranked by when it was last touched: a freshly
 * created note's `modified_at` equals its `created_at`, so a new note already sorts to
 * the top, and editing an older note brings it back to the top too. Storage itself
 * keeps no order, so every reader of a stored list sorts through this one function
 * rather than each inventing its own comparison.
 */
export function sortNewestFirst(notes: Note[]): Note[] {
  return [...notes].sort(
    (a, b) => new Date(b.modified_at).getTime() - new Date(a.modified_at).getTime(),
  );
}

/**
 * Applies a paste of plain text at the current cursor position of a text input, in place
 * of whatever the browser would otherwise have inserted. Returns the new value and the
 * cursor position after the inserted text, so the caller can restore the caret.
 */
export function insertPlainText(
  current: string,
  selectionStart: number,
  selectionEnd: number,
  inserted: string,
): { value: string; cursor: number } {
  const start = Math.max(0, Math.min(selectionStart, current.length));
  const end = Math.max(start, Math.min(selectionEnd, current.length));
  const value = current.slice(0, start) + inserted + current.slice(end);
  return { value, cursor: start + inserted.length };
}
