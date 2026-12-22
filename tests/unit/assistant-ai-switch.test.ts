// T028 (US3; FR-018, FR-019; data-model §4; DEC-F019-07): the AI switch is read as the user and fails closed, and
// the AI-enabled field list is exactly A-06's seven capture-item fields.
//   T-CTL-09 `ai.enabled` missing or not a boolean → off, with the payload-free diagnostic `ai_setting_missing`
//   T-CTL-10 (list part) the seven listed fields are on the list; hidden fields and other columns are not
import { describe, expect, it } from "vitest";
import { AI_ENABLED_FIELDS, isAiEnabledField } from "../../services/bff/src/assistant/ai-enabled-fields";
import { aiSettingMissingLine, readAiSwitch, type SettingListStore } from "../../services/bff/src/assistant/ai-switch";

/** A records store that holds these setting rows, or fails every read. */
function storeWith(rows: Array<{ key: string; value: string }> | "failure"): SettingListStore {
  return {
    async listRecords() {
      if (rows === "failure") return { status: "failure", error: { category: "unavailable", retryable: true } };
      return {
        status: "success",
        value: { records: rows.map((row, index) => ({ id: `row-${index}`, version: "1", modifiedOn: "2026-12-06T00:00:00.000Z", ...row })) },
      };
    },
  } as unknown as SettingListStore;
}

describe("T-CTL-09 the AI switch fails closed", () => {
  it("is on only when the row holds the JSON boolean true", async () => {
    expect(await readAiSwitch(storeWith([{ key: "ai.enabled", value: "true" }]))).toMatchObject({ kind: "read", enabled: true, missing: false });
    expect(await readAiSwitch(storeWith([{ key: "ai.enabled", value: "false" }]))).toMatchObject({ kind: "read", enabled: false, missing: false });
  });

  it.each([
    ["no ai.enabled row", [{ key: "access.scopes", value: "[]" }]],
    ["a string value", [{ key: "ai.enabled", value: "\"true\"" }]],
    ["a value that is not JSON", [{ key: "ai.enabled", value: "yes" }]],
    ["the row held twice", [{ key: "ai.enabled", value: "true" }, { key: "ai.enabled", value: "true" }]],
  ])("%s → off, marked missing", async (_name, rows) => {
    expect(await readAiSwitch(storeWith(rows))).toMatchObject({ kind: "read", enabled: false, missing: true });
  });

  it("a store that cannot be read is unavailable, never on", async () => {
    expect(await readAiSwitch(storeWith("failure"))).toEqual({ kind: "unavailable" });
  });

  it("the diagnostic holds the category and the request id, nothing else", () => {
    expect(JSON.parse(aiSettingMissingLine("8f0c6a3e-1d2b-4c5d-9e8f-0a1b2c3d4e5f"))).toEqual({
      diagnostic: "ai_setting_missing", requestId: "8f0c6a3e-1d2b-4c5d-9e8f-0a1b2c3d4e5f",
    });
    expect(JSON.parse(aiSettingMissingLine("not an id with spaces"))).toEqual({ diagnostic: "ai_setting_missing", requestId: "invalid" });
  });
});

describe("T-CTL-10 the AI-enabled field list (DEC-F019-07)", () => {
  // Updated by F-030 (CR-F030-02): one more field, the AI lines of a briefing pack.
  it("holds exactly A-06's seven capture-item fields and F-030's briefing-pack body", () => {
    expect(AI_ENABLED_FIELDS).toEqual([
      { table: "capture-item", column: "summary" }, { table: "capture-item", column: "sentiment" },
      { table: "capture-item", column: "topics" }, { table: "capture-item", column: "people" },
      { table: "capture-item", column: "organisations" }, { table: "capture-item", column: "roles" },
      { table: "capture-item", column: "deadlines" },
      { table: "briefing-pack", column: "body" },
    ]);
  });

  it.each([
    ["interaction", "notes"], ["interaction", "stakeholderViews"], ["assessment", "comment"], ["capture-item", "status"],
  ])("%s/%s is not on the list", (table, column) => {
    expect(isAiEnabledField(table, column)).toBe(false);
  });
});
