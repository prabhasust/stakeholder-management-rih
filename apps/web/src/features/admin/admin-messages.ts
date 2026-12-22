// The words of the admin area (F-034 FR-018, FR-030; contracts/admin-area-ui.md). A refusal is told apart by its problem type and
// the field it names, never by the problem's title. Anything this file has no words of its own for gets F-013's save message
// (problem-messages.ts), so the hub speaks alike everywhere. Plain English at about a Year 8 reading level (Proposal wording).
import { problemMessage, type ProblemKind } from "../../shared/records/problem-messages";
import type { AdminReferenceList } from "./api/admin-client";

/** The name of each list on the picker. The status rating is the "Status scale" in the admin's words. */
export const REFERENCE_LIST_LABELS: Record<AdminReferenceList, string> = {
  role: "Role",
  "stakeholder-group": "Stakeholder group",
  topic: "Topic",
  category: "Category",
  "organisation-type": "Organisation type",
  "organisation-status": "Organisation status",
  "interaction-type": "Interaction type",
  "status-rating": "Status scale",
  sentiment: "Sentiment",
};

export const REFERENCE_WORDS = {
  nameLength: "Enter a name of 1 to 200 characters.",
  nameTaken: "Another value in this list already has this name.",
  nameTakenRetired: "A retired value has this name. Reinstate it instead.",
  nameReserved: "This name is reserved.",
  descriptionLength: "Enter a description of at most 1,500 characters.",
  parent: "Choose a parent from this list that is not this value or one of the values under it.",
  lastActiveValue: "This is the last active value in this list.",
  scaleFixed: "This scale has exactly four values.",
  listChanged: "The list changed while you were ordering it. Reload and try again.",
  orderTooLong: "This list has more than 200 values, so its order cannot be changed here.",
  saved: "Saved. Users see the change on their next pick list.",
  notSaved: "Your change was not saved.",
} as const;

/** What the screen knows about the value it changed, which the refusal alone does not say. */
export interface ReferenceSaveSituation {
  /** The role being retired: the refusal for "the last active role" names its side. */
  side?: "stakeholder" | "client";
}

export interface ReferenceSaveMessage {
  lines: string[];
  /** Offer **Reload**: the screen's copy of the list is out of date. */
  reload: boolean;
  /** The field the words belong beside, for a form to show them there. */
  field?: "name" | "parent";
}

const lastActiveRoleOnSide = (side: string) => `This is the last active role on the ${side} side. Every link needs one.`;

/** The words for a refused reference-list change, by problem kind and, for a 400, the field it names. */
export function referenceSaveMessage(problem: { kind: ProblemKind; field?: string }, situation: ReferenceSaveSituation = {}): ReferenceSaveMessage {
  const { kind, field } = problem;
  if (kind === "bad_request") {
    if (field === "name") return { lines: [REFERENCE_WORDS.nameTaken], reload: false, field: "name" };
    if (field === "parent" || field === "parentGroup") return { lines: [REFERENCE_WORDS.parent], reload: false, field: "parent" };
    if (field === "active") return { lines: [situation.side === undefined ? REFERENCE_WORDS.lastActiveValue : lastActiveRoleOnSide(situation.side)], reload: false };
    if (field === "list") return { lines: [REFERENCE_WORDS.scaleFixed], reload: false };
    if (field === "values") return { lines: [REFERENCE_WORDS.listChanged], reload: true };
  }
  const message = problemMessage(kind, "save");
  // A change the hub could not log is told as not saved, in words: nothing was changed (T-ALOG-02).
  const lines = kind === "log_unavailable" ? [REFERENCE_WORDS.notSaved, ...message.lines] : message.lines;
  return { lines, reload: message.action === "reload" };
}

/** The words of the Usage section (admin-area-ui.md section 4). */
export const USAGE_WORDS = {
  loading: "Loading the usage figures",
  noActivity: "No activity recorded for this week.",
} as const;

/** The words of the Settings section (admin-area-ui.md section 3). */
export const SETTING_WORDS = {
  cannotBeRead: "This setting cannot be read. It has been reported for support.",
  useTarget: "The target stays at 100% unless the product owner decides otherwise.",
  noAiScreen: "There is no screen for it yet.",
  saved: "Saved. The new value is used from the next time it is read.",
  notSaved: "Your change was not saved.",
  /** F-045 UI-F045-09: a source other than the two simulated ones was put in the watch's list of approved sources. */
  sourceNotApproved: "Only the two simulated public sources can be listed until a real source has a recorded approval. Ask the product owner to record the approval first.",
} as const;

export interface SettingSaveMessage {
  lines: string[];
  /** Offer **Reload**: the screen's copy of the settings is out of date. */
  reload: boolean;
}

/** The words for a refused settings change. A 400 on `value` is told with the definition's own words, which the caller gives. */
export function settingSaveMessage(problem: { kind: ProblemKind; field?: string }, limitWords: string): SettingSaveMessage {
  if (problem.kind === "bad_request" && problem.field === "value") return { lines: [limitWords], reload: false };
  const message = problemMessage(problem.kind, "save");
  // A change the hub could not log is told as not saved, in words: nothing was changed (T-ALOG-02).
  const lines = problem.kind === "log_unavailable" ? [SETTING_WORDS.notSaved, ...message.lines] : message.lines;
  return { lines, reload: message.action === "reload" };
}

/** The words of the Success measures section (admin-area-ui.md section 5). */
export const MEASURE_WORDS = {
  loading: "Loading the success measures",
  noData: "No data for this period",
  noResult: "No result entered yet",
  enterWho: "Enter who checked.",
  enterDate: "Enter the date of the check.",
  dateAfterToday: "The date of the check cannot be after today.",
  noteLength: "Enter a note of at most 1,000 characters.",
} as const;

/** "Not measured yet. Measured by F-018 when it is built." (two features: "F-028 or F-030"). */
export const notMergedWords = (measuredBy: readonly string[]): string => `Not measured yet. Measured by ${measuredBy.join(" or ")} when it is built.`;
