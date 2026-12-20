// The words of the Migration review screens (F-033 UI-F033; data-model §8, DEC-F033-15). A refusal code the backend sends as
// the `detail` of a 409 becomes the approved words here; a code that is not listed here gets none, so the screen falls back to
// the general words of F-013 and never shows a code.
import { RecordsProblem } from "../../shared/records/records-client";
import type { BatchSource, BatchStatus, MigrationBatch, MigrationRow } from "./migration-client";

/** data-model §8, word for word. */
export const MIGRATION_WORDS = {
  spreadsheet_first: "Load the S&E master spreadsheet for this scope first.",
  exceptions_open: "Act on every exception before you load.",
  batch_closed: "This batch is signed off and can't be changed.",
  ai_unavailable: "Suggestions aren't available right now. You can add records yourself.",
  noBatches: "No imports yet.",
  noExceptions: "No exceptions.",
  hidden: "Hidden",
} as const;

/** The words of the Import from OneNote dialog (UI-05). A page's reference is never shown, only the reason it was left out. */
export const ONENOTE_WORDS = {
  loading: "Loading your notebooks…",
  noNotebooks: "You have no notebooks.",
  notImported: { bad_data: "The page could not be read", too_large: "The page is too large" },
} as const;

type RefusalCode = "spreadsheet_first" | "exceptions_open" | "batch_closed";

export function migrationRefusalWords(code: string | undefined): string | undefined {
  return code !== undefined && code in MIGRATION_WORDS ? MIGRATION_WORDS[code as RefusalCode] : undefined;
}

/** The refusal code of a failed call, when it is one of the three this screen has words for. */
export function refusalCodeOf(error: unknown): RefusalCode | undefined {
  if (!(error instanceof RecordsProblem) || error.kind !== "conflict") return undefined;
  return migrationRefusalWords(error.detail) === undefined ? undefined : (error.detail as RefusalCode);
}

export const SOURCE_WORDS: Record<BatchSource, string> = {
  "aria-extract": "ARIA extract",
  "se-master-spreadsheet": "S&E master spreadsheet",
};

export const STATUS_WORDS: Record<BatchStatus, string> = {
  staged: "Staged", checking: "Checking", checked: "Checked", loading: "Loading", loaded: "Loaded", "signed-off": "Signed off",
};

/** Which colour and icon a status takes; the word always shows with it. */
export const STATUS_TONES: Record<BatchStatus, "steady" | "risk" | "good"> = {
  staged: "steady", checking: "steady", checked: "steady", loading: "steady", loaded: "good", "signed-off": "good",
};

export function countsWords(counts: MigrationBatch["counts"]): string {
  return `Loaded ${counts.loaded}, merged ${counts.merged}, rejected ${counts.rejected}, exceptions ${counts.exceptions}`;
}

/** The failed check of an exception row, in words. */
export function exceptionWords(reason: MigrationRow["exceptionReason"]): string {
  if (reason === "organisation-not-matched") return "The organisation in this row isn't in the hub.";
  if (reason === "duplicate-ambiguous") return "More than one person in the hub could be this person.";
  return "This row needs a decision.";
}

/** "workEmail" as "Work email". */
export function fieldLabel(field: string): string {
  const spaced = field.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
