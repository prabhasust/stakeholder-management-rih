// F-018 T019 and T020 (FR-035 to FR-037): reads the plan of the capture cases (config/capture-plan.json) and works out
// the identifiers both the answer key and the items use, so the two can never name different things. Generator side
// only: nothing here is loaded by the hub or a mock.
import { readFileSync } from "node:fs";
import { hubRowId, type RecordPerson } from "./hub-records";
import { readOutlookConfig } from "./mail-calendar-forms";
import { GRAPH_ID_PREFIX, recordIdOf } from "./outlook-seed-common";
import type { CalendarDetail } from "./calendar-forms";
import type { Sensitivity } from "./types";

export const CAPTURE_PLAN_PATH = "data/synthetic/config/capture-plan.json";
/** The first row number of the capture records, clear of every earlier feature's rows. */
export const CAPTURE_FIRST_NUMBER = 8001;

export interface PlannedTruth {
  topics: string[];
  sentiment: "positive" | "neutral" | "negative";
  decisions: string[];
  commitments: Array<{ text: string; owner: string; dueOffset: string }>;
  issues: string[];
}

export interface PlannedAttachment {
  name: string;
  kind: "file" | "attached_item" | "link";
  mediaType?: string;
  isInline?: boolean;
  content?: string;
  /** The id of the letter document whose text the file carries (content type 7). */
  letter?: string;
  /** A file too large to be read: only its listed size is seeded, no bytes. */
  declaredSizeBytes?: number;
}

export interface PlannedMail {
  id: string;
  day: number;
  minute: number;
  type: 1 | 2 | 22 | 23;
  scope: string;
  from: string;
  to: string[];
  cc?: string[];
  addresses?: Record<string, string>;
  /** The earlier message this one repeats: same Internet message id (an email returned twice). */
  sameMessageAs?: string;
  subject: string;
  body: string;
  attachments?: PlannedAttachment[];
  truth?: PlannedTruth;
}

export interface PlannedMeeting {
  id: string;
  day: number;
  organiser: string;
  attendees: string[];
  scope?: string;
  addresses?: Record<string, string>;
  subject: string;
  body: string;
  detail?: Partial<CalendarDetail>;
  truth?: PlannedTruth;
}

export interface PlannedItem {
  ref: string;
  owner: string;
  status: "new" | "confirmed" | "dismissed";
  origin?: "saved" | "matched";
  /** Exactly one of `mail`, `meeting` and `note` says where the item came from. */
  mail?: string;
  meeting?: string;
  note?: string;
  title?: string;
  day: number;
  interaction?: number;
  /** Whether calendar matching counted it for the capture rate. */
  rate?: boolean;
  /** Only for the item whose owner has since lost this scope; otherwise the owner's own access decides. */
  scope?: "network" | "retail-facing";
}

export interface PlannedExpectation {
  user: string;
  itemExpected: boolean;
  saveOutcome?: string;
  confirmOutcome?: string;
  dismissOutcome?: string;
  alreadyRecorded?: string;
  marks?: string[];
  matched?: string[];
  unmatched?: string[];
  attachments?: Array<{ number: number; expected: string; folder?: string; label?: string }>;
  calendarReadsExpected?: number;
  /** The planned message, meeting or note whose ground truth applies (SYN-KEY-02). */
  truthFrom?: string;
}

export interface PlannedCase {
  caseId: string;
  fr035Item: string;
  seededInto: string[];
  /** `<message or meeting id>@<cast id>`, `item:<ref>` or `note:<note id>`. */
  sources: string[];
  users: PlannedExpectation[];
  connectorTests?: Array<{ connector: string; operation: string; expected: string }>;
}

export interface CapturePlan {
  users: Record<string, string>;
  directoryMail: Record<string, string>;
  peopleWritingFromAnUnknownAddress: string[];
  organisationNumberOfPerson: Record<string, number>;
  distinctSentences: Record<string, string>;
  mail: PlannedMail[];
  meetings: PlannedMeeting[];
  notes: Array<{ noteId: string; quality: string; text: string }>;
  interactions: Array<{ number: number; type: string; responsible: string;meeting: string | null; day: number; external: string; subject: string; summary: string }>;
  items: PlannedItem[];
  optInHistory: { user: string; decisions: Array<{ decision: "on" | "off"; day: number }> };
  inboxAtT: string;
  captureRates: Array<{ user: string; from: string; to: string; matched: number; confirmed: number; rate: number | null }>;
  cases: PlannedCase[];
}

export function loadCapturePlan(): CapturePlan {
  return JSON.parse(readFileSync(CAPTURE_PLAN_PATH, "utf8")) as CapturePlan;
}

/** The seeded hub user a name of the plan stands for: a cast id, or a name listed in `users`. */
export function userIdOf(plan: CapturePlan, name: string): string {
  const listed = plan.users[name] ?? name;
  const userId = listed.startsWith("EVO-") ? readOutlookConfig().castToHubUser[listed] : plan.users[name];
  if (!userId) throw new Error(`pack-check-failed capture-unknown-user ${name}`);
  return userId;
}

/** The cast id of a name of the plan, for a copy in that person's mailbox or calendar. */
function castIdOf(plan: CapturePlan, name: string): string {
  return plan.users[name] ?? name;
}

/** The Graph id of one person's copy of a planned message or meeting. */
export function graphIdOf(plan: CapturePlan, sourceId: string, owner: string): string {
  return `${GRAPH_ID_PREFIX}${recordIdOf(sourceId, castIdOf(plan, owner))}`;
}

export const internetMessageIdOf = (mail: PlannedMail): string =>
  `<${mail.sameMessageAs ?? mail.id}@${mail.from.startsWith("EVO-") ? "evo-sim.example" : "gov-sim.example"}>`;

export function captureItemRowId(plan: CapturePlan, ref: string): string {
  const index = plan.items.findIndex((item) => item.ref === ref);
  if (index < 0) throw new Error(`pack-check-failed capture-unknown-item ${ref}`);
  return hubRowId("capture-item", CAPTURE_FIRST_NUMBER + index);
}

/** The register rows of a government cast person: the person is numbered 3000 plus the cast number. */
export const registerPersonRowId = (personId: string): string => hubRowId("person", 3000 + Number(personId.slice(4)));

export interface CaptureAccess {
  scope: "network" | "retail-facing" | "network-and-retail-facing";
  sensitivity: Sensitivity;
}

const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];

/**
 * The scope and level of a user's capture records (data-model section 8): their one team scope or the combined scope,
 * and the lowest level they are cleared to across those scopes. Written again here as the pack's own reading, so the
 * key does not take its expected values from the code under test.
 */
export function captureAccessFor(userId: string, people: readonly RecordPerson[]): CaptureAccess | undefined {
  const person = people.find((candidate) => candidate.hubUserId === userId);
  if (!person || person.scopes.length === 0) return undefined;
  const held = person.scopes.map((scope) => person.clearance[scope] ?? "general");
  const sensitivity = LEVELS[Math.min(...held.map((level) => LEVELS.indexOf(level)))];
  const scope = person.scopes.length > 1 ? "network-and-retail-facing" : person.scopes[0] as "network" | "retail-facing";
  return { scope, sensitivity };
}
