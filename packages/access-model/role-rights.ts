// The role rights of FS section 2.2, as data (data-model section 3; FR-004, FR-006, BRU-05, BRU-10, FS-DM-08).
// One row per role, one list of grants per action. Code reads this table and never branches on a role name, so a
// change to a right is a change to this table only. A blank cell of the data-model table is an empty list here.
import type { UserAccess } from "./user-access";
import type { Action, KindClass, RoleId } from "./vocabulary";

/**
 * What a grant asks of the record, beyond its class and being visible to the user:
 * - `any`: nothing more;
 * - `own`: the record's responsible person is the user (Q4);
 * - `owned-stakeholder`: an Organisation or Person whose responsible person is the user (**Proposal**);
 * - `named-approver` (F-022 CR-F022-01 B): a Position Version whose `namedApprover` fact is the user. The approve right is
 *   the named approver's alone; no other holder of the role has it, and every author is refused separately (AM-03). It replaces
 *   F-006's `position-version` condition and the approver's `in-review` edit, which are gone;
 * - `not-position` (F-022 CR-F022-01 C): any business record except a Position or a Position Version, so a Relationship Owner
 *   creates neither (FR-010);
 * - `while-elevated`: the request's access carries the support step's elevation mark (CR-F009-04, F-009 FR-026).
 *   Only F-009's support step sets the mark; access worked out from the token's groups never has it.
 * - `unverified-stakeholder`: an Organisation or Person whose `verified` is `false` (F-014 CR-F014-06, FR-025). A
 *   record whose flag is not known counts as verified, so the grant fails closed.
 * - `risk-escalation`: a Risk (F-023 CR-F023-02, FR-010). The right to escalate or clear a risk one does not own.
 * - `soft-delete`, `archive` (F-016 CR-F016-02 B): the kind of removal asked for, or held by the record being restored.
 *   They decide an interaction only; on any other table they ask nothing more, as `any` did before F-016.
 * - `owned-stakeholder-link` (F-016 CR-F016-02 C, Q6 option A): an interaction linked to a person the user owns, or to
 *   that person's own organisation record. The linked owners are facts read as the user; a record whose facts do not
 *   list them fails closed.
 * - `migration` (F-033 CR-F033-02 A): a migration batch or row. Held by the data steward alone.
 * - `knowledge-session` (CR-F033-02 B): a knowledge session. `create` for the data steward and S&E lead; the
 *   spot-check (`approve`) for the data steward.
 * - `session-participant` (CR-F033-02 C): a session proposal whose `participant` fact is the user.
 * - `own-saved-view` (CR-F033-02 E): the engager's export. A saved view does not exist until F-027, so this grant never
 *   applies yet and every engager export is refused (the most restrictive interim; the security lead confirms it).
 */
export type GrantCondition =
  | "any" | "own" | "owned-stakeholder" | "named-approver" | "not-position" | "while-elevated" | "unverified-stakeholder"
  | "soft-delete" | "archive" | "owned-stakeholder-link" | "risk-escalation"
  | "migration" | "knowledge-session" | "session-participant" | "own-saved-view"
  /** F-027 CR-F027-02: a Personal View row. It asks nothing more; the owner-only rule narrows it to its owner. */
  | "personal-view"
  /**
   * F-031 CR-F031-03 (FR-006): recertify a record. `approve` on an Organisation, a Person or a Position, held by the data
   * steward alone. It asks nothing about `verified` (a verified record is recertified too); an issue is not recertified.
   * The doors also ask `edit`, and refuse an internal person or an archived record themselves.
   */
  | "recertify";

export interface Grant {
  kindClass: KindClass;
  condition: GrantCondition;
}

const on = (kindClass: KindClass, condition: GrantCondition = "any"): Grant => ({ kindClass, condition });
const businessInScope = on("business");
const configuration = on("configuration");
/** F-027: the one grant that is about a single table rather than its whole class. */
const personalView = on("business", "personal-view");

/** The only table the `personal-view` condition decides. */
export const PERSONAL_VIEW_TABLE = "srih_personalview";

/**
 * Whether a grant says anything about this table. A `personal-view` grant says nothing about the rest of its class,
 * so a check that asks only "may this role act on this class?" must leave it out (no table given).
 */
export const grantCoversTable = (grant: Grant, table: string | undefined): boolean => {
  if (grant.condition === "personal-view") return table === PERSONAL_VIEW_TABLE;
  // F-022: a `not-position` grant says nothing about the two position tables (and everything about the rest of its class).
  if (grant.condition === "not-position") return table === undefined || !POSITION_TABLES.includes(table);
  return true;
};

/** Configuration `view` for every role holder (FR-006): reference rows are readable by every user who holds a role. */
export const ROLE_RIGHTS: Readonly<Record<RoleId, Readonly<Record<Action, readonly Grant[]>>>> = {
  engager: {
    view: [businessInScope, configuration, personalView],
    create: [on("business", "own"), personalView],
    edit: [on("business", "own"), personalView, on("business", "session-participant")],
    approve: [],
    // F-033 CR-F033-02 E: from "own records" to "own saved view". No saved view exists until F-027, so none is allowed.
    export: [on("business", "own-saved-view")],
    delete: [personalView],
  },
  relationship_owner: {
    view: [businessInScope, configuration, personalView],
    // F-022 CR-F022-01 C: every business record but a position or a version (FR-010; OI-F022-01 stays with the product owner).
    create: [on("business", "not-position"), personalView],
    edit: [on("business", "owned-stakeholder"), on("business", "owned-stakeholder-link"), personalView, on("business", "session-participant")],
    approve: [],
    export: [businessInScope],
    delete: [personalView],
  },
  se_lead: {
    view: [businessInScope, configuration, personalView],
    create: [businessInScope, personalView, on("business", "knowledge-session")],
    edit: [businessInScope, personalView],
    approve: [on("business", "risk-escalation")],
    export: [businessInScope],
    // F-016 CR-F016-02 B: the S&E Lead soft-deletes an interaction; archiving one is the Data Steward's.
    delete: [on("business", "soft-delete"), personalView],
  },
  approver: {
    view: [businessInScope, configuration, personalView],
    create: [personalView],
    // F-022 CR-F022-01 B: no `edit` on an In review position or version; the approver approves, as the named approver only.
    edit: [personalView],
    approve: [on("business", "named-approver")],
    export: [businessInScope],
    delete: [personalView],
  },
  data_steward: {
    view: [businessInScope, configuration, personalView],
    create: [businessInScope, personalView, on("business", "migration"), on("business", "knowledge-session")],
    edit: [businessInScope, personalView, on("business", "migration"), on("business", "session-participant")],
    // F-014 CR-F014-06 (FR-025): the data steward confirms an unverified organisation or person. The confirm door
    // also asks `edit`, so only a steward who may update the record confirms it.
    // F-033 CR-F033-02 A and B: the steward also approves a migration batch or row, and holds the session spot-check.
    // F-031 CR-F031-03: the steward also recertifies an organisation, a person or a position (the grant `recertify`).
    approve: [on("business", "unverified-stakeholder"), on("business", "migration"), on("business", "knowledge-session"), on("business", "recertify")],
    export: [businessInScope],
    delete: [on("business", "archive"), personalView],
  },
  executive: {
    view: [businessInScope, configuration, personalView],
    create: [personalView],
    edit: [personalView],
    approve: [],
    export: [businessInScope],
    delete: [personalView],
  },
  // The hub administrator, compliance reviewer and support administrator hold no right on the business class (D5).
  // One exception, CR-F009-04: the support administrator may view business records while an approved elevation is
  // active for the request, within the elevation's scopes and levels; never export, change or delete.
  // F-034 CR-01: the whole-hub totals are for the hub administrator alone: view and create, never change or delete.
  hub_administrator: {
    view: [configuration, on("technical"), on("totals")],
    create: [configuration, on("totals")],
    edit: [configuration],
    approve: [],
    export: [configuration],
    delete: [configuration],
  },
  compliance_reviewer: {
    view: [on("report"), configuration],
    create: [],
    edit: [],
    approve: [],
    export: [on("report")],
    delete: [],
  },
  support_admin: {
    view: [on("technical"), configuration, on("business", "while-elevated")],
    create: [],
    edit: [on("technical")],
    approve: [],
    export: [],
    delete: [],
  },
};

/**
 * The tables where one named condition is the only grant that counts for an action (F-033 CR-F033-02). Every role with
 * a general business `create` or `edit` would otherwise reach these tables through its `any` grant, so a migration
 * batch would not be the data steward's alone. A table or action not listed is decided by the role table as before.
 */
export const ONLY_CONDITION_ON: Readonly<Record<string, Readonly<Partial<Record<Action, GrantCondition>>>>> = {
  srih_migrationbatch: { create: "migration", edit: "migration", approve: "migration" },
  srih_migrationrow: { create: "migration", edit: "migration", approve: "migration" },
  srih_knowledgesession: { create: "knowledge-session", approve: "knowledge-session" },
  srih_sessionproposal: { edit: "session-participant" },
};

/**
 * Whether the user holds this grant in this request at all, before any record is looked at. Only a `while-elevated`
 * grant can be off: it needs the support step's elevation mark (CR-F009-04). The role step before the store call and
 * the allowed areas ask this too, so a support administrator with no elevation is refused before the store is asked
 * and is shown no business area.
 */
export function grantHeld(grant: Grant, user: UserAccess): boolean {
  return grant.condition !== "while-elevated" || user.elevatedForSupport === true;
}

/**
 * F-016 Q6: which interactions a Relationship Owner may change. Option A (the one built) adds the interactions linked to
 * a stakeholder they own; option B is narrower and leaves only the interactions they are responsible for. A person
 * decides the question; this switch lets a test show that the narrower answer is a one-line change of this setting.
 */
export type RelationshipOwnerInteractionRule = "linked-stakeholder" | "own-only";
let interactionRule: RelationshipOwnerInteractionRule = "linked-stakeholder";

/** Sets the rule and returns the function that puts the earlier rule back. */
export function setRelationshipOwnerInteractionRule(rule: RelationshipOwnerInteractionRule): () => void {
  const earlier = interactionRule;
  interactionRule = rule;
  return () => { interactionRule = earlier; };
}

/** Whether an interaction linked to a stakeholder the user owns may be changed by that owner (Q6 option A). */
export const linkedStakeholderEditsAllowed = (): boolean => interactionRule === "linked-stakeholder";

/** The tables of an Organisation and a Person, the "stakeholders" a relationship owner owns. */
export const STAKEHOLDER_TABLES: readonly string[] = ["account", "contact"];
/** F-031: the tables a record is recertified on (the `recertify` grant): an Organisation, a Person and a Position. */
export const RECERTIFY_TABLES: readonly string[] = ["account", "contact", "srih_position"];
/** The tables of a Position and a Position Version. */
export const POSITION_TABLES: readonly string[] = ["srih_position", "srih_positionversion"];
export const POSITION_VERSION_TABLE = "srih_positionversion";
/** The table of an Interaction (F-016). */
export const INTERACTION_TABLE = "srih_interaction";
/** The table of an Assessment (F-025 CR-F025-01): kept for ever, so no role may edit or delete one. */
export const ASSESSMENT_TABLE = "srih_assessment";
