// F-026 T007 (FR-018, SIM-DAT-06): data/synthetic/config/accountability-plan.json resolved to concrete rows: which seeded
// user owns each of the 22 cases, which ids each has and what links and history hang from it. The item generator writes
// these rows to the records seed and the answer key works out its expectations from the same layout, so neither reads the
// other. Every value is invented; the same plan and users always give the same layout.
import { readFileSync } from "node:fs";
import { hubDaysBeforeT, hubRowId } from "./hub-records";
import { RETIRED_ROLE_ID } from "./register-items";
import { userFitting, type Profile } from "./risk-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

export const ACCOUNTABILITY_PLAN_PATH = "data/synthetic/config/accountability-plan.json";

export type ItemType = "issue" | "commitment" | "risk";
export type Status = "open" | "in-progress" | "done" | "cancelled" | "closed";
export type Removal = "soft-deleted" | "archived";
export type Tester = "engagerGeneral" | "engagerOwner" | "retailEngager" | "execFull" | "admin";

interface PlannedCase {
  caseId: string; type: ItemType; title: string; status: Status; owner: string;
  issueType?: "issue" | "opportunity"; dueOffset?: number; scope?: string; sensitivity?: Sensitivity; escalated?: boolean;
  closed?: boolean; cancelled?: boolean; canary?: boolean; removal?: Removal; links: Array<{ person: number; role: string }>;
}
export interface AccountabilityPlan {
  testUserProfiles: Record<string, Profile>;
  testers: Tester[];
  refusedRoleTesters: string[];
  stakeholders: {
    S1: { personNumber: number; itemId: string }; S2: { personNumber: number; itemId: string }; S3: { personNumber: number; itemId: string };
    organisationOfS1: { organisationNumber: number; itemId: string };
    /** Where the three cast people are held in the records seed (checked by accountability-pack.test.ts). */
    placement: { scope: string; sensitivity: Sensitivity };
  };
  canaryPhrase: string;
  setOnDaysBeforeT: number;
  closure: { note: string; closedBy: string; daysBeforeT: number };
  cancellation: { note: string; cancelledBy: string; daysBeforeT: number };
  cases: PlannedCase[];
}

export const loadAccountabilityPlan = (): AccountabilityPlan => JSON.parse(readFileSync(ACCOUNTABILITY_PLAN_PATH, "utf8")) as AccountabilityPlan;

export interface LaidLink { id: string; number: number; personId: string; personNumber: number; roleId: string; scope: string; sensitivity: Sensitivity; daysBeforeT: number }
export interface LaidHistory { id: string; number: number; field: "status"; fromValue: string; toValue: string; closureNote: string; byId: string; on: string; daysBeforeT: number }
export interface LaidCase {
  caseId: string; type: ItemType; number: number; id: string; title: string; status: Status; issueType: "issue" | "opportunity";
  /** Days from T, for a commitment only. */
  dueOffsetDays: number | null; dueDate: string | null; dueSetOn: string; dueSetOnDaysBeforeT: number;
  removal: Removal | null; escalated: boolean; ownerProfile: string; ownerId: string; scope: string; sensitivity: Sensitivity;
  closureNote: string | null; closedById: string | null; closedOn: string | null; closedDaysBeforeT: number | null;
  links: LaidLink[]; history: LaidHistory[];
}
export interface AccountabilityLayout {
  plan: AccountabilityPlan;
  cases: LaidCase[];
  /** The hub user id of each test user profile of the plan. */
  userIds: Record<string, string>;
  roleIds: Record<string, string>;
}

/** Rows are numbered from 6101, clear of every earlier feature's rows and of the ranges earlier pack tests match by pattern. */
const FIRST = 6101;
const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const higherOf = (first: Sensitivity, second: Sensitivity) => (LEVELS.indexOf(first) >= LEVELS.indexOf(second) ? first : second);
// The stakeholder roles are rows 1 to 4 of hub-records.ts and the client role is row 5; "Former Liaison" is F-014's retired role.
const ROLE_NUMBER: Record<string, number> = { Owner: 1, "Policy setter": 2, Regulator: 3, "Customer / developer": 4, Distributor: 5 };
/** The two internal placeholder people are rows 7 and 8 of hub-records.ts: network, then retail-facing, both general. */
const INTERNAL_PERSON_ROWS = new Set([7, 8]);

const isoDate = (offsetFromT: number) => new Date(Date.UTC(2026, 11, 1 + offsetFromT)).toISOString().slice(0, 10);

export function layoutAccountability(users: readonly SeededHubUserEntry[], plan: AccountabilityPlan = loadAccountabilityPlan()): AccountabilityLayout {
  const userIds = Object.fromEntries(Object.entries(plan.testUserProfiles).map(([name, profile]) => [name, userFitting(profile, users, name).hubUserId]));
  const roleIds: Record<string, string> = { "Former Liaison": RETIRED_ROLE_ID };
  for (const [name, number] of Object.entries(ROLE_NUMBER)) roleIds[name] = hubRowId("role", number);

  const next = { link: FIRST, history: FIRST };
  const typeCount: Record<ItemType, number> = { issue: 0, commitment: 0, risk: 0 };
  const cases = plan.cases.map((one): LaidCase => {
    const number = FIRST + typeCount[one.type]++;
    const scope = one.scope ?? "network";
    const sensitivity = one.sensitivity ?? "general";
    const links = one.links.map((link): LaidLink => {
      const personScope = INTERNAL_PERSON_ROWS.has(link.person) ? "network" : plan.stakeholders.placement.scope;
      const linkNumber = next.link++;
      return {
        id: hubRowId("link", linkNumber), number: linkNumber, personId: hubRowId("person", link.person), personNumber: link.person, roleId: roleIds[link.role],
        // A link is as strict as both its ends (RS-03).
        scope: personScope === scope ? scope : "network-and-retail-facing",
        sensitivity: higherOf(plan.stakeholders.placement.sensitivity, sensitivity), daysBeforeT: 14,
      };
    });
    const ended = one.closed ? plan.closure : one.cancelled ? plan.cancellation : null;
    const closedBy = ended ? userIds["closedBy" in ended ? ended.closedBy : ended.cancelledBy] : null;
    const history: LaidHistory[] = ended ? [{
      id: hubRowId("commitment-history", next.history), number: next.history++, field: "status", fromValue: "open", toValue: one.status,
      closureNote: ended.note, byId: closedBy!, on: hubDaysBeforeT(ended.daysBeforeT), daysBeforeT: ended.daysBeforeT,
    }] : [];
    const title = one.canary ? `${one.title} ${plan.canaryPhrase}` : one.title;
    return {
      caseId: one.caseId, type: one.type, number, id: hubRowId(one.type, number), title, status: one.status, issueType: one.issueType ?? "issue",
      dueOffsetDays: one.dueOffset ?? null, dueDate: one.dueOffset === undefined ? null : isoDate(one.dueOffset),
      dueSetOn: isoDate(-plan.setOnDaysBeforeT), dueSetOnDaysBeforeT: plan.setOnDaysBeforeT,
      removal: one.removal ?? null, escalated: one.escalated ?? false, ownerProfile: one.owner, ownerId: userIds[one.owner], scope, sensitivity,
      closureNote: ended ? ended.note : null, closedById: closedBy, closedOn: ended ? hubDaysBeforeT(ended.daysBeforeT) : null,
      closedDaysBeforeT: ended ? ended.daysBeforeT : null, links, history,
    };
  });
  return { plan, cases, userIds, roleIds };
}
