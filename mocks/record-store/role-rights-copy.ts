// The records mock's own copy of the role rights it needs (T046; FR-001, FR-004, FR-005, FR-026, SIM-MCK-16).
// A copy, not an import of packages/access-model (R-16): the mock is a second, independent reading of data-model
// sections 2 and 3, so a test that compares the two can catch a mistake in either. Early warning only (NFR-INT-11).
//
// The mock judges one right here: `view`. A user sees a business record only when one of their roles gives `view` on
// the business class; configuration rows are readable by every user who holds any role (FR-006). Other tables keep the
// scope and clearance rule alone, as before F-006.
import { existsSync, readFileSync } from "node:fs";

type KindClass = "business" | "configuration" | "totals";

/**
 * Data-model section 2, by the mock's entity set names, for the tables the access answer key judges (the tables the
 * records seed holds rows of). A table not listed here is judged by scope and clearance only, as the generator's viewer
 * lists are; the BFF's own table (packages/access-model/kind-classes.ts) is the full list and fails closed.
 */
const KIND_CLASS_OF_ENTITY_SET: Readonly<Record<string, KindClass>> = {
  accounts: "business",
  contacts: "business",
  srih_interactions: "business",
  srih_links: "business",
  srih_issues: "business",
  srih_positions: "business",
  srih_positionversions: "business",
  // F-022 CR-F022-11: the issue-interaction relation. srih_positionreturns is left out on purpose: no signed-in read.
  srih_issueinteractions: "business",
  // F-045 CR-F045-02: the five watch tables.
  srih_watchitems: "business", srih_watchitemissues: "business", srih_watchdecisions: "business",
  srih_watchreceipts: "business", srih_watchreadpositions: "business",
  srih_commitments: "business",
  srih_risks: "business",
  // F-023: without these the role step would be skipped on a risk's history, events and relations.
  srih_riskescalations: "business",
  srih_escalationevents: "business",
  srih_riskrelations: "business",
  // F-021: likewise for a commitment's history rows.
  srih_commitmenthistories: "business",
  // F-033: the migration batch and rows, the knowledge session and its proposals are business records too.
  srih_migrationbatches: "business",
  srih_migrationrows: "business",
  srih_knowledgesessions: "business",
  srih_sessionproposals: "business",
  srih_documents: "business",
  // F-024: likewise for a document's link and history rows.
  srih_documentlinks: "business",
  srih_documenthistories: "business",
  // F-035 CR-F035-02 B: the mock judges `view` only; who may write is the access model's rule (actor is the caller), and
  // the refusal of a change to an entry or a mention is RS-36 (table-privileges.ts).
  srih_activities: "business",
  srih_follows: "business",
  srih_mentions: "business",
  srih_notedmarks: "business",
  // F-025 CR-F025-01 part C: the mock judges `view` only, so the owner rule for creating an assessment and the refusal of
  // edit and delete are not copied here; the refusal of a change at the store is RS-24 (table-privileges.ts).
  srih_assessments: "business",
  // F-018: the five capture tables. The owner-only rule (RS-21) is applied before this one.
  srih_captureitems: "business",
  srih_calendaroptins: "business",
  srih_calendarreadpoints: "business",
  srih_capturerates: "business",
  srih_waitingattachments: "business",
  // F-027: saved list views, owner-only (RS-21).
  srih_personalviews: "business",
  // F-031 CR-F031-02: one user's weekly digest choice, owner-only (RS-21).
  srih_digestchoices: "business",
  // F-014 (T014): the register's owner assignments, which the records seed now holds.
  srih_relationshipassignments: "business",
  srih_stakeholdergroups: "configuration",
  srih_roles: "configuration",
  srih_settings: "configuration",
  // F-014 (T014): the classification values (organisation type and status), which the records seed now holds.
  srih_categories: "configuration",
  // F-016: the interaction topics, a configuration list the records seed now holds.
  srih_topics: "configuration",
  // F-034 (CR-01, CR-03, CR-04): the two reference tables are configuration; the measure results are totals.
  // Weekly activity is left out on purpose: RS-35 refuses every user token on it before this rule is asked.
  srih_interactiontypes: "configuration",
  srih_ratingvalues: "configuration",
  srih_measureresults: "totals",
  // An AI suggestion is a business record, as the package's kind classes have it (F-034's seed holds some, T015).
  srih_aisuggestions: "business",
};

/**
 * Data-model section 3: the roles whose rights include `view` on the business class. The hub administrator, the
 * compliance reviewer and the support administrator are left out on purpose (decision D5).
 */
const ROLES_THAT_VIEW_BUSINESS: ReadonlySet<string> = new Set([
  "engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive",
]);

// The records seed the mock serves, where the seeded settings live (`srih_settings`, key `identity.hubGroupRoles`).
const RECORDS_SEED_PATH = "data/synthetic/seeds/sys-006.json";
const HUB_GROUP_ROLES_KEY = "identity.hubGroupRoles";

let seededHubGroupRoles: ReadonlyMap<string, readonly string[]> | undefined;

/** Reads the seeded group-to-role mapping once. A seed without it gives no group a role, so nobody sees business rows. */
function hubGroupRoles(): ReadonlyMap<string, readonly string[]> {
  if (seededHubGroupRoles) return seededHubGroupRoles;
  const mapping = new Map<string, readonly string[]>();
  if (existsSync(RECORDS_SEED_PATH)) {
    const seed = JSON.parse(readFileSync(RECORDS_SEED_PATH, "utf8")) as { records?: Array<{ mockSeedForm?: Record<string, unknown> }> };
    const row = (seed.records ?? []).find((record) => record.mockSeedForm?.["@srih.entitySet"] === "srih_settings" && record.mockSeedForm?.srih_key === HUB_GROUP_ROLES_KEY);
    const entries = row ? (JSON.parse(String(row.mockSeedForm?.srih_value)) as Array<{ groupId: string; roles: string[] }>) : [];
    for (const entry of entries) mapping.set(entry.groupId, [...entry.roles]);
  }
  seededHubGroupRoles = mapping;
  return mapping;
}

/** The roles a user holds: the union of the roles each of their groups gives (FR-001). */
export function rolesOfGroups(groupIds: readonly string[]): string[] {
  const roles = new Set<string>();
  for (const groupId of groupIds) for (const role of hubGroupRoles().get(groupId) ?? []) roles.add(role);
  return [...roles].sort();
}

/**
 * F-014 CR-F014-04 (FR-023): the mock's own reading of "an internal person is owned by the directory". A create, edit
 * or delete (archive) of an internal person is refused for every role; only the directory sync writes one (RS-18).
 * Viewing is judged as for any person. Written here again, not imported, so the comparison test can catch a mistake.
 */
export function refusesDirectoryOwnedChange(action: string, personType: unknown): boolean {
  return personType === "internal" && (action === "create" || action === "edit" || action === "delete");
}

/**
 * F-014 CR-F014-06 (FR-025): the mock's own reading of the confirm right. Only an SRIH Data Steward confirms, and only
 * an Organisation (`account`) or Person (`contact`) whose `verified` is false; anything else is not confirmable.
 * Written here again, not imported, so the comparison test can catch a mistake in either copy.
 */
export function mayConfirmUnverifiedStakeholder(roles: readonly string[], table: string, verified: unknown): boolean {
  return roles.includes("data_steward") && (table === "account" || table === "contact") && verified === false;
}

/**
 * F-031 CR-F031-03 (FR-006): the mock's own reading of the recertify right. Only an SRIH Data Steward recertifies, on an
 * Organisation (`account`), a Person (`contact`) or a Position (`srih_position`), verified or not; an issue is not
 * recertified. Written here again, not imported, so the comparison test can catch a mistake in either copy.
 */
export function mayRecertify(roles: readonly string[], table: string): boolean {
  return roles.includes("data_steward") && (table === "account" || table === "contact" || table === "srih_position");
}

/**
 * F-016 CR-F016-02 A: the mock's own reading of the draft rule. A draft interaction is its responsible person's alone.
 * (RS-20 in `draft-rule.ts` applies it to the store's rows; this is the plain rule for the comparison test.)
 */
export function hidesDraftInteraction(status: unknown, responsiblePerson: unknown, hubUserId: string): boolean {
  return status === "draft" && String(responsiblePerson ?? "").toLowerCase() !== hubUserId.toLowerCase();
}

/**
 * F-016 CR-F016-02 B: the mock's own reading of the removal rights on an interaction. Soft delete is the S&E Lead's
 * right and archive is the Data Steward's; a restore needs the right of the kind that removed it. Written here again,
 * not imported, so the comparison test can catch a mistake in either copy.
 */
export function mayRemoveInteraction(roles: readonly string[], kind: string): boolean {
  if (kind === "soft-delete") return roles.includes("se_lead");
  if (kind === "archive") return roles.includes("data_steward");
  return false;
}

/**
 * F-022 CR-F022-03 (data-model section 5): the mock's own reading of who may change a position. Written here again, not
 * imported, so the comparison test (T-CON-03) can catch a mistake in either copy. The update right is the F-006 `edit`
 * right on the position: an Engager's only on a position they own, an S&E Lead's and a Data Steward's in scope (the
 * scope and clearance are judged by the sight rule before this is asked). An approver or relationship owner has none.
 */
export function mayUpdatePosition(roles: readonly string[], isOwner: boolean): boolean {
  return roles.includes("se_lead") || roles.includes("data_steward") || (roles.includes("engager") && isOwner);
}

/** F-022: who may create a position (CR-F022-01 part B): an Engager, an S&E Lead or a Data Steward; a Relationship Owner may not. */
export function mayCreatePosition(roles: readonly string[]): boolean {
  return roles.includes("engager") || roles.includes("se_lead") || roles.includes("data_steward");
}

/** F-022: the SRIH Approver role, which approving and returning a version need (and being named, which the position says). */
export function holdsApproverRole(roles: readonly string[]): boolean {
  return roles.includes("approver");
}

/** F-022: the S&E Lead role, the only one that may set aside an open Draft it cannot see (FR-034). */
export function isSeLead(roles: readonly string[]): boolean {
  return roles.includes("se_lead");
}

/**
 * Whether a user with these roles may view rows of this entity set: business rows need a role that views business,
 * configuration rows need any role, and any other table is not judged here (true).
 */
export function rolesMayViewEntitySet(roles: readonly string[], entitySet: string): boolean {
  const kindClass = KIND_CLASS_OF_ENTITY_SET[entitySet];
  // F-034 CR-04 (RS-35): weekly activity has no class, so no user token holds a right on it; only the service identity writes it.
  if (entitySet === "srih_weeklyactivities") return false;
  // F-022 CR-F022-11 (RS-44): a return reason has no signed-in read; only the store's own action writes it.
  if (entitySet === "srih_positionreturns") return false;
  if (kindClass === "business") return roles.some((role) => ROLES_THAT_VIEW_BUSINESS.has(role));
  if (kindClass === "configuration") return roles.length > 0;
  // F-034 CR-01: the whole-hub totals are the hub administrator's alone.
  if (kindClass === "totals") return roles.includes("hub_administrator");
  return true;
}
