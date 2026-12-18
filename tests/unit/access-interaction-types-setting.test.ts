// T004 (TS-23 validator part; FR-026, FR-027; CR-F016-02 parts D and E). Written first: it fails until T008 builds
// the `interaction.types` validator in F-006's setting-change door, and `associate` and `disassociate` in
// AccessControlledRecords. Part E: a value with a duplicate code, a used code removed, a name over 60 characters or
// 41 types is refused, and only the hub administrator may change it. Part D: `associate` and `disassociate` are
// decided as `edit` on the interaction, and the change is logged before the store is asked.
import { describe, expect, it } from "vitest";
import * as accessModel from "../../packages/access-model";
import { accessOf, checkSettings, decideSettingsChange } from "../../packages/access-model";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { AccessWorld, accessCallerFor } from "../support/access-world";
import { GROUP, validSettingRows } from "../support/access-settings-fixtures";
import { createAccessControlledRecords } from "../../services/bff/src/access/access-controlled-records";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";

// The six default types of the seeded setting value (data-model §1.5), by code.
const DEFAULTS = ["meeting", "email", "call", "briefing", "workshop", "informal"].map((code) => ({
  code, name: code[0].toUpperCase() + code.slice(1), internalOnly: false, active: true,
}));

// ASSUMPTION (T004): the validator is a pure function beside `decideSettingsChange`, exported from the access-model
// package as `checkInteractionTypes(value, codesInUse)`. It answers `{ kind: "complete" }` or
// `{ kind: "invalid", problem, field }`, where `problem` is the rule broken. T008 builds it and reads the codes in use
// from the store as the user before the decision.
type TypesCheck = { kind: "complete" } | { kind: "invalid"; problem: string; field?: string };
const checkInteractionTypes = (accessModel as unknown as { checkInteractionTypes?: (value: unknown, codesInUse: readonly string[]) => TypesCheck }).checkInteractionTypes;
function validate(value: unknown, codesInUse: readonly string[] = []): TypesCheck {
  if (!checkInteractionTypes) throw new Error("packages/access-model exports no checkInteractionTypes (T008)");
  return checkInteractionTypes(value, codesInUse);
}

describe("TS-23 the interaction.types validator (CR-F016-02 E)", () => {
  it("fr_026 the six defaults are a valid value", () => {
    expect(validate(DEFAULTS)).toEqual({ kind: "complete" });
  });

  it("fr_026 a type added, one retired and one internal only are valid", () => {
    const value = [...DEFAULTS, { code: "site-visit", name: "Site visit", internalOnly: false, active: true },
      { code: "fax", name: "Fax", internalOnly: false, active: false }, { code: "team-debrief", name: "Team debrief", internalOnly: true, active: true }];
    expect(validate(value, ["meeting", "fax"])).toEqual({ kind: "complete" });
  });

  it("fr_026 a duplicate code is refused", () => {
    const value = [...DEFAULTS, { code: "meeting", name: "Meeting again", internalOnly: false, active: true }];
    expect(validate(value)).toMatchObject({ kind: "invalid", problem: "duplicate_code" });
  });

  it("fr_026 a code that is in use and was removed from the list is refused", () => {
    expect(validate(DEFAULTS.filter((type) => type.code !== "call"), ["meeting", "call"])).toMatchObject({ kind: "invalid", problem: "used_code_removed" });
  });

  it("fr_026 a used code made inactive is not removed: retiring is allowed", () => {
    expect(validate(DEFAULTS.map((type) => (type.code === "call" ? { ...type, active: false } : type)), ["call"])).toEqual({ kind: "complete" });
  });

  it("fr_026 a name over 60 characters is refused; exactly 60 is accepted", () => {
    expect(validate([{ ...DEFAULTS[0], name: "x".repeat(61) }])).toMatchObject({ kind: "invalid", problem: "name_too_long" });
    expect(validate([{ ...DEFAULTS[0], name: "x".repeat(60) }])).toEqual({ kind: "complete" });
  });

  it("fr_026 41 types are refused; 40 are accepted", () => {
    const types = (count: number) => Array.from({ length: count }, (_, index) => ({ code: `type-${index}`, name: `Type ${index}`, internalOnly: false, active: true }));
    expect(validate(types(41))).toMatchObject({ kind: "invalid", problem: "too_many_types" });
    expect(validate(types(40))).toEqual({ kind: "complete" });
  });

  it("fr_026 a code outside the pattern, a missing member or an extra member is refused", () => {
    for (const bad of [{ ...DEFAULTS[0], code: "Meeting" }, { code: "x", name: "X", active: true }, { ...DEFAULTS[0], colour: "red" }]) {
      expect(validate([bad]), JSON.stringify(bad)).toMatchObject({ kind: "invalid" });
    }
    expect(validate("meeting")).toMatchObject({ kind: "invalid" });
  });
});

describe("TS-23 only the hub administrator may change the setting", () => {
  const ME = "00000000-0000-4000-8000-00000000d001";
  const current = checkSettings(validSettingRows());
  const change = (groups: readonly string[]) =>
    decideSettingsChange(accessOf(groups, current, ME), groups, current, "interaction.types", DEFAULTS, "normal");

  it("fr_026 a hub administrator is allowed", () => {
    expect(change([GROUP.administrators])).toEqual({ allowed: true, receipt: "action" });
  });

  it("fr_026 every other role is refused with receipt action", () => {
    for (const groups of [[GROUP.engagers, GROUP.networkTeam, GROUP.networkGeneral], [GROUP.leads, GROUP.networkTeam, GROUP.networkGeneral], [GROUP.reviewers]]) {
      expect(change(groups), groups.join(",")).toMatchObject({ allowed: false, reason: "action_not_allowed", receipt: "action" });
    }
  });
});

describe("TS-23 associate and disassociate are decided as edit and logged first (CR-F016-02 D)", () => {
  /** AccessControlledRecords over the access world's store, watching when the store is asked to change a topic. */
  function watching() {
    const world = new AccessWorld();
    const base = world.store.port();
    const asked: Array<{ call: string; entriesLoggedBefore: number }> = [];
    const note = (call: string) => asked.push({ call, entriesLoggedBefore: world.log.entries.length });
    const port = {
      ...base,
      associate: async (...args: Parameters<typeof base.associate>) => { note("associate"); return base.associate(...args); },
      disassociate: async () => { note("disassociate"); return { status: "success" as const, operation: "disassociate", value: {}, durationMilliseconds: 0, retryCount: 0 }; },
    };
    const records = createAccessControlledRecords({
      gateway: createRecordsGateway(port as never), settingsReader: createAccessSettingsReader(), accessLog: world.accessLog,
      sendEvents: async () => undefined, diagnostics: createAccessDiagnostics(() => undefined),
    });
    return { world, asked, records };
  }

  const userWithRole = (role: string) => {
    const user = seededUsers().find((candidate) => candidate.roles.length === 1 && candidate.roles[0] === role && candidate.scopes.includes("network"));
    if (!user) throw new Error(`The seeded users hold no ${role} with the network scope.`);
    return user;
  };
  type Changing = { associate(...args: unknown[]): Promise<{ status: string }>; disassociate(...args: unknown[]): Promise<{ status: string }> };

  for (const operation of ["associate", "disassociate"] as const) {
    it(`fr_027 ${operation}: the owner of an interaction is allowed, and the change is logged before the store call`, async () => {
      const { world, asked, records } = watching();
      const owner = userWithRole("engager");
      const id = world.store.put("interaction", { scope: "network", sensitivity: "general", responsiblePerson: owner.hubUserId, status: "draft" });
      const access = records.forCaller(accessCallerFor(owner)) as unknown as Changing;
      expect(typeof access[operation], `AccessControlledRecords.${operation} exists`).toBe("function");
      const result = await access[operation]("interaction", id, "topics", "00000000-0000-4000-8000-00000000f001");
      expect(result.status).toBe("success");
      expect(asked).toEqual([{ call: operation, entriesLoggedBefore: 1 }]);
    });

    it(`fr_027 ${operation}: a role without the right to edit is refused, logged, and the store is never asked`, async () => {
      const { world, asked, records } = watching();
      const executive = userWithRole("executive");
      const id = world.store.put("interaction", { scope: "network", sensitivity: "general", responsiblePerson: executive.hubUserId, status: "confirmed" });
      const access = records.forCaller(accessCallerFor(executive)) as unknown as Changing;
      expect(typeof access[operation], `AccessControlledRecords.${operation} exists`).toBe("function");
      const result = await access[operation]("interaction", id, "topics", "00000000-0000-4000-8000-00000000f001");
      expect(result.status).toBe("failure");
      expect(asked).toEqual([]);
      expect(world.log.entries.some((entry) => entry.outcome === "refused")).toBe(true);
    });
  }
});
