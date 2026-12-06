// T038 (T-SET-02 unit part; FR-012, FR-028, FR-032; IA-12): the access settings are read as the signed-in user, in
// one list call per request, with no cache. A store failure is `store-unavailable`; a missing row is `unusable`.
import { describe, expect, it } from "vitest";
import { createFailureResult, createSuccessResult } from "../../connectors/shared/result";
import type { ListQuery, StoredRecord } from "../../connectors/record-store/port";
import { ACCESS_SETTING_KEYS } from "../../packages/access-model";
import { createAccessSettingsReader, type SettingsListStore } from "../../services/bff/src/access/access-settings-reader";
import { validSettingRows } from "../support/access-settings-fixtures";

function storedRows(rows: Record<string, unknown>): StoredRecord[] {
  return Object.entries(rows).map(([key, value], index) => ({
    id: `00000000-0000-4000-8000-0000000020${String(index).padStart(2, "0")}`, version: "1", key, value: JSON.stringify(value),
  }));
}

/** A store bound to the signed-in user that answers the setting list from `rows` and records every call. */
function fakeStore(rows: () => StoredRecord[]) {
  const calls: { table: string; query: ListQuery }[] = [];
  const store: SettingsListStore = {
    listRecords: async (table, query) => {
      calls.push({ table, query });
      return createSuccessResult({ operation: "listRecords", value: { records: rows() } });
    },
  };
  return { store, calls };
}

describe("T-SET-02 reading the access settings (IA-12)", () => {
  it("fr_012 one list call on the setting table gives complete settings", async () => {
    const { store, calls } = fakeStore(() => storedRows(validSettingRows()));
    const read = await createAccessSettingsReader().read(store);
    expect(read.kind).toBe("complete");
    expect(calls).toHaveLength(1);
    expect(calls[0].table).toBe("setting");
    expect(calls[0].query.fields).toEqual(["key", "value"]);
  });

  it("fr_012 rows other than the seven keys are not used", async () => {
    const { store } = fakeStore(() => [...storedRows(validSettingRows()), ...storedRows({ "ai.fieldModes": ["x"] })]);
    const read = await createAccessSettingsReader().read(store);
    expect(read.kind).toBe("complete");
    if (read.kind === "complete") expect(Object.keys(read.settings).sort()).toEqual([...ACCESS_SETTING_KEYS].sort());
  });

  it("fr_032 two requests with a change between them see the change: no cache", async () => {
    let rows = validSettingRows();
    const { store, calls } = fakeStore(() => storedRows(rows));
    const reader = createAccessSettingsReader();
    expect((await reader.read(store)).kind).toBe("complete");
    rows = { ...rows };
    delete rows["access.hiddenFields"];
    expect(await reader.read(store)).toEqual({ kind: "unusable", problems: [{ key: "access.hiddenFields", problem: "missing" }] });
    expect(calls).toHaveLength(2);
  });

  it("fr_028 a missing row gives unusable naming it", async () => {
    const rows = validSettingRows();
    delete rows["identity.hubGroupScopes"];
    const { store } = fakeStore(() => storedRows(rows));
    expect(await createAccessSettingsReader().read(store)).toEqual({ kind: "unusable", problems: [{ key: "identity.hubGroupScopes", problem: "missing" }] });
  });

  it("fr_028 a value that is not JSON gives unusable, invalid", async () => {
    const records = storedRows(validSettingRows()).map((record) => record.key === "access.ringFencedScopes" ? { ...record, value: "{not json" } : record);
    const { store } = fakeStore(() => records);
    expect(await createAccessSettingsReader().read(store)).toEqual({ kind: "unusable", problems: [{ key: "access.ringFencedScopes", problem: "invalid" }] });
  });

  it("fr_028 the same key twice gives unusable, invalid: the hub does not pick one", async () => {
    const records = [...storedRows(validSettingRows()), ...storedRows({ "access.ringFencedScopes": [] })];
    const { store } = fakeStore(() => records);
    expect(await createAccessSettingsReader().read(store)).toEqual({ kind: "unusable", problems: [{ key: "access.ringFencedScopes", problem: "invalid" }] });
  });

  it("fr_028 a store failure gives store-unavailable", async () => {
    const store: SettingsListStore = {
      listRecords: async () => createFailureResult({ operation: "listRecords", category: "unavailable", durationMilliseconds: 0, retryCount: 0 }),
    };
    expect(await createAccessSettingsReader().read(store)).toEqual({ kind: "store-unavailable" });
  });
});
