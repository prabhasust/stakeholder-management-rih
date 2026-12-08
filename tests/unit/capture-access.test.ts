// Who may use capture, the scope and level a capture record takes, and the owner-only rule (TS-25; FR-040, FR-041,
// FR-042, FS-ACC-01 to FS-ACC-03, NFR-SEC-D03; data-model §8; CR-F018-02).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ListQuery } from "../../connectors/record-store/port";
import {
  accessOf, checkSettings, decideAction, ROLE_RIGHTS, type RecordFacts, type RoleId, type Sensitivity, type TeamScope, type UserAccess,
} from "../../packages/access-model";
import { createAccessRequest, type AccessControlledRecordsDependencies } from "../../services/bff/src/access/access-request";
import { captureAccessOf, mayAddNotes, mayUseCapture } from "../../services/bff/src/capture/capture-access";
import {
  ownItem, ownItems, ownOptInDecision, ownRateRecords, ownReadPoint, ownWaitingAttachments,
} from "../../services/bff/src/capture/capture-records";
import { GROUP, validSettingRows } from "../support/access-settings-fixtures";
import { captureCase } from "../support/capture-answer-key";
import { accessOfSeeded } from "../support/register-writes";

const ME = "00000000-0000-4000-8000-000000000001";
const SOMEONE_ELSE = "00000000-0000-4000-8000-000000000002";
const BOTH: Partial<Record<TeamScope, Sensitivity>> = { network: "restricted", "retail-facing": "sensitive" };
const NETWORK: Partial<Record<TeamScope, Sensitivity>> = { network: "general" };

function userWith(role: RoleId, clearance: Partial<Record<TeamScope, Sensitivity>>, holdsColumnProfile = true): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes: Object.keys(clearance) as TeamScope[], clearance, holdsColumnProfile,
    hubWideClearance: "restricted", hiddenFields: [],
  };
}

describe("TS-25 the capture right (CR-F018-02 part B)", () => {
  it.each(["engager", "relationship_owner", "se_lead", "data_steward"] as const)("fr_040 %s with a team scope may use capture, and without one may not", (role) => {
    expect(mayUseCapture(userWith(role, NETWORK))).toBe(true);
    expect(mayUseCapture(userWith(role, {}))).toBe(false);
  });

  it.each(["executive", "approver", "compliance_reviewer", "hub_administrator", "support_admin"] as const)("fr_040 %s may not, even with both team scopes", (role) => {
    expect(mayUseCapture(userWith(role, BOTH))).toBe(false);
  });

  it("fr_042 notes need the capture right and the column profile", () => {
    expect(mayAddNotes(userWith("engager", NETWORK, true))).toBe(true);
    expect(mayAddNotes(userWith("data_steward", NETWORK, false))).toBe(false);
    expect(mayAddNotes(userWith("executive", NETWORK, true))).toBe(false);
  });
});

describe("TS-25 the scope and level of a capture record (data-model §8)", () => {
  it("fr_041 one team scope gives that scope and the user's level in it", () => {
    expect(captureAccessOf(userWith("engager", { "retail-facing": "sensitive" }))).toEqual({ scope: "retail-facing", sensitivity: "sensitive" });
  });

  it.each([
    [{ network: "restricted", "retail-facing": "sensitive" }, "sensitive"],
    [{ network: "general", "retail-facing": "restricted" }, "general"],
  ] as const)("story_3_sc_17 two scopes cleared %o give the combined scope and the lower level", (clearance, lowest) => {
    expect(captureAccessOf(userWith("se_lead", clearance))).toEqual({ scope: "network-and-retail-facing", sensitivity: lowest });
  });

  it("fr_040 a user with no team scope has no capture access to give", () => {
    expect(() => captureAccessOf(userWith("engager", {}))).toThrow("team scope");
  });

  // Seeded case: green once the pack writes the capture answer key (T020).
  it("story_3 CAP-C30 a seeded two-scope user's records take the scope and level the answer key gives", () => {
    const expected = captureCase("CAP-C30-two-scopes-different-levels").users.filter((user) => user.itemExpected);
    expect(expected.length).toBeGreaterThan(0);
    for (const user of expected) {
      expect(captureAccessOf(accessOfSeeded(user.userId))).toEqual({ scope: user.itemScope, sensitivity: user.itemSensitivity });
    }
  });
});

describe("TS-25 the owner-only rule of the access model (CR-F018-02 part A)", () => {
  const CAPTURE_STORE_TABLES = ["srih_captureitem", "srih_calendaroptin", "srih_calendarreadpoint", "srih_capturerate", "srih_waitingattachment"];
  const factsOf = (table: string, owner: string | undefined, scope: RecordFacts["scope"] = "network"): RecordFacts =>
    ({ table, kindClass: "business", scope, sensitivity: "general", hasParent: false, isLink: false, owner });
  const EVERY_ROLE = Object.keys(ROLE_RIGHTS) as RoleId[];

  it.each(CAPTURE_STORE_TABLES)("fs_acc_01 %s of another user is not found for every role and action", (table) => {
    for (const role of EVERY_ROLE) {
      for (const action of ["view", "edit", "delete", "create", "export"] as const) {
        const decision = decideAction(userWith(role, BOTH), action, factsOf(table, SOMEONE_ELSE));
        expect(decision.allowed === false && decision.reason, `${role} ${action}`).toBe("not_found");
      }
    }
  });

  it("fs_acc_03 is decided before scope and level, and a row with no owner is nobody's", () => {
    const outOfScope = decideAction(userWith("engager", NETWORK), "view", factsOf("srih_captureitem", SOMEONE_ELSE, "retail-facing"));
    expect(outOfScope.allowed === false && outOfScope.reason).toBe("not_found");
    const unowned = decideAction(userWith("engager", NETWORK), "view", factsOf("srih_captureitem", undefined));
    expect(unowned.allowed === false && unowned.reason).toBe("not_found");
  });

  it("fr_041 only narrows: the owner is still judged by scope and role", () => {
    expect(decideAction(userWith("engager", NETWORK), "view", factsOf("srih_captureitem", ME)).allowed).toBe(true);
    expect(decideAction(userWith("engager", NETWORK), "view", factsOf("srih_captureitem", ME, "retail-facing")).allowed).toBe(false);
    expect(decideAction(userWith("hub_administrator", NETWORK), "view", factsOf("srih_captureitem", ME)).allowed).toBe(false);
  });
});

describe("TS-25 every capture read asks for the caller's own rows (FR-041)", () => {
  /** An access request whose store only writes down what it is asked, and holds no row. */
  function recordingRequest() {
    const asked: Array<{ table: string; query: ListQuery }> = [];
    const store = {
      listRecords: async (table: string, query: ListQuery) => {
        asked.push({ table, query });
        return { status: "success", operation: "listRecords", value: { records: [] }, durationMilliseconds: 0, retryCount: 0 };
      },
    };
    const dependencies = {
      gateway: { forUser: () => store },
      settingsReader: { read: async () => checkSettings(validSettingRows()) },
      diagnostics: { record: () => undefined },
    } as unknown as AccessControlledRecordsDependencies;
    const tokenGroups = [GROUP.engagers, GROUP.networkTeam, GROUP.networkGeneral];
    const request = createAccessRequest(dependencies, { objectId: ME, tokenGroups, requestId: "capture-reads", signedInUser: { reference: ME, token: "test-only-unused" } });
    return { request, asked };
  }

  it("uses settings the access model accepts", () => {
    const read = checkSettings(validSettingRows());
    expect(read.kind).toBe("complete");
    expect(accessOf([GROUP.engagers, GROUP.networkTeam, GROUP.networkGeneral], read, ME).roles).toEqual(["engager"]);
  });

  it.each([
    ["ownItems", "capture-item", ownItems],
    ["ownOptInDecision", "calendar-opt-in", ownOptInDecision],
    ["ownReadPoint", "calendar-read-point", ownReadPoint],
    ["ownRateRecords", "capture-rate", ownRateRecords],
    ["ownWaitingAttachments", "waiting-attachment", ownWaitingAttachments],
  ] as const)("fr_041 %s asks the %s table with user eq me", async (_name, table, readOwn) => {
    const { request, asked } = recordingRequest();
    await readOwn(request);
    expect(asked.map((call) => [call.table, call.query.where?.user])).toEqual([[table, ME]]);
  });

  it("fr_041 a caller cannot ask for another user's rows", async () => {
    const { request, asked } = recordingRequest();
    await ownItems(request, { where: { user: SOMEONE_ELSE, status: "new" } });
    expect(asked[0].query.where).toEqual({ user: ME, status: "new" });
  });

  it("fr_041 ownItem asks for the id and the user together, and answers not_found when there is none", async () => {
    const { request, asked } = recordingRequest();
    const result = await ownItem(request, SOMEONE_ELSE);
    expect(asked[0].query.where).toEqual({ id: SOMEONE_ELSE, user: ME });
    expect(result.status === "failure" && result.error.category).toBe("not_found");
  });
});

describe("TS-25 no capture file names a role (CR-F018-02 part B)", () => {
  const FOLDER = "services/bff/src/capture";

  it("fr_040 the capture right comes from the role rights, never from a role name", () => {
    expect(existsSync(FOLDER)).toBe(true);
    const roleNames = new RegExp(`\\b(${Object.keys(ROLE_RIGHTS).join("|")})\\b`);
    const naming = readdirSync(FOLDER, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts"))
      .filter((file) => roleNames.test(readFileSync(join(FOLDER, file), "utf8")));
    expect(naming).toEqual([]);
  });
});
