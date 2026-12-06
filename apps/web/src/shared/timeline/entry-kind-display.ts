// How each kind of timeline entry looks (F-016 contracts/timeline-building-block.md TB-02, FR-003). A feature that adds
// a kind registers how it looks here; a kind with no display uses the generic one, so a new kind is never blank.
// Meaning is never carried by colour alone (NFR-UX-04, FS 9.2): every kind has an icon and a word, and a system entry
// adds the word "System" and its own icon.

export interface EntryKindDisplay {
  /** A small symbol shown beside the type word. It is hidden from screen readers, because the word says the same. */
  icon: string;
  /** The kind in words, used when an entry has no type of its own, for example "Meeting". */
  kindWord?: string;
  /** The word for an overdue entry of this kind; "Overdue" when absent. */
  overdueWord?: string;
  /** How an entry the hub made itself looks. When absent, the generic system symbol is used. */
  systemEntryLook?: { icon: string };
}

/** What the block uses to draw one entry: every part filled in. */
export interface ResolvedEntryKindDisplay {
  icon: string;
  kindWord: string;
  overdueWord: string;
  systemIcon: string;
}

const GENERIC_ICON = "◆";
const GENERIC_SYSTEM_ICON = "⚙";
const DEFAULT_OVERDUE_WORD = "Overdue";

const displaysByKind = new Map<string, EntryKindDisplay>();

/** Sets how a kind looks. Returns the way to take it away again. */
export function registerEntryKindDisplay(kind: string, display: EntryKindDisplay): () => void {
  displaysByKind.set(kind, display);
  return () => {
    // Only this registration is removed, not a later one for the same kind.
    if (displaysByKind.get(kind) === display) displaysByKind.delete(kind);
  };
}

/** "sync-note" as "Sync note", for a kind that gave no word of its own. */
function wordFromKindId(kind: string): string {
  const words = kind.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** How the block draws entries of this kind. */
export function displayOfKind(kind: string): ResolvedEntryKindDisplay {
  const registered = displaysByKind.get(kind);
  return {
    icon: registered?.icon ?? GENERIC_ICON,
    kindWord: registered?.kindWord ?? wordFromKindId(kind),
    overdueWord: registered?.overdueWord ?? DEFAULT_OVERDUE_WORD,
    systemIcon: registered?.systemEntryLook?.icon ?? GENERIC_SYSTEM_ICON,
  };
}
