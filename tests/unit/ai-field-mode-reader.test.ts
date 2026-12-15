// T004 (TS-09 settings part; FR-015, CR-F015-05): `readAiFieldMode(store, table, column)` is the one reading of an AI field
// mode that F-015's suggestion door and F-016's confirm share, so neither copies F-019's route. It answers what the route
// answers: `suggest` when no row is set (FS-AIG-02), `off` for an off row, and `unavailable` when the store cannot answer,
// so the caller fails closed. F-019's own route tests run unchanged.
import { describe, expect, it } from "vitest";
import { readAiFieldMode } from "../../services/bff/src/assistant/ai-controls-routes";
import type { UserRecordStore } from "../../services/bff/src/records/records-gateway";

/** A store that answers a list of `ai-field-mode` rows, or fails. Only `listRecords` is used by the reader. */
function storeAnswering(answer: { rows: Array<Record<string, unknown>> } | "fails"): UserRecordStore {
  return {
    listRecords: async () => (answer === "fails"
      ? { status: "failure", error: { category: "unavailable" } }
      : { status: "success", value: { records: answer.rows } }),
  } as unknown as UserRecordStore;
}

describe("readAiFieldMode", () => {
  it("answers suggest when no row is set for the field", async () => {
    expect(await readAiFieldMode(storeAnswering({ rows: [] }), "capture-item", "people")).toBe("suggest");
  });

  it("answers off for a field whose row says off", async () => {
    const rows = [{ table: "capture-item", column: "people", mode: "off" }];
    expect(await readAiFieldMode(storeAnswering({ rows }), "capture-item", "people")).toBe("off");
  });

  it("answers suggest for a row that says suggest, and ignores the row of another field", async () => {
    const rows = [
      { table: "capture-item", column: "roles", mode: "off" },
      { table: "capture-item", column: "people", mode: "suggest" },
    ];
    expect(await readAiFieldMode(storeAnswering({ rows }), "capture-item", "people")).toBe("suggest");
  });

  it("answers unavailable when the store fails, so the caller shows nothing and saves nothing wrongly", async () => {
    expect(await readAiFieldMode(storeAnswering("fails"), "capture-item", "people")).toBe("unavailable");
  });

  it("answers unavailable for a field that is not on the AI-enabled list, never suggest (fail closed)", async () => {
    expect(await readAiFieldMode(storeAnswering({ rows: [] }), "capture-item", "notes")).toBe("unavailable");
  });
});
