// F-025 T063 (TS-12, TS-28 door part; FR-010, FR-014, FR-021, FS-ADM-01, SC-002, Story 3 sc. 3, 9): the three relationship settings.
// - The hub administrator applies the key's `reversing` weights and the next priority list follows the key, with no restart.
// - `all-zero`, `eleven` and `minus-one` are 400 `weights_invalid` naming the key's field, and the earlier weights stay.
// - Every other persona gets 403 and the setting is unchanged; a stale If-Match is 412.
// - With a row removed the settings read gives null and the views say `settingsReady: false` with no rows.
// - Statuses and stale days accept the key's `cooling-added` and `thirty-days` and refuse `zero-days` and an empty list.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { StartedSystem } from "../helpers/started-system";
import {
  administratorOfKey, applyThresholds, changeSettingAs, entriesOf, expectedOf, getAs, holders, priorityDifferences, relationshipKey, startRelationshipSystem,
} from "../support/relationship-key";
import { removeRoleLensRows } from "../support/f015-role-lens-rows";

let system: StartedSystem;
beforeAll(async () => {
  system = await startRelationshipSystem();
  // F-015 (FR-018) gives the key's people and organisations roles on more links, so a role filter of the priority list finds more of
  // them. The key is of F-025's own rows: F-015's rows are taken out of the run (tests/support/f015-role-lens-rows.ts).
  removeRoleLensRows(system.records);
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const weightsOf = (configurationId: string) => relationshipKey().weightConfigurations.find((configuration) => configuration.configurationId === configurationId)!;
const settingsAs = async (userId: string) => (await getAs(system, userId, "/settings")).body;
const stored = () => system.records.readRows("srih_settings").filter((row) => String(row.srih_key).startsWith("relationships.")).map((row) => [row.srih_key, row.srih_value, row["@odata.etag"] ?? row.srih_version]);

describe("TS-12 the priority weights (FR-010)", () => {
  it("fr_010 the key's order under the default weights, then under the reversing weights with no restart", async () => {
    const before = await priorityDifferences(system, "default");
    expect(before.differences).toEqual([]);
    const reply = await changeSettingAs(system, administratorOfKey(), "priority-weights", weightsOf("reversing").weights);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.priorityWeights).toEqual(weightsOf("reversing").weights);
    const after = await priorityDifferences(system, "reversing");
    expect(after.compared).toBeGreaterThan(0);
    expect(after.differences).toEqual([]);
  }, 600_000);

  it("fr_010 a weight set the key refuses is 400 weights_invalid naming the key's field, and the weights stay", async () => {
    const before = stored();
    for (const configurationId of ["all-zero", "eleven", "minus-one"]) {
      const expected = expectedOf(entriesOf(`ASM-SETTING-WEIGHTS-${{ "all-zero": "ZERO", eleven: "ELEVEN", "minus-one": "MINUS-ONE" }[configurationId]}`)[0]).save!;
      const reply = await changeSettingAs(system, administratorOfKey(), "priority-weights", weightsOf(configurationId).weights);
      expect([reply.status, reply.body.field], `${configurationId}: ${reply.text}`).toEqual([400, expected.field]);
    }
    expect(stored()).toEqual(before);
  });

  it("fs_adm_01 every other persona gets 403 and nothing changes; a stale If-Match is 412", async () => {
    const before = stored();
    const others = [...new Set(entriesOf("ASM-VOLUME").map((entry) => entry.seededUser))].filter((user) => user !== administratorOfKey());
    expect(others.length).toBeGreaterThan(0);
    for (const user of others) {
      const reply = await changeSettingAs(system, user, "priority-weights", weightsOf("default").weights, "\"1\"");
      expect(reply.status, user).toBe(403);
    }
    const stale = await changeSettingAs(system, administratorOfKey(), "priority-weights", weightsOf("default").weights, "W/\"1\"");
    expect(stale.status).toBe(412);
    expect(stored()).toEqual(before);
  });
});

describe("TS-12 the attention statuses and stale days (FR-014)", () => {
  it("fr_014 cooling-added and thirty-days are accepted, and read back", async () => {
    for (const configurationId of ["cooling-added", "thirty-days"]) {
      await applyThresholds(system, configurationId);
      const configuration = relationshipKey().thresholdConfigurations.find((candidate) => candidate.configurationId === configurationId)!;
      expect(await settingsAs(holders()[0])).toMatchObject({ attentionStatuses: { statuses: configuration.statuses }, staleDays: { days: configuration.days } });
    }
  });

  it("fr_014 zero days is days_invalid and an empty statuses list is statuses_invalid, both naming the field", async () => {
    const days = expectedOf(entriesOf("ASM-SETTING-DAYS-ZERO")[0]).save!;
    const zero = await changeSettingAs(system, administratorOfKey(), "stale-days", { days: 0 });
    expect([zero.status, zero.body.field]).toEqual([400, days.field]);
    const empty = await changeSettingAs(system, administratorOfKey(), "attention-statuses", { statuses: [] });
    expect([empty.status, empty.body.field]).toEqual([400, "statuses"]);
  });
});

describe("TS-12 a missing setting fails closed (P7)", () => {
  it("fr_010 with the weights row removed the read gives null and the views give settingsReady false with no rows", async () => {
    const row = system.records.readRows("srih_settings").find((setting) => setting.srih_key === "relationships.priorityWeights")!;
    system.records.removeRow("srih_settings", String(row.srih_settingid));
    expect(await settingsAs(administratorOfKey())).toMatchObject({ priorityWeights: null, priorityWeightsVersion: null });
    const list = await getAs(system, holders()[0], "/priority?pageSize=100");
    expect(list.body).toMatchObject({ settingsReady: false, rows: [] });
    expect((await getAs(system, holders()[0], "/priority/map")).body).toMatchObject({ settingsReady: false, points: [] });
    const created = await changeSettingAs(system, administratorOfKey(), "priority-weights", weightsOf("default").weights);
    expect(created.status, created.text).toBe(200);
    expect((await getAs(system, holders()[0], "/priority?pageSize=100")).body.settingsReady).toBe(true);
  });
});
