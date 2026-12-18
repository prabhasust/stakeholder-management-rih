// F-034 T027 (T-ASET-09; FR-009, FR-012, FR-013, spec edge case "unknown key or wrong kind"; data-model section 3): how stored
// setting rows become the replies of `listAdminSettings` and `readSetting`, and the one diagnostic a row that cannot be read
// causes. Pure: no system is started. Written before the module exists (T028). Synthetic data only.
import { describe, expect, it } from "vitest";
import { ACCESS_SETTING_KEYS } from "../../packages/access-model";
import { SETTING_DEFINITIONS } from "../../packages/settings-catalogue";
import { settingUnreadableLine, settingViewsOf, type StoredSettingRow } from "../../services/bff/src/admin/settings-view";

const row = (key: string, value: string, version = "3"): StoredSettingRow => ({ key, value, version });
const view = (rows: StoredSettingRow[]) => settingViewsOf(rows);

describe("a defined key", () => {
  it("fr_009 is readable with its value and version when its text reads for its kind", () => {
    const { views } = view([row("stale.days", "60", "7")]);
    expect(views.find((entry) => entry.key === "stale.days")).toMatchObject({ state: "readable", value: 60, version: "7", kind: "days", unit: "days", fsDefault: 60, change: "here" });
  });

  it("t_aset_09 with no row is cannot-be-read, with no value and no version, and is reported as no_row", () => {
    const { views, unreadable } = view([]);
    const entry = views.find((candidate) => candidate.key === "stale.days")!;
    expect(entry.state).toBe("cannot-be-read");
    expect("value" in entry).toBe(false);
    expect(unreadable).toContainEqual({ key: "stale.days", reason: "no_row" });
  });

  it("t_aset_09 with text that does not read is cannot-be-read and the text is in no reply and no report", () => {
    const { views, unreadable } = view([row("stale.days", "secret-looking-text")]);
    expect(JSON.stringify(views)).not.toContain("secret-looking-text");
    expect(unreadable).toContainEqual({ key: "stale.days", reason: "not_readable" });
    expect(JSON.stringify(unreadable)).not.toContain("secret-looking-text");
  });

  it("fr_013 a read-only key is shown with its reason and no way to change it", () => {
    const { views } = view([row("ai.enabled", "true")]);
    expect(views.find((entry) => entry.key === "ai.enabled")).toMatchObject({ change: "read-only", readOnlyReason: "Changed only through the AI controls (F-019)", value: true });
  });
});

describe("a row that is not a definition", () => {
  it("t_aset_09 with no definition is key and state only, and is reported as no_definition", () => {
    const { views, unreadable } = view([row("zz.unknown", "123")]);
    expect(views).toContainEqual({ key: "zz.unknown", state: "cannot-be-read" });
    expect(unreadable).toContainEqual({ key: "zz.unknown", reason: "no_definition" });
  });

  it("fr_013 an access setting is never listed or reported, whatever its text", () => {
    const { views, unreadable } = view(ACCESS_SETTING_KEYS.map((key) => row(key, "not-json")));
    expect(views.map((entry) => entry.key)).not.toEqual(expect.arrayContaining([...ACCESS_SETTING_KEYS]));
    for (const key of ACCESS_SETTING_KEYS) {
      expect(views.some((entry) => entry.key === key)).toBe(false);
      expect(unreadable.some((entry) => entry.key === key)).toBe(false);
    }
  });

  it("fr_009 a setting that another feature changes on its own screen is left out, not shown as unreadable", () => {
    const { views } = view([row("interaction.types", "[]"), row("risks.matrix", "{}"), row("relationships.staleThing", "x")]);
    expect(views.some((entry) => entry.key === "interaction.types" || entry.key === "risks.matrix")).toBe(false);
  });

  it("fr_012 every definition is listed once, in catalogue order, even with no rows, except the two scales the migration archives", () => {
    const { views, unreadable } = view([]);
    const scales = ["statusRating.scale", "sentiment.scale"];
    expect(views.map((entry) => entry.key)).toEqual(SETTING_DEFINITIONS.map((definition) => definition.key).filter((key) => !scales.includes(key)));
    expect(unreadable.some((entry) => scales.includes(entry.key))).toBe(false);
    expect(views.length).toBeLessThanOrEqual(200);
  });
});

describe("the diagnostic", () => {
  it("t_aset_09 holds the diagnostic name, the key, the reason and the request id, and nothing else", () => {
    const line = JSON.parse(settingUnreadableLine({ key: "stale.days", reason: "not_readable" }, "req-1"));
    expect(line).toEqual({ diagnostic: "setting_unreadable", key: "stale.days", reason: "not_readable", requestId: "req-1" });
  });

  it("t_aset_09 a key or request id that is not plain text is written as invalid, so no free text gets in", () => {
    const line = JSON.parse(settingUnreadableLine({ key: "a key with spaces and a value=12", reason: "no_row" }, "bad id!"));
    expect(line).toEqual({ diagnostic: "setting_unreadable", key: "invalid", reason: "no_row", requestId: "invalid" });
  });
});
