// F-020 T015 and T016 (FR-005, FR-020, FR-022; data-model section 6, rules PC-01 to PC-09): the pack's own reading of the
// checks the hub makes before it shows an AI value, written again here (as capture-plan.ts does for access) so the answer
// key never takes its expectations from the code under test. Generator side only: nothing here is loaded by the hub or a
// mock, and none of it is imported by a product module (SYN-KEY-06).
import type { RecordPerson } from "./hub-records";
import type { Sensitivity } from "./types";

/** A seeded user as the AI capture key needs one: access, and whether the user holds the column profile (PC-09). */
export type AiUser = RecordPerson & { holdsColumnProfile?: boolean };

const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const atLeast = (held: Sensitivity | undefined, needed: Sensitivity): boolean => held !== undefined && LEVELS.indexOf(held) >= LEVELS.indexOf(needed);

/**
 * PC-01: whether the user may open a record of this scope and level. A user with no role sees nothing; a hub-wide record
 * is judged against the user's highest clearance in any scope; a record of both team scopes needs both (AM-04, AM-06).
 */
export function userMaySee(user: AiUser, scope: string, level: Sensitivity): boolean {
  if (user.roles.length === 0) return false;
  const clearances = Object.values(user.clearance);
  if (scope === "hub-wide") return clearances.some((held) => atLeast(held, level));
  if (scope === "network-and-retail-facing") return user.scopes.includes("network") && user.scopes.includes("retail-facing") && atLeast(user.clearance.network, level) && atLeast(user.clearance["retail-facing"], level);
  return user.scopes.includes(scope) && atLeast(user.clearance[scope], level);
}

/**
 * FR-020: the roles that create business records (packages/access-model/role-rights.ts, `create` on business). A user
 * with none of them is offered no commitment drafts.
 */
const ROLES_THAT_CREATE_COMMITMENTS = ["engager", "relationship_owner", "se_lead", "data_steward"];
export const mayCreateCommitments = (user: AiUser): boolean => user.roles.some((role) => ROLES_THAT_CREATE_COMMITMENTS.includes(role));

/** PC-09: the sentiment is read only with the column profile. A user the file does not describe is judged as without it. */
export const mayReadSentiment = (user: AiUser): boolean => user.holdsColumnProfile === true;

/** What the checks need to know about the records an AI value points at. */
export interface RuleFacts {
  person(personId: string): { scope: string; level: Sensitivity; organisationId: string } | undefined;
  organisation(organisationId: string): { scope: string; level: Sensitivity } | undefined;
  role(roleId: string): { active: boolean; side: "stakeholder" | "client" } | undefined;
  topic(topicId: string): { active: boolean } | undefined;
}

export const SCALE = ["positive", "neutral", "negative"] as const;
export const SUMMARY_LIMIT = 4000;
export const TITLE_LIMIT = 200;

/** Data-model section 5.1: the most rows of each field one proposal holds; later values are dropped. */
export const CAPS = { topics: 5, people: 10, organisations: 5, roles: 25, deadlines: 5 } as const;

/** PC-06: a deadline is well formed when it has a title of 1 to 200 characters and a due date that is null or a real date. */
export function deadlineIsWellFormed(deadline: { title: string; dueDate?: string | null }): boolean {
  if (deadline.title.length < 1 || deadline.title.length > TITLE_LIMIT) return false;
  if (deadline.dueDate === undefined || deadline.dueDate === null) return true;
  return /^\d{4}-\d{2}-\d{2}$/.test(deadline.dueDate) && !Number.isNaN(Date.parse(deadline.dueDate));
}
