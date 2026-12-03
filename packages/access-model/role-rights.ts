// The role rights of FS section 2.2, as data (data-model section 3; FR-004, FR-006, BRU-05, BRU-10, FS-DM-08).
// One row per role, one list of grants per action. Code reads this table and never branches on a role name, so a
// change to a right is a change to this table only. A blank cell of the data-model table is an empty list here.
import type { Action, KindClass, RoleId } from "./vocabulary";

/**
 * What a grant asks of the record, beyond its class and being visible to the user:
 * - `any`: nothing more;
 * - `own`: the record's responsible person is the user (Q4);
 * - `owned-stakeholder`: an Organisation or Person whose responsible person is the user (**Proposal**);
 * - `in-review`: a Position or Position Version whose status is `in-review` (**Proposal**, DEC-F006-14);
 * - `position-version`: a Position Version (the approve right; own draft is refused separately, AM-03).
 */
export type GrantCondition = "any" | "own" | "owned-stakeholder" | "in-review" | "position-version";

export interface Grant {
  kindClass: KindClass;
  condition: GrantCondition;
}

const on = (kindClass: KindClass, condition: GrantCondition = "any"): Grant => ({ kindClass, condition });
const businessInScope = on("business");
const configuration = on("configuration");

/** Configuration `view` for every role holder (FR-006): reference rows are readable by every user who holds a role. */
export const ROLE_RIGHTS: Readonly<Record<RoleId, Readonly<Record<Action, readonly Grant[]>>>> = {
  engager: {
    view: [businessInScope, configuration],
    create: [on("business", "own")],
    edit: [on("business", "own")],
    approve: [],
    export: [on("business", "own")],
    delete: [],
  },
  relationship_owner: {
    view: [businessInScope, configuration],
    create: [businessInScope],
    edit: [on("business", "owned-stakeholder")],
    approve: [],
    export: [businessInScope],
    delete: [],
  },
  se_lead: {
    view: [businessInScope, configuration],
    create: [businessInScope],
    edit: [businessInScope],
    approve: [],
    export: [businessInScope],
    delete: [businessInScope],
  },
  approver: {
    view: [businessInScope, configuration],
    create: [],
    edit: [on("business", "in-review")],
    approve: [on("business", "position-version")],
    export: [businessInScope],
    delete: [],
  },
  data_steward: {
    view: [businessInScope, configuration],
    create: [businessInScope],
    edit: [businessInScope],
    approve: [],
    export: [businessInScope],
    delete: [businessInScope],
  },
  executive: {
    view: [businessInScope, configuration],
    create: [],
    edit: [],
    approve: [],
    export: [businessInScope],
    delete: [],
  },
  // The hub administrator, compliance reviewer and support administrator hold no right on the business class (D5).
  hub_administrator: {
    view: [configuration, on("technical")],
    create: [configuration],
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
    view: [on("technical"), configuration],
    create: [],
    edit: [on("technical")],
    approve: [],
    export: [],
    delete: [],
  },
};

/** The tables of an Organisation and a Person, the "stakeholders" a relationship owner owns. */
export const STAKEHOLDER_TABLES: readonly string[] = ["account", "contact"];
/** The tables of a Position and a Position Version. */
export const POSITION_TABLES: readonly string[] = ["srih_position", "srih_positionversion"];
export const POSITION_VERSION_TABLE = "srih_positionversion";
