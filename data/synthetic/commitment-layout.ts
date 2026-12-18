// F-021 T024 (FR-032, FR-036): data/synthetic/config/commitment-plan.json resolved to concrete rows: which seeded user
// owns, is consulted on or is told about each commitment, which ids it has, and what its links and history are. The item
// generator writes these rows to the records seed and the answer key works out its expectations from the same layout, so
// neither reads the other. The 64 cases of FR-032 items 1 to 10a are here; item 12's inputs are played by the key.
// Every value is invented; the same plan and users always give the same layout.
import { readFileSync } from "node:fs";
import { hubDaysBeforeT, hubRowId, packInteractionRowId, recordOwnerFor, type RecordPerson } from "./hub-records";
import { RETIRED_ROLE_ID } from "./register-items";
import { userFitting, type Profile } from "./risk-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem, Sensitivity } from "./types";

export const COMMITMENT_PLAN_PATH = "data/synthetic/config/commitment-plan.json";

export type Status = "open" | "in-progress" | "done" | "cancelled";
export type MadeBy = "client" | "stakeholder";
export type Removal = "soft-deleted" | "archived";
export type SchedulePlan = { offsetsDays: number[]; overdueEveryDays: number | null };

interface PlannedHistory {
  field: "due-date" | "owner" | "status";
  from?: string; to?: string; fromOffset?: number; toOffset?: number;
  by: string; daysBeforeT: number; closureNote?: string;
}
interface PlannedCase {
  caseId: string; frItem: string; title: string; description: string; madeBy: MadeBy; dueOffset: number; status: Status; owner: string;
  scope?: string; sensitivity?: Sensitivity; consulted?: string[]; informed?: string[]; source?: "storyline-c-meeting" | "restricted-interaction";
  closureNote?: string; closedBy?: string; closedDaysBeforeT?: number; removal?: Removal; canary?: boolean; dueSetOnDaysBeforeT?: number;
  links?: Array<{ person: number; role: string }>; history?: PlannedHistory[];
}
export interface CommitmentPlan {
  testUserProfiles: Record<string, Profile>;
  canaryPhrase: string;
  setOnDaysBeforeT: number;
  schedules: { default: SchedulePlan; changed: SchedulePlan; unreadableText: string };
  cases: PlannedCase[];
  paging: { owner: string; firstDueOffset: number; titles: string[] };
  refusalInputs: { longTitleLength: number; notADate: string; offListMadeBy: string; storedOverdueWord: string; unknownHubUserId: string };
}

export const loadCommitmentPlan = (): CommitmentPlan => JSON.parse(readFileSync(COMMITMENT_PLAN_PATH, "utf8")) as CommitmentPlan;

export interface LaidCommitmentLink { id: string; number: number; personId: string; personNumber: number; roleId: string; scope: string; sensitivity: Sensitivity; daysBeforeT: number }
export interface LaidCommitmentHistory {
  id: string; number: number; field: "due-date" | "owner" | "status"; fromValue: string | null; toValue: string | null;
  closureNote: string | null; byId: string; on: string; daysBeforeT: number;
}
export interface LaidCommitment {
  caseId: string; frItem: string; number: number; id: string; title: string; description: string; madeBy: MadeBy;
  dueOffsetDays: number; dueDate: string; dueSetOn: string; dueSetOnDaysBeforeT: number; status: Status; removal: Removal | null;
  closureNote: string | null; closedById: string | null; closedOn: string | null; closedDaysBeforeT: number | null;
  ownerId: string; consultedIds: string[]; informedIds: string[]; scope: string; sensitivity: Sensitivity;
  sourceInteractionId: string | null; sourceScope: string | null; sourceSensitivity: Sensitivity | null;
  links: LaidCommitmentLink[]; history: LaidCommitmentHistory[];
}
export interface LaidInternalPerson { number: number; id: string; hubUserId: string; scope: "network" | "retail-facing" }
/** What the layout reads of a pack interaction: enough to find the storyline C meeting and a restricted one. */
export interface PackInteractionFacts { itemId: string; storyline: string; interactionType: string; scope: string; sensitivity: Sensitivity }
export interface CommitmentLayout {
  plan: CommitmentPlan;
  commitments: LaidCommitment[];
  /** The hub user id of each test user profile of the plan. */
  userIds: Record<string, string>;
  /** The two internal people the records seed already holds (rows 7 and 8, DEC-F014-15). A commitment names only their hub users as consulted or informed (FR-006). */
  internalPeople: LaidInternalPerson[];
  roleIds: Record<string, string>;
}

/** Commitment rows are numbered from 8001, clear of every earlier feature's rows (the pack's own are from 101). */
const FIRST = 8001;
/** Link rows share one table with F-016's (from 7001) and F-023's (from 9001), so these have their own range. */
const FIRST_LINK = 9501;
const SCOPES = ["network", "retail-facing"] as const;
const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const higherOf = (first: Sensitivity, second: Sensitivity) => (LEVELS.indexOf(first) >= LEVELS.indexOf(second) ? first : second);
// The stakeholder roles are rows 1 to 4 of hub-records.ts and the client role is row 5.
const ROLE_NUMBER: Record<string, number> = { Owner: 1, "Policy setter": 2, Regulator: 3, "Customer / developer": 4, Distributor: 5 };

/** The people a link points at are hub-records.ts rows 1 to 8: their scope and level by row number. */
const hubPersonPlacement = (row: number): { scope: string; sensitivity: Sensitivity } => (row >= 7
  ? { scope: SCOPES[row - 7], sensitivity: "general" }
  : { scope: SCOPES[Math.floor((row - 1) / LEVELS.length)], sensitivity: LEVELS[(row - 1) % LEVELS.length] });

const isoDate = (offsetFromT: number) => new Date(Date.UTC(2026, 11, 1 + offsetFromT)).toISOString().slice(0, 10);

/** The pack's interactions, from the generated pack, for a caller (a test) that has not just built them. */
let readFromPack: PackInteractionFacts[] | undefined;
function generatedInteractions(): PackInteractionFacts[] {
  // Read once: the pack file is large and a test asks for the layout many times.
  if (readFromPack === undefined) {
    const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { items: PackItem[] };
    readFromPack = interactionFactsOf(pack.items);
  }
  return readFromPack;
}

export function interactionFactsOf(items: readonly PackItem[]): PackInteractionFacts[] {
  return items.filter((item) => item.kind === "interaction" && item.interaction).map((item) => ({
    itemId: item.itemId, storyline: item.interaction!.storyline, interactionType: item.interaction!.interactionType, scope: item.scope, sensitivity: item.sensitivity,
  }));
}

/** The storyline C meeting beat C6 stands on, and a restricted interaction a general user may not open: the first of each by id. */
function sourcesOf(interactions: readonly PackInteractionFacts[]): Record<"meeting" | "restricted", { id: string; scope: string; sensitivity: Sensitivity }> {
  const sorted = [...interactions].sort((first, second) => first.itemId.localeCompare(second.itemId));
  const meeting = sorted.find((one) => one.storyline === "C" && one.interactionType === "meeting" && one.sensitivity === "general" && one.scope === "network");
  const restricted = sorted.find((one) => one.sensitivity === "restricted" && one.scope === "network");
  if (!meeting || !restricted) throw new Error("commitment-plan-no-source-interaction");
  const asSource = (one: PackInteractionFacts) => ({ id: packInteractionRowId(one.itemId), scope: one.scope, sensitivity: one.sensitivity });
  return { meeting: asSource(meeting), restricted: asSource(restricted) };
}

export function layoutCommitments(
  users: readonly SeededHubUserEntry[], plan: CommitmentPlan = loadCommitmentPlan(), interactions: readonly PackInteractionFacts[] = generatedInteractions(),
): CommitmentLayout {
  const userIds = Object.fromEntries(Object.entries(plan.testUserProfiles).map(([name, profile]) => [name, userFitting(profile, users, name).hubUserId]));
  const sources = sourcesOf(interactions);
  const roleIds: Record<string, string> = { retired: RETIRED_ROLE_ID };
  for (const [name, number] of Object.entries(ROLE_NUMBER)) roleIds[name] = hubRowId("role", number);

  // Paging commitments: open, due from T+9, owned by one seeded user (item 10).
  const paging: PlannedCase[] = plan.paging.titles.map((title, index) => ({
    caseId: `COM-PAGE-${String(index + 1).padStart(2, "0")}`, frItem: "10", title, description: `${title}.`, madeBy: "client",
    dueOffset: plan.paging.firstDueOffset + index, status: "open", owner: plan.paging.owner,
  }));
  const planned = [...plan.cases, ...paging];

  // DEC-F014-15: the generator adds no internal person. The two the seed already holds (rows 7 and 8) belong to the record
  // owner of each scope, and only those two users can be named consulted or informed (ASSUMPTION, see implementation-notes).
  const internalPeople = (["network", "retail-facing"] as const).map((scope, index): LaidInternalPerson => {
    const owner = recordOwnerFor(scope, users as unknown as readonly RecordPerson[]);
    return { number: 7 + index, id: hubRowId("person", 7 + index), hubUserId: owner.hubUserId, scope };
  });
  userIds.internalNetwork = internalPeople[0].hubUserId;
  userIds.internalRetail = internalPeople[1].hubUserId;

  const next = { history: FIRST, link: FIRST_LINK };
  const commitments = planned.map((one, index): LaidCommitment => {
    const number = FIRST + index;
    const id = hubRowId("commitment", number);
    const scope = one.scope ?? "network";
    const sensitivity = one.sensitivity ?? "general";
    const history = (one.history ?? []).map((entry): LaidCommitmentHistory => {
      const value = (word: string | undefined) => (word === undefined ? null : entry.field === "owner" ? userIds[word] : word);
      const fromValue = entry.fromOffset === undefined ? value(entry.from) : isoDate(entry.fromOffset);
      const toValue = entry.toOffset === undefined ? value(entry.to) : isoDate(entry.toOffset);
      const historyNumber = next.history++;
      return {
        id: hubRowId("commitment-history", historyNumber), number: historyNumber, field: entry.field, fromValue, toValue,
        closureNote: entry.closureNote ?? null, byId: userIds[entry.by], on: hubDaysBeforeT(entry.daysBeforeT), daysBeforeT: entry.daysBeforeT,
      };
    });
    const links = (one.links ?? []).map((link): LaidCommitmentLink => {
      const person = hubPersonPlacement(link.person);
      const linkNumber = next.link++;
      return {
        id: hubRowId("link", linkNumber), number: linkNumber, personId: hubRowId("person", link.person), personNumber: link.person, roleId: roleIds[link.role],
        // A link is as strict as both its ends (RS-03).
        scope: person.scope === scope ? scope : "network-and-retail-facing", sensitivity: higherOf(person.sensitivity, sensitivity), daysBeforeT: 14,
      };
    });
    const description = one.canary ? `${one.description} ${plan.canaryPhrase} is a planted marker.` : one.description;
    const setOnDays = one.dueSetOnDaysBeforeT ?? plan.setOnDaysBeforeT;
    return {
      caseId: one.caseId, frItem: one.frItem, number, id, title: one.title, description, madeBy: one.madeBy, dueOffsetDays: one.dueOffset,
      dueDate: isoDate(one.dueOffset), dueSetOn: isoDate(-setOnDays), dueSetOnDaysBeforeT: setOnDays, status: one.status, removal: one.removal ?? null,
      closureNote: one.closureNote ?? null, closedById: one.closedBy ? userIds[one.closedBy] : null,
      closedOn: one.closedDaysBeforeT === undefined ? null : hubDaysBeforeT(one.closedDaysBeforeT), closedDaysBeforeT: one.closedDaysBeforeT ?? null,
      ownerId: userIds[one.owner], consultedIds: (one.consulted ?? []).map((profile) => userIds[profile]),
      informedIds: (one.informed ?? []).map((profile) => userIds[profile]), scope, sensitivity,
      sourceInteractionId: one.source === "storyline-c-meeting" ? sources.meeting.id : one.source === "restricted-interaction" ? sources.restricted.id : null,
      sourceScope: one.source === "storyline-c-meeting" ? sources.meeting.scope : one.source === "restricted-interaction" ? sources.restricted.scope : null,
      sourceSensitivity: one.source === "storyline-c-meeting" ? sources.meeting.sensitivity : one.source === "restricted-interaction" ? sources.restricted.sensitivity : null,
      links, history,
    };
  });
  return { plan, commitments, userIds, internalPeople, roleIds };
}

/** The internal person row a hub user has in the layout, or undefined when no commitment names them. */
export const internalPersonOf = (layout: CommitmentLayout, hubUserId: string): LaidInternalPerson | undefined =>
  layout.internalPeople.find((person) => person.hubUserId === hubUserId);
