// F-018 T018 (TS-42): reads the capture parts of the generated seeds, the capture plan and the capture answer key for
// the pack tests. Test-only: nothing here is loaded by the hub or a mock.
import { readFileSync } from "node:fs";
import { expect } from "vitest";
import { hubUsers, readJsonIfThere, rowsOf, type Row } from "./register-pack";

export const KEY_PATH = "data/synthetic/answer-key/capture-answer-key.json";
export const PLAN_PATH = "data/synthetic/config/capture-plan.json";
export const DAY = 24 * 60 * 60 * 1000;
/** The pack's anchor day, T. */
export const T = Date.UTC(2026, 11, 1);

export interface UserExpectation {
  userId: string;
  itemExpected: boolean;
  saveOutcome?: string;
  itemScope?: string;
  matchedPeople?: Array<{ personId: string; organisationId: string }>;
}
export interface KeyCase { caseId: string; sourceRefs?: string[]; users: UserExpectation[] }
export interface Rate { userId: string; from: string; to: string; matched: number; confirmed: number; rate: number | null }
export interface Key { packVersion: string; cases: KeyCase[]; inboxAtT: { userId: string }; captureRates: Rate[] }
export interface Note { noteId: string; quality: string; text: string }

export interface OutlookRecord {
  itemId: string;
  ownerUserId: string;
  sensitivity: string;
  dataClass: string;
  simulatedMarking: boolean;
  mockSeedForm: Row;
  realInterfaceForm: Row;
}
export interface Address { emailAddress: { name: string; address: string } }
export interface Message {
  id: string;
  internetMessageId: string;
  subject: string;
  from: Address;
  toRecipients: Address[];
  ccRecipients: Address[];
  body: { content: string };
  attachments: Array<{ "@odata.type": string; name: string; size: number; isInline: boolean; contentBytes?: string }>;
}
export interface CalendarEvent {
  id: string;
  iCalUId?: string;
  subject: string;
  end: { dateTime: string };
  organizer: Address;
  attendees: Array<Address & { status: { response: string } }>;
  body: { content: string };
  sensitivity: string;
  isCancelled: boolean;
  seriesMasterId: string | null;
}

export const key = (): Key => readJsonIfThere<Key>(KEY_PATH) ?? { packVersion: "", cases: [], inboxAtT: { userId: "" }, captureRates: [] };
export const notes = (): Note[] => readJsonIfThere<{ notes: Note[] }>(PLAN_PATH)?.notes ?? [];
export const seedFile = (name: string) => JSON.parse(readFileSync(`data/synthetic/seeds/${name}`, "utf8")) as { packVersion: string; records: OutlookRecord[] };
export const outlookRecords = (name: "sys-002.json" | "sys-021.json") => seedFile(name).records.filter((record) => !record.itemId.startsWith("FAULT-"));
export const packFile = () => JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as {
  syntheticPersons: Array<{ inventedName: string }>;
  items: Array<{ itemId: string; mockSeedForm: { contentType?: number; subject?: string } }>;
};

/** The key's entry for a case, named by its short id (`CAP-C01`). */
export function caseOf(caseId: string): KeyCase {
  const found = key().cases.find((entry) => entry.caseId.startsWith(`${caseId}-`));
  expect(found, `${caseId} is in the answer key`).toBeDefined();
  return found!;
}

/** The records of one Outlook seed that the case names, in the key's order. */
function namedBy(caseId: string, name: "sys-002.json" | "sys-021.json"): OutlookRecord[] {
  const records = outlookRecords(name);
  return (caseOf(caseId).sourceRefs ?? []).flatMap((reference) => records.filter((record) => record.realInterfaceForm.id === reference));
}
export const messagesOf = (caseId: string) => namedBy(caseId, "sys-002.json")
  .map((record) => ({ owner: record.ownerUserId, message: record.realInterfaceForm as unknown as Message, record }));
export const eventsOf = (caseId: string) => namedBy(caseId, "sys-021.json")
  .map((record) => ({ owner: record.ownerUserId, event: record.realInterfaceForm as unknown as CalendarEvent, record }));

export const captureItems = () => rowsOf("srih_captureitems");
export const itemsOfUser = (userId: string) => captureItems().filter((row) => row._srih_user_value === userId);
/** The seeded capture items a case names, by item id or by source reference. */
export function itemsNamed(caseId: string): Row[] {
  const references = new Set(caseOf(caseId).sourceRefs ?? []);
  return captureItems().filter((row) => references.has(String(row.srih_captureitemid)) || references.has(String(row.srih_sourcereference)));
}
export const fieldsOf = (row: Row) => JSON.parse(String(row.srih_proposedsummaryandfields ?? "null")) as { origin: string; title: string } | null;

export function userOf(userId: string) {
  const found = hubUsers().find((user) => user.hubUserId === userId);
  expect(found, userId).toBeDefined();
  return found!;
}
export const optedIn = (userId: string) => (userOf(userId) as { calendarOptIn?: boolean }).calendarOptIn === true;
