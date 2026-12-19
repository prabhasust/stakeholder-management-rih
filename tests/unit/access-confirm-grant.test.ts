// T006 (TS-28 unit part; FR-025, FS-REG-10; CR-F014-06 part A): only an SRIH Data Steward who may update a stakeholder
// confirms it while it is unverified. The right is a grant in F-006's rights table (`approve` with the condition
// `unverified-stakeholder`), never a test of a role name. The confirm door asks `approve` and `edit` both.
// The records mock's copy of the rights agrees; the allowed areas do not change; F-006's access answer key changes by
// the one new right only.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  areasFor, BUSINESS_AREAS, decideAction, ROLE_IDS, type RecordFacts, type RoleId, type UserAccess,
} from "../../packages/access-model";
import { mayConfirmUnverifiedStakeholder, mayRecertify } from "../../mocks/record-store/role-rights-copy";
import { factsOf } from "../../services/bff/src/access/record-facts";

const ME = "00000000-0000-4000-8000-00000000e011";
const COLLEAGUE = "00000000-0000-4000-8000-00000000e012";
const STAKEHOLDER_TABLES = ["account", "contact"] as const;

/** A user holding one role in both team scopes, cleared to restricted, so only the role and the record decide. */
function holding(role: RoleId): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes: ["network", "retail-facing"], clearance: { network: "restricted", "retail-facing": "restricted" },
    holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
  };
}

/** A colleague's external person or organisation in the network scope, so an "own" grant never applies. */
function stakeholder(table: (typeof STAKEHOLDER_TABLES)[number], verified: boolean): RecordFacts {
  return {
    table, kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: COLLEAGUE,
    hasParent: false, isLink: false, verified, ...(table === "contact" ? { personType: "external" } : {}),
  };
}

describe("TS-28 confirming an unverified stakeholder (FR-025, FS-REG-10)", () => {
  it("fr_025 on an unverified person or organisation, approve is allowed for the data steward only, and only where edit is allowed too", () => {
    for (const table of STAKEHOLDER_TABLES) {
      for (const role of ROLE_IDS) {
        const approve = decideAction(holding(role), "approve", stakeholder(table, false));
        expect(approve.allowed, `${role} approve ${table}`).toBe(role === "data_steward");
        if (approve.allowed) expect(decideAction(holding(role), "edit", stakeholder(table, false)).allowed, `${role} edit ${table}`).toBe(true);
      }
    }
  });

  // F-031 CR-F031-03 (approved at G4, 16 Dec 2026, option 1): the data steward also holds `approve` with the condition
  // `recertify` on an organisation, a person and a position, so on a verified one the steward is allowed. Every other role
  // is still refused, receipt action. (This test said "refused for every role" before; only the steward's row changes.)
  it("fr_025 on a verified person or organisation, approve is refused for every role but the data steward (recertify), receipt action", () => {
    for (const table of STAKEHOLDER_TABLES) {
      for (const role of ROLE_IDS) {
        const decision = decideAction(holding(role), "approve", stakeholder(table, true));
        if (role === "data_steward") {
          expect(decision.allowed, `${role} ${table}`).toBe(true);
        } else {
          expect(decision, `${role} ${table}`).toEqual({ allowed: false, reason: "action_not_allowed", receipt: "action" });
        }
      }
    }
  });

  it("fr_025 a record whose verified flag is not known is treated as verified (fails closed): the confirm grant never applies", () => {
    const { verified: _verified, ...unknown } = stakeholder("account", false);
    // The confirm grant (`unverified-stakeholder`) does not apply, so the only way the steward is allowed is the recertify grant, as on a verified record.
    expect(decideAction(holding("data_steward"), "approve", unknown)).toEqual(decideAction(holding("data_steward"), "approve", stakeholder("account", true)));
    for (const role of ROLE_IDS.filter((candidate) => candidate !== "data_steward")) {
      expect(decideAction(holding(role), "approve", unknown).allowed, role).toBe(false);
    }
  });

  it("fr_025 the data steward is refused on an unverified stakeholder outside their scope, receipt scope", () => {
    const steward = { ...holding("data_steward"), scopes: ["retail-facing"] as UserAccess["scopes"], clearance: { "retail-facing": "restricted" as const } };
    expect(decideAction(steward, "approve", stakeholder("account", false))).toMatchObject({ allowed: false, receipt: "scope" });
  });

  it("fr_025 an unverified interaction or position version is not a stakeholder: the grant does not apply to it", () => {
    const interaction: RecordFacts = { ...stakeholder("account", false), table: "srih_interaction" };
    expect(decideAction(holding("data_steward"), "approve", interaction).allowed).toBe(false);
  });

  it("fs_acc_02 the records mock's copy gives the same answer for every role, table and verified flag", () => {
    for (const table of STAKEHOLDER_TABLES) {
      for (const role of ROLE_IDS) {
        for (const verified of [true, false]) {
          const decided = decideAction(holding(role), "approve", stakeholder(table, verified)).allowed;
          // The mock's copy is two rights since F-031: the confirm right (unverified only) and the recertify right (any).
          const mock = mayConfirmUnverifiedStakeholder([role], table, verified) || mayRecertify([role], table);
          expect(mock, `${role} ${table} ${verified}`).toBe(decided);
        }
      }
    }
  });

  it("fr_025 factsOf reads verified from a stored row of either stakeholder table", () => {
    expect(factsOf("organisation", { scope: "network", sensitivity: "general", verified: false }).verified).toBe(false);
    expect(factsOf("person", { scope: "network", sensitivity: "general", verified: true }).verified).toBe(true);
    expect(factsOf("interaction", { scope: "network", sensitivity: "general" }).verified).toBeUndefined();
  });
});

describe("TS-28 what else the new grant changes (CR-F014-06 'Effects to check')", () => {
  it("fr_025 getMyAccess: the data steward's areas are unchanged (no area depends on approve); its business actions gain approve", () => {
    const { areas, actions } = areasFor(holding("data_steward"));
    expect(areas).toEqual([...BUSINESS_AREAS, "profile"]);
    expect(actions.business).toEqual(["view", "create", "edit", "approve", "export", "delete"]);
    // No other role's business actions change here: only the approver holds approve, and since F-023 CR-F023-02 the
    // S&E lead, whose one approve grant is for escalating a risk.
    for (const role of ROLE_IDS.filter((candidate) => candidate !== "data_steward")) {
      expect(areasFor(holding(role)).actions.business.includes("approve"), role).toBe(role === "approver" || role === "se_lead");
    }
  });

  it("fs_reg_10 F-006's access answer key: each data steward gains one allowed approve row per stakeholder kind, and nothing else changes for approve", () => {
    const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
      seededHubUsers: Array<{ hubUserId: string; roles: string[] }>;
      accessExpectations: {
        actionOutcomes: Array<{ hubUserId: string; action: string; kind: string; qualifier?: string; expected: string; receipt?: string }>;
      };
    };
    const { seededHubUsers } = key;
    const { actionOutcomes } = key.accessExpectations;
    const stewards = new Set(seededHubUsers.filter((user) => user.roles.includes("data_steward")).map((user) => user.hubUserId));
    expect(stewards.size).toBeGreaterThan(0);

    for (const user of seededHubUsers) {
      for (const kind of ["accounts", "contacts"]) {
        const rows = actionOutcomes.filter((row) => row.hubUserId === user.hubUserId && row.action === "approve" && row.kind === kind);
        const allowedUnverified = rows.filter((row) => row.qualifier === "unverified-stakeholder" && row.expected === "allowed");
        expect(allowedUnverified, `${user.hubUserId} ${kind}`).toHaveLength(stewards.has(user.hubUserId) ? 1 : 0);
        // F-031 CR-F031-03: the data steward also holds the recertify right on the same kinds (one allowed row, qualifier
        // `recertify`), so the ordinary row (qualifier `none`) exists for every other user only, and is refused.
        const allowedRecertify = rows.filter((row) => row.qualifier === "recertify" && row.expected === "allowed");
        expect(allowedRecertify, `${user.hubUserId} ${kind}`).toHaveLength(stewards.has(user.hubUserId) ? 1 : 0);
        // The row every other user had before: approve on an ordinary (verified) stakeholder is refused, receipt action or role.
        const ordinary = rows.filter((row) => row.qualifier === "none");
        expect(ordinary, `${user.hubUserId} ${kind}`).toHaveLength(stewards.has(user.hubUserId) ? 0 : 1);
        for (const row of ordinary) expect(row.expected).toBe("refused");
      }
    }
    // Approve on every other kind is as before: nobody holds the new qualifier there.
    expect(actionOutcomes.filter((row) => row.qualifier === "unverified-stakeholder" && !["accounts", "contacts"].includes(row.kind))).toEqual([]);
  });
});
