// F-021 T055 (FR-012, FR-030, NFR-UX-04; contracts/commitment-screens-ui.md "Shared rules"): how a commitment's status, due
// mark, removal, sensitivity, due date and team are shown. Each is an icon and a word together, never colour alone. The
// words and tones come from F-050's parts (`StatusPill` tones, `OVERDUE_WORD`, `DUE_SOON_WORD`); this file holds no colour,
// size or spacing, so the token lint has nothing to find.
import type { IconName } from "../../shared/components/icon-name";
import { workStatusTone, type StatusTone } from "../../shared/components/status-tones";
import { DUE_SOON_WORD, OVERDUE_WORD } from "../../shared/design-messages";
import { formatDate } from "../../shared/format/date-time";
import type { components } from "./commitment-types";

type Schemas = components["schemas"];
export type CommitmentStatus = "open" | "in-progress" | "done" | "cancelled";
export type DueState = "overdue" | "due-soon" | "none";

/** An icon and a word that go together, and the tone that colours them when there is one. */
export interface Shown { icon: IconName; word: string }
export interface ToneShown extends Shown { tone: StatusTone }

const STATUS_WORDS: Record<CommitmentStatus, string> = { open: "Open", "in-progress": "In progress", done: "Done", cancelled: "Cancelled" };

/** The status pill's tone, icon (the tone's own) and word. A status the table does not know is shown as itself, steady. */
export function statusShown(status: CommitmentStatus): ToneShown {
  const tone = workStatusTone(status);
  return { tone, icon: tone, word: STATUS_WORDS[status] ?? String(status) };
}

/**
 * The mark beside a due date: "Overdue" in the overdue tone, "Due soon" otherwise, nothing for the rest (FR-012). A commitment
 * due today is due soon, never overdue. The state comes from the backend (`dueState`), which works it out once for every view.
 */
export function dueMarkOf(state: DueState): ToneShown | null {
  if (state === "overdue") return { tone: "overdue", icon: "overdue", word: OVERDUE_WORD };
  if (state === "due-soon") return { tone: "cooling", icon: "cooling", word: DUE_SOON_WORD };
  return null;
}

const REMOVAL: Record<Schemas["Removal"], Shown> = {
  "soft-deleted": { icon: "close", word: "Soft deleted" },
  archived: { icon: "inbox", word: "Archived" },
};

/** The word and icon of a removed commitment. */
export function removalShown(removal: keyof typeof REMOVAL): Shown {
  return REMOVAL[removal] ?? { icon: "close", word: "Removed" };
}

const SENSITIVITY: Record<"general" | "sensitive" | "restricted", Shown> = {
  general: { icon: "steady", word: "General" },
  sensitive: { icon: "lock", word: "Sensitive" },
  restricted: { icon: "lock", word: "Ministerial – restricted" },
};

/** The word and icon of a sensitivity level. A level that is not one of the three is treated as restricted (fail closed). */
export function sensitivityShown(level: keyof typeof SENSITIVITY): Shown {
  return SENSITIVITY[level] ?? SENSITIVITY.restricted;
}

/** A due date ("2026-11-27") as "27 Nov 2026". Taken at midday UTC so the Canberra date is the same date on every clock. */
export function dueDateWords(date: string): string {
  return formatDate(`${date}T12:00:00Z`);
}

const TEAM_WORDS: Record<string, string> = { network: "Network", "retail-facing": "Retail-facing" };

/** The team a commitment belongs to, in words. The hub's word for the ring-fence is never shown (FR-030). */
export function teamWord(team: string): string {
  return TEAM_WORDS[team] ?? "Other team";
}
