// F-034 T027 (T-ASET-04, T-ASET-08, T-ASET-09, T-ALOG-05 limits; FR-009, FR-010, FR-012, FR-013, NFR-DAT-08;
// data-model sections 3 and 4): the settings catalogue as a package. Each definition is complete for its kind, an access
// key is never defined, every value in the answer key's `refusedValues` is refused, and what is stored reads back.
// Written before the package exists (T028). Synthetic data only.
import { describe, expect, it } from "vitest";
import { ACCESS_SETTING_KEYS } from "../../packages/access-model";
import {
  checkedSettingValue, definitionOf, readStoredSetting, registerSettingDefinition, SETTING_DEFINITIONS, storedTextOf,
  type SettingDefinition,
} from "../../packages/settings-catalogue";
import { adminKey } from "../support/admin-doors";

const changeable = () => SETTING_DEFINITIONS.filter((definition) => definition.change === "here");

describe("every definition is complete for its kind (schema setting-definition.schema.json)", () => {
  it("fr_009 keys are unique, well formed, and each definition has what its kind needs", () => {
    const keys = SETTING_DEFINITIONS.map((definition) => definition.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const definition of SETTING_DEFINITIONS) {
      expect(definition.key).toMatch(/^[a-z][a-zA-Z0-9.]*$/);
      expect(definition.name.length).toBeGreaterThan(0);
      expect(definition.description.length).toBeGreaterThan(0);
      expect(definition.ownedBy).toMatch(/^F-[0-9]{3}$/);
      if (definition.change === "read-only") expect(definition.readOnlyReason, definition.key).toBeTruthy();
      if (["days", "months", "minutes", "percentage", "whole-number"].includes(definition.kind)) expect(definition.limits, definition.key).toMatchObject({ min: expect.any(Number), max: expect.any(Number) });
      if (definition.kind === "channel") expect(definition.limits.allowed, definition.key).toBeTruthy();
      if (definition.kind === "list") expect(definition.limits, definition.key).toMatchObject({ minItems: expect.any(Number), maxItems: expect.any(Number), itemKind: expect.any(String) });
      if (definition.kind === "fixed-text") expect(definition.limits.maxLength, definition.key).toBeGreaterThan(0);
    }
  });

  it("fr_013 no access key is defined, and one cannot be added", () => {
    const keys = new Set(SETTING_DEFINITIONS.map((definition) => definition.key));
    for (const accessKey of ACCESS_SETTING_KEYS) expect(keys.has(accessKey), accessKey).toBe(false);
    const attempt = { ...SETTING_DEFINITIONS[0], key: ACCESS_SETTING_KEYS[0] } as SettingDefinition;
    expect(() => registerSettingDefinition(attempt)).toThrow(/access/i);
  });

  it("fr_013 the AI switch and the access-tied keys are read only, each with its reason in words", () => {
    expect(definitionOf("ai.enabled")).toMatchObject({ change: "read-only", readOnlyReason: "Changed only through the AI controls (F-019)" });
    expect(definitionOf("sensitivity.levels")).toMatchObject({ change: "read-only", readOnlyReason: "Changed only with the access settings" });
  });

  it("fr_011 the digest and the defaults are there, riskEscalated refuses none, and the Use target stays 100", () => {
    expect(definitionOf("notification.digest.dayAndTime")?.fsDefault).toEqual({ day: "monday", time: "07:00" });
    expect(definitionOf("notification.default.riskEscalated")).toMatchObject({ userMayMute: false, limits: { refused: ["none"] } });
    expect(definitionOf("measure.target.use")?.limits).toMatchObject({ min: 100, max: 100 });
  });
});

describe("T-ASET-04 the refused values", () => {
  /** A refused value is tried as sent and, when it is JSON, as its parsed form too. */
  const forms = (text: string): unknown[] => {
    try { return [text, JSON.parse(text)]; } catch { return [text]; }
  };

  it("fr_010 every refusedValues entry of the key is refused, as text and as parsed", () => {
    for (const entry of adminKey().settings as Array<{ key: string; refusedValues: string[] }>) {
      const definition = definitionOf(entry.key)!;
      expect(definition, entry.key).toBeDefined();
      for (const refused of entry.refusedValues) {
        for (const sent of forms(refused)) expect(checkedSettingValue(definition, sent).ok, `${entry.key} ${refused}`).toBe(false);
      }
    }
  });

  it("fr_010 the start value and the limits themselves are accepted", () => {
    for (const definition of changeable()) expect(checkedSettingValue(definition, definition.fsDefault).ok, definition.key).toBe(true);
    const days = definitionOf("stale.days")!;
    expect(checkedSettingValue(days, 1).ok && checkedSettingValue(days, 365).ok).toBe(true);
    expect(checkedSettingValue(days, 366).ok || checkedSettingValue(days, 0).ok || checkedSettingValue(days, 1.5).ok).toBe(false);
  });

  it("fr_011 a body that names userMayMute is not a value", () => {
    expect(checkedSettingValue(definitionOf("notification.default.riskEscalated")!, { userMayMute: true }).ok).toBe(false);
  });

  it("alog_05 the largest values pass and one more character does not", () => {
    const questions = definitionOf("assistant.suggestedQuestions")!;
    const quotes = (length: number) => '"'.repeat(length);
    const five = Array.from({ length: 5 }, () => quotes(300));
    const accepted = checkedSettingValue(questions, five);
    expect(accepted.ok && accepted.text.length).toBeLessThanOrEqual(4000);
    expect(checkedSettingValue(questions, [...five.slice(1), quotes(301)]).ok).toBe(false);
    const text = definitionOf("measure.target.sixWeekQuestion")!;
    expect(checkedSettingValue(text, quotes(500)).ok).toBe(true);
    expect(checkedSettingValue(text, quotes(501)).ok).toBe(false);
  });
});

describe("what is stored and what is shown", () => {
  it("fr_009 each kind is stored as data-model section 3 says and reads back as the same value", () => {
    const samples: Array<[string, unknown, string]> = [
      ["stale.days", 61, "61"],
      ["notification.default.commitmentDue", "email", "email"],
      ["notification.digest.dayAndTime", { day: "friday", time: "16:30" }, '{"day":"friday","time":"16:30"}'],
      ["measure.target.sixWeekQuestion", "Answered, with sources", "Answered, with sources"],
      ["assistant.suggestedQuestions", ["One?", "Two?"], '["One?","Two?"]'],
    ];
    for (const [key, value, stored] of samples) {
      const definition = definitionOf(key)!;
      const checked = checkedSettingValue(definition, value);
      expect(checked.ok && checked.text, key).toBe(stored);
      expect(readStoredSetting(definition, stored), key).toEqual({ ok: true, value });
    }
  });

  it("fr_009 commitment.reminders is days before the due date, kept in F-021's object form (A-T015-01)", () => {
    const definition = definitionOf("commitment.reminders")!;
    const stored = '{"offsetsDays":[-7,-1,0],"overdueEveryDays":7}';
    expect(readStoredSetting(definition, stored)).toEqual({ ok: true, value: [7, 1, 0] });
    const changed = checkedSettingValue(definition, [14, 3]);
    expect(changed.ok && changed.text).toBe('{"offsetsDays":[-14,-3],"overdueEveryDays":7}');
    expect(checkedSettingValue(definition, [3, 3]).ok).toBe(false);
  });

  it("t_aset_09 text that does not read for its kind is not a value", () => {
    expect(readStoredSetting(definitionOf("stale.days")!, "abc")).toEqual({ ok: false });
    expect(readStoredSetting(definitionOf("notification.default.commitmentDue")!, "fax")).toEqual({ ok: false });
    expect(readStoredSetting(definitionOf("notification.digest.dayAndTime")!, "monday 07:00")).toEqual({ ok: false });
    expect(readStoredSetting(definitionOf("commitment.reminders")!, "[7,1,0]")).toEqual({ ok: false });
  });

  it("fr_012 a definition added later is found and listed, and can be taken away again", () => {
    const kinds: SettingDefinition[] = [
      { key: "test.kind.days", name: "Test days", description: "A test-only definition.", kind: "days", unit: "days", limits: { min: 1, max: 9 }, fsDefault: 3, change: "here", ownedBy: "F-034" },
      { key: "test.kind.onOff", name: "Test switch", description: "A test-only definition.", kind: "on-off", unit: "", limits: {}, fsDefault: true, change: "here", ownedBy: "F-034" },
    ];
    const removers = kinds.map((definition) => registerSettingDefinition(definition));
    expect(SETTING_DEFINITIONS.map((definition) => definition.key)).toEqual(expect.arrayContaining(["test.kind.days", "test.kind.onOff"]));
    expect(definitionOf("test.kind.onOff")).toBeDefined();
    removers.forEach((remove) => remove());
    expect(definitionOf("test.kind.days")).toBeUndefined();
  });
});
