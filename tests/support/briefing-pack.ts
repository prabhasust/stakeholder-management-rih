// F-030 T009 (FR-030, SYN-CHK-19): what the pack tests read of the briefing plan, the records seed and the answer key.
// The facts are worked out here from the plan file and the seed's rows, never from the generator's layout, so a defect in
// the generator cannot hide itself. Test-only: nothing here is loaded by the hub or a mock.
import { readFileSync } from "node:fs";
import { recordsSeed, type Row, type SeedRecord } from "./register-pack";

export const BRIEFING_PLAN_PATH = "data/synthetic/config/briefing-plan.json";
export const BRIEFING_KEY_PATH = "data/synthetic/answer-key/briefing-answer-key.json";
export const BRIEFING_LOG_PATH = "data/synthetic/generated/briefing-generation-log.json";
export const SEEDS_FOLDER = "data/synthetic/seeds";

/** The day the pack is anchored to (T) as a whole-day number, so a day offset can be turned into a date. */
export const T_MS = Date.UTC(2026, 11, 1);
export const DAY_MS = 24 * 60 * 60 * 1000;
export const TODAY = "2026-12-01";

export interface PlanLink { person: string; role: string }
export interface PlanSubject { subjectKey: string; kind: "person" | "organisation" | "issue"; record: string; nonDefault: { timeFrame: string; roles: string[] } }
export interface PlanMeeting {
  subjectKey: string; itemId: string; case: string; owner: "opted-in" | "not-opted-in"; subject: string; daysBeforeT: number;
  attendees: Array<{ cast: string; person?: string; address?: string }>; nonDefault: { timeFrame: string; roles: string[] };
}
export interface BriefingPlan {
  plants: { canary: string; opinionMarker: string; hiddenValue: string; injectionTrap: string };
  users: Record<string, string>;
  calendarUsers: Record<string, { castPerson: string; userKey: string; hubUserId: string }>;
  roles: Record<string, number>;
  organisations: Array<{ key: string; name: string; parent?: string; scope: string; sensitivity: string }>;
  persons: Array<{ key: string; given: string; family: string; title: string; org?: string; scope: string; sensitivity: string; verified: boolean; email?: string; owner?: string }>;
  issues: Array<{ key: string; title: string; status: string; links: PlanLink[] }>;
  positions: Array<{ key: string; title: string; issue?: string; nextReviewDate: string; current?: string; versions: Array<{ key: string; number: number; status: string; body: string }> }>;
  commitments: Array<{ key: string; title: string; status: string; dueDaysBeforeT: number }>;
  risks: Array<{ key: string; title: string; status: string; escalatedTo?: string }>;
  assessments: Array<{ key: string; stakeholder: string; status: string; daysBeforeT: number }>;
  interactions: Array<{ key: string; subject: string; type: string; daysBeforeT: number; status: string; scope: string; sensitivity: string; links: PlanLink[] }>;
  volume: { person: string; interactions: number; commitments: number; risks: number };
  subjects: PlanSubject[];
  meetings: PlanMeeting[];
}

export const briefingPlan = (): BriefingPlan => JSON.parse(readFileSync(BRIEFING_PLAN_PATH, "utf8")) as BriefingPlan;

/** The subject keys FR-030 and tasks T010 name: the seven record subjects and the four meetings. */
export const SUBJECT_KEYS = [
  "BRF-PERSON-01", "BRF-ORG-01", "BRF-ISSUE-01", "BRF-GENERAL-01", "BRF-ALLFAIL-01", "BRF-EXPORT-OWN-01", "BRF-LONG-01",
  "BRF-MEETING-01", "BRF-MEETING-02", "BRF-MEETING-03", "BRF-MEETING-04",
] as const;

/** Every briefing row has a row number from 30001 up (no earlier feature goes past 20015): `PACK-PER-30001`. */
export const isBriefingItem = (itemId: string): boolean => /^PACK-[A-Z]+-3\d{4}$/.test(itemId) || /^BRF-CAL-\d{2}(-U\d{3})?$/.test(itemId);

export interface BriefingSeed { briefing: SeedRecord[]; all: SeedRecord[] }

/** The records seed split into the briefing rows and every row, fault fixtures left out. */
export function briefingSeed(): BriefingSeed {
  const all = recordsSeed().records.filter((record) => !record.itemId.startsWith("FAULT-"));
  return { all, briefing: all.filter((record) => isBriefingItem(record.itemId)) };
}

export const entitySetOf = (row: Row): string => String(row["@srih.entitySet"] ?? "");
export const rowsIn = (records: readonly SeedRecord[], entitySet: string): Row[] => records.filter((record) => entitySetOf(record.mockSeedForm) === entitySet).map((record) => record.mockSeedForm);
export const recordsIn = (records: readonly SeedRecord[], entitySet: string): SeedRecord[] => records.filter((record) => entitySetOf(record.mockSeedForm) === entitySet);
export const daysBeforeT = (iso: unknown): number => Math.round((T_MS - Date.parse(String(iso))) / DAY_MS);

/** A count that has to be above zero: a check that counted nothing fails (SYN-CHK-19). */
export function counted(label: string, count: number): number {
  if (!(count > 0)) throw new Error(`briefing-pack-counted-nothing: ${label}`);
  return count;
}

// The answer key's shape, as far as the pack tests read it.
export interface KeyLine { templateId: string; kind: "from-records"; sourceIds: string[]; marker?: "unverified"; pointKind?: string }
export interface KeySection { id: string; noneRecorded: boolean; notShown: number; lines: KeyLine[] }
export interface HistoryReading { applies: boolean; first: { id: string; date: string; type: string } | null; latest: { id: string; date: string; type: string } | null; countsByType: Record<string, number>; sourceIds: string[] }
export interface KeyEntry {
  subjectKey: string; subjectKind: string; subjectId: string; userKey: string; hubUserId: string; filterCase: "default" | "non-default"; timeFrame: string; roleIds: string[];
  access: "ok" | "forbidden" | "not_found" | "not-opted-in" | "no-match"; backend: string;
  sections: KeySection[]; aiOffered: boolean;
  relationshipHistory: { source: "ai" | "from-records"; fromRecordsByCause: Record<string, HistoryReading> };
  notices: string[]; interimNotices: string[]; export: "allowed" | "refused"; aiLogIdsAbsent: string[]; accessLogIds: string[];
  assistantLines: Array<{ lineType: string; text: string; citations: string[] }>;
}
export interface BriefingAnswerKey { packVersion: string; calendarAnchorT: string; counts: Record<string, number>; entries: KeyEntry[] }

// Read once: a test may keep an entry as a map key and find it again through another call.
let loadedKey: BriefingAnswerKey | undefined;
export const briefingKey = (): BriefingAnswerKey => (loadedKey ??= JSON.parse(readFileSync(BRIEFING_KEY_PATH, "utf8")) as BriefingAnswerKey);

/** The assistant seed's briefing lines block (sys-009). */
export interface BriefingSeedEntry { subjectKey: string; subjectKind: string; subjectId: string; userAlias: string; timeFrame: string; roleIds: string[]; lines: Array<{ lineType: string; text: string; citations: string[] }> }
export const assistantSeed = () => JSON.parse(readFileSync(`${SEEDS_FOLDER}/sys-009.json`, "utf8")) as { packVersion: string; briefingLines?: BriefingSeedEntry[] };
