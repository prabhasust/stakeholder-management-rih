// F-045 T013 (T-SET-01; FR-001, FR-005, FR-013; data-model.md section 6; DEC-F045-06): the five watch settings are defined in F-034's
// catalogue, fit its definition schema, refuse a value outside their limits, and read through a typed reader that treats a missing
// or unreadable setting as "not set", so the job stores nothing (fail closed).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { checkedSettingValue, definitionOf, SETTING_DEFINITIONS, type SettingDefinition } from "../../../packages/settings-catalogue";
import { POLICY_WATCH_SETTING_KEYS, readPolicyWatchSettings } from "../../../services/background/src/jobs/policy-watch-settings";

const FIRST_DATA_STEWARD = "0e5a1000-0000-5000-8000-3857451c9da2";

const EXPECTED: Record<string, Partial<SettingDefinition>> = {
  "policyWatch.readIntervalDays": { kind: "days", limits: { min: 1, max: 7 }, fsDefault: 1 },
  "policyWatch.approvedSources": {
    kind: "list", limits: { minItems: 0, maxItems: 2, itemKind: "text", itemMin: 1, itemMax: 50, allowed: ["SYS-013-feeds-mock", "SYS-023-portal-mock"] },
    fsDefault: ["SYS-013-feeds-mock", "SYS-023-portal-mock"],
  },
  "policyWatch.itemScope": { kind: "channel", limits: { allowed: ["network", "retail-facing", "network-and-retail-facing", "hub-wide"] }, fsDefault: "network" },
  "policyWatch.itemSensitivity": { kind: "channel", limits: { allowed: ["general", "sensitive", "restricted"] }, fsDefault: "general" },
  "policyWatch.itemResponsiblePerson": { kind: "fixed-text", limits: { maxLength: 36 }, fsDefault: FIRST_DATA_STEWARD },
};

const definitionSchema = JSON.parse(readFileSync("specs/034-administration/contracts/setting-definition.schema.json", "utf8"));
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const fitsSchema = ajv.compile(definitionSchema);

describe("T-SET-01 the five definitions (fr_013, fr_005)", () => {
  it("fr_013 lists the five keys, in the catalogue, once each, owned by F-045 and changeable here", () => {
    expect(POLICY_WATCH_SETTING_KEYS).toHaveLength(5);
    for (const key of POLICY_WATCH_SETTING_KEYS) {
      expect(SETTING_DEFINITIONS.filter((definition) => definition.key === key), key).toHaveLength(1);
      expect(definitionOf(key)).toMatchObject({ ownedBy: "F-045", change: "here" });
    }
  });

  it.each(Object.entries(EXPECTED))("fr_013 %s has its kind, limits and default from the data model", (key, expected) => {
    expect(definitionOf(key)).toMatchObject(expected);
  });

  it.each(POLICY_WATCH_SETTING_KEYS)("fr_013 %s validates against setting-definition.schema.json", (key) => {
    expect(fitsSchema(definitionOf(key)), JSON.stringify(fitsSchema.errors)).toBe(true);
  });
});

describe("T-SET-01 the limits refuse a value outside them (fr_001, fr_013)", () => {
  const interval = definitionOf("policyWatch.readIntervalDays") as SettingDefinition;

  it("fr_001 accepts 1 to 7 days and refuses 0 and 8, and a value that is not a whole number", () => {
    for (const days of [1, 4, 7]) expect(checkedSettingValue(interval, days).ok, String(days)).toBe(true);
    for (const days of [0, 8, 1.5, "2", null]) expect(checkedSettingValue(interval, days).ok, String(days)).toBe(false);
  });

  it("fr_013 accepts none, one or both listed sources and refuses three", () => {
    const sources = definitionOf("policyWatch.approvedSources") as SettingDefinition;
    expect(checkedSettingValue(sources, []).ok).toBe(true);
    expect(checkedSettingValue(sources, ["SYS-013-feeds-mock"]).ok).toBe(true);
    expect(checkedSettingValue(sources, ["SYS-013-feeds-mock", "SYS-023-portal-mock"]).ok).toBe(true);
    expect(checkedSettingValue(sources, ["SYS-013-feeds-mock", "SYS-023-portal-mock", "SYS-099-other"]).ok).toBe(false);
  });

  it("fr_005 the scope and sensitivity refuse a value that is not one of the allowed levels", () => {
    expect(checkedSettingValue(definitionOf("policyWatch.itemScope") as SettingDefinition, "everyone").ok).toBe(false);
    expect(checkedSettingValue(definitionOf("policyWatch.itemScope") as SettingDefinition, "hub-wide").ok).toBe(true);
    expect(checkedSettingValue(definitionOf("policyWatch.itemSensitivity") as SettingDefinition, "secret").ok).toBe(false);
    expect(checkedSettingValue(definitionOf("policyWatch.itemSensitivity") as SettingDefinition, "restricted").ok).toBe(true);
  });

  it("fr_005 the responsible person is text of at most 36 characters", () => {
    const person = definitionOf("policyWatch.itemResponsiblePerson") as SettingDefinition;
    expect(checkedSettingValue(person, FIRST_DATA_STEWARD).ok).toBe(true);
    expect(checkedSettingValue(person, `${FIRST_DATA_STEWARD}-extra`).ok).toBe(false);
    expect(checkedSettingValue(person, "").ok).toBe(false);
  });
});

/** The stored text of each setting, as F-034 keeps it (a number as digits, text as it is, a list as JSON). */
const STORED: Record<string, string> = {
  "policyWatch.readIntervalDays": "1",
  "policyWatch.approvedSources": JSON.stringify(["SYS-013-feeds-mock", "SYS-023-portal-mock"]),
  "policyWatch.itemScope": "network",
  "policyWatch.itemSensitivity": "general",
  "policyWatch.itemResponsiblePerson": FIRST_DATA_STEWARD,
};
const readerOf = (stored: Record<string, string | undefined>) => (key: string) => Promise.resolve(stored[key]);

describe("T-SET-01 the typed reader (fr_001, fr_013, fr_005)", () => {
  it("fr_001 reads the five values when all are set", async () => {
    expect(await readPolicyWatchSettings(readerOf(STORED))).toEqual({
      status: "ready", readIntervalDays: 1, approvedSources: ["SYS-013-feeds-mock", "SYS-023-portal-mock"], itemScope: "network",
      itemSensitivity: "general", itemResponsiblePerson: FIRST_DATA_STEWARD,
    });
  });

  it("fr_013 reads an empty approved list as ready with no sources", async () => {
    const read = await readPolicyWatchSettings(readerOf({ ...STORED, "policyWatch.approvedSources": "[]" }));
    expect(read).toMatchObject({ status: "ready", approvedSources: [] });
  });

  it.each(POLICY_WATCH_SETTING_KEYS)("fr_005 %s missing reads as not set, naming only that key", async (key) => {
    const read = await readPolicyWatchSettings(readerOf({ ...STORED, [key]: undefined }));
    expect(read).toEqual({ status: "not_set", missing: [key] });
  });

  it.each([
    ["policyWatch.readIntervalDays", "0"], ["policyWatch.readIntervalDays", "eight"], ["policyWatch.approvedSources", "not json"],
    ["policyWatch.itemScope", "everyone"], ["policyWatch.itemSensitivity", "secret"], ["policyWatch.itemResponsiblePerson", ""],
  ])("fr_005 %s stored as %j is unreadable and reads as not set", async (key, text) => {
    const read = await readPolicyWatchSettings(readerOf({ ...STORED, [key]: text }));
    expect(read).toEqual({ status: "not_set", missing: [key] });
  });

  it("fr_005 reports every missing key at once, never a partial value", async () => {
    const read = await readPolicyWatchSettings(readerOf({}));
    expect(read).toEqual({ status: "not_set", missing: [...POLICY_WATCH_SETTING_KEYS] });
  });
});
