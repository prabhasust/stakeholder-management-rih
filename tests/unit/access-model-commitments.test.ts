// F-021 T009 (TS-13, TS-17 part; FR-011, FR-013, FR-027, FR-029; CR-F021-02 parts A to D). Written first: it fails until
// T010 builds the change in F-006's access model.
//   part A: a commitment's removal is decided as an interaction's is: soft delete is the S&E Lead's right, archive is the
//           Data Steward's, each in scope; a restore is the right of the kind that removed it; every other role is refused;
//   part B: the history table has the class `business`, so a user can read it;
//   part C: the setting `commitment.reminders` has a validator that follows contracts/reminder-schedule.schema.json;
//   part D: the five commitment read doors are in the probe's `RECORD_DOORS`.
import Ajv2020 from "ajv/dist/2020.js";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  accessOf, checkSettings, decideAction, decideSettingsChange, kindClassOf, ROLE_IDS,
  type RecordFacts, type RoleId, type UserAccess,
} from "../../packages/access-model";
import { checkCommitmentReminders, COMMITMENT_REMINDERS_KEY } from "../../packages/access-model/setting-validators";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { GROUP, validSettingRows } from "../support/access-settings-fixtures";

const ME = "00000000-0000-4000-8000-00000000e031";
const COLLEAGUE = "00000000-0000-4000-8000-00000000e032";

/** A user holding one role in the network scope only, cleared to restricted, so only the role and the record decide. */
function holding(role: RoleId, scopes: Array<"network" | "retail-facing"> = ["network"]): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes, clearance: { network: "restricted", "retail-facing": "restricted" },
    holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
  };
}

const commitment = (changes: Partial<RecordFacts> = {}): RecordFacts => ({
  table: "srih_commitment", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: COLLEAGUE,
  status: "open", hasParent: false, isLink: false, ...changes,
});

const SOFT_DELETE_HOLDERS: RoleId[] = ["se_lead"];
const ARCHIVE_HOLDERS: RoleId[] = ["data_steward"];

describe("TS-13 part A: a commitment's removal is decided as delete with the kind's condition", () => {
  for (const role of ROLE_IDS) {
    it(`fr_011 ${role}: soft delete is allowed only for the S&E Lead, archive only for the Data Steward`, () => {
      expect(decideAction(holding(role), "delete", commitment({ removalKind: "soft-delete" })).allowed).toBe(SOFT_DELETE_HOLDERS.includes(role));
      expect(decideAction(holding(role), "delete", commitment({ removalKind: "archive" })).allowed).toBe(ARCHIVE_HOLDERS.includes(role));
    });
  }

  it("fr_011 the other kind's right is refused: the Lead cannot archive, the Data Steward cannot soft delete", () => {
    expect(decideAction(holding("se_lead"), "delete", commitment({ removalKind: "archive" })).allowed).toBe(false);
    expect(decideAction(holding("data_steward"), "delete", commitment({ removalKind: "soft-delete" })).allowed).toBe(false);
  });

  it("fr_011 a delete that names no kind is refused for every role (fail closed)", () => {
    for (const role of ROLE_IDS) expect(decideAction(holding(role), "delete", commitment()).allowed, role).toBe(false);
  });

  it("fr_011 only in scope: a lead and a steward in another scope are refused", () => {
    expect(decideAction(holding("se_lead", ["retail-facing"]), "delete", commitment({ removalKind: "soft-delete" })).allowed).toBe(false);
    expect(decideAction(holding("data_steward", ["retail-facing"]), "delete", commitment({ removalKind: "archive" })).allowed).toBe(false);
  });

  for (const removal of ["soft-deleted", "archived"] as const) {
    for (const role of ROLE_IDS) {
      it(`fr_011 ${role} restoring a ${removal} commitment is the right of the kind that removed it`, () => {
        const holders = removal === "soft-deleted" ? SOFT_DELETE_HOLDERS : ARCHIVE_HOLDERS;
        expect(decideAction(holding(role), "delete", commitment({ removal })).allowed).toBe(holders.includes(role));
      });
    }
  }
});

describe("TS-27 part B: the history table has the class of its commitment", () => {
  it("fr_029 srih_commitmenthistory is a business table, as srih_commitment is", () => {
    expect(kindClassOf("srih_commitment")).toBe("business");
    expect(kindClassOf("srih_commitmenthistory")).toBe("business");
  });
});

describe("TS-17 part C: the validator of the setting commitment.reminders (FR-013)", () => {
  const DEFAULT = { offsetsDays: [-7, -1, 0], overdueEveryDays: 7 };
  const schema = JSON.parse(readFileSync("specs/021-commitments-and-obligations/contracts/reminder-schedule.schema.json", "utf8"));
  const schemaAccepts = (value: unknown): boolean => new Ajv2020({ strict: false }).compile(schema)(value) === true;

  it("fr_013 the key is commitment.reminders and the default value is accepted", () => {
    expect(COMMITMENT_REMINDERS_KEY).toBe("commitment.reminders");
    expect(checkCommitmentReminders(DEFAULT)).toEqual({ kind: "complete" });
  });

  // One table of values; the validator and the contract's schema must give the same answer for each of them.
  const CASES: Array<[string, unknown, boolean]> = [
    ["the default", DEFAULT, true],
    ["no offsets and no overdue reminders", { offsetsDays: [], overdueEveryDays: null }, true],
    ["ten offsets", { offsetsDays: [-60, -50, -40, -30, -20, -10, -5, -3, -1, 0], overdueEveryDays: 28 }, true],
    ["eleven offsets", { offsetsDays: [-60, -50, -40, -30, -20, -10, -5, -3, -2, -1, 0], overdueEveryDays: 1 }, false],
    ["an offset after the due date", { offsetsDays: [1], overdueEveryDays: 7 }, false],
    ["an offset more than 60 days before", { offsetsDays: [-61], overdueEveryDays: 7 }, false],
    ["a repeated offset", { offsetsDays: [-1, -1], overdueEveryDays: 7 }, false],
    ["a fraction as an offset", { offsetsDays: [-1.5], overdueEveryDays: 7 }, false],
    ["an overdue interval of 0", { offsetsDays: [0], overdueEveryDays: 0 }, false],
    ["an overdue interval of 29", { offsetsDays: [0], overdueEveryDays: 29 }, false],
    ["an overdue interval as text", { offsetsDays: [0], overdueEveryDays: "7" }, false],
    ["a missing overdue interval", { offsetsDays: [0] }, false],
    ["a missing offsets list", { overdueEveryDays: 7 }, false],
    ["an extra property", { ...DEFAULT, channel: "email" }, false],
    ["a list instead of an object", [-7, -1, 0], false],
    ["text", "weekly", false],
    ["null", null, false],
  ];

  it.each(CASES)("fr_013 %s", (_name, value, accepted) => {
    expect(checkCommitmentReminders(value).kind === "complete").toBe(accepted);
    expect(schemaAccepts(value)).toBe(accepted);
  });

  it("fr_013 a refusal names the property at fault", () => {
    expect(checkCommitmentReminders({ offsetsDays: [1], overdueEveryDays: 7 })).toMatchObject({ kind: "invalid", field: "offsetsDays" });
    expect(checkCommitmentReminders({ offsetsDays: [0], overdueEveryDays: 0 })).toMatchObject({ kind: "invalid", field: "overdueEveryDays" });
  });

  describe("the setting-change decision (FS-ADM-01)", () => {
    const ADMIN_GROUPS = [GROUP.administrators, GROUP.engagers, GROUP.networkTeam, GROUP.networkGeneral];
    function decide(value: unknown, groups: readonly string[] = ADMIN_GROUPS) {
      const current = checkSettings(validSettingRows());
      return decideSettingsChange(accessOf(groups, current, ME), groups, current, COMMITMENT_REMINDERS_KEY, value, "normal");
    }

    it("fr_013 a hub administrator may set a valid schedule", () => {
      expect(decide(DEFAULT)).toEqual({ allowed: true, receipt: "action" });
    });

    it("fr_013 an invalid schedule is refused as incomplete naming the key, and every other user is refused", () => {
      expect(decide({ offsetsDays: [1], overdueEveryDays: 7 })).toEqual({ allowed: false, reason: "incomplete", field: COMMITMENT_REMINDERS_KEY });
      expect(decide(DEFAULT, [GROUP.engagers, GROUP.networkTeam, GROUP.networkGeneral])).toMatchObject({ allowed: false, reason: "action_not_allowed" });
    });
  });
});

describe("TS-03 part D: the five commitment read doors are in the probe's door list", () => {
  it("fr_027 commitment-list, -board, -one, -summary and -removed are listed once each", () => {
    for (const door of ["commitment-list", "commitment-board", "commitment-one", "commitment-summary", "commitment-removed"]) {
      expect(RECORD_DOORS.filter((listed) => listed === door), door).toHaveLength(1);
    }
  });
});
