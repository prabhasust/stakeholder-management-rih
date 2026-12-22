// F-042 T019 (T-EXP-01 to T-EXP-04, T-WH-03(a); FR-002, FR-003, FR-004, FR-019, FS-ACC-02, FS-ACC-08, NFR-SEC-L01, NFR-SEC-D05,
// NFR-RF-01): what a load is allowed to be, and what the access log says about it, through the started system. P10: the rows
// and counts come from the answer key and each test counts its cases through the T039 helper, failing on 0.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ROLE_RIGHTS } from "../../packages/access-model";
import type { HeldRow } from "../../mocks/data-warehouse/store";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { expectationsFor, requesterId } from "../helpers/export-expectations";
import { IDS_PER_ENTRY } from "../../services/bff/src/access/access-log";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { warehouseLoads } from "../helpers/started-wider-gateways";
import { isBriefingItem } from "../support/briefing-pack";
import { recordsSeed } from "../support/register-pack";
import { seededUsersWithGroups } from "../support/seeded-access-settings";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
}, 240_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => {
  system.records.reset();
  system.records.setAccessLogWritable(true);
  system.wider.warehouse.mock.resetRun(system.wider.warehouse.runId);
  system.wider.warehouse.mock.setRunSettings(system.wider.warehouse.runId, { approvedDataClasses: ["general"] });
});

const heldRows = (loadId: string): HeldRow[] => [...(system.wider.warehouse.mock.stateOf(system.wider.warehouse.runId)?.loads.get(loadId)?.rows.values() ?? [])];
const entryOf = (test: string, requester: string) => {
  const entry = expectationsFor(test).find((candidate) => candidate.kind === "load" && candidate.requester === requester);
  if (!entry) throw new Error(`The answer key has no ${test} entry for ${requester}.`);
  return entry;
};
/** The row ids of F-030's briefing commitments and risks in the records seed. */
const briefingRowIds = (): Set<string> => new Set(recordsSeed().records
  .filter((record) => isBriefingItem(record.itemId))
  .map((record) => String(record.mockSeedForm.srih_commitmentid ?? record.mockSeedForm.srih_riskid ?? ""))
  .filter((id) => id !== ""));
const logRowsOf = (action: string, person: string) => system.records.accessLogRows().filter((row) => row.srih_action === action && row.srih_actinguser === person);

describe("T-EXP-01 a role with no export right is refused, and the refusal is logged", () => {
  it("returns not_allowed, sends nothing and writes a refused export entry", async () => {
    // Found from the role rights, not named: a seeded user whose every role holds no export right on business records
    // (the hub administrator's export is of configuration only, the compliance reviewer's of reports).
    const noExport = seededUsersWithGroups().find((user) => user.roles.length > 0 && user.roles.every((role) => ROLE_RIGHTS[role].export.every((grant) => grant.kindClass !== "business")));
    expect(noExport, "the pack seeds a user with no export right").toBeDefined();
    const { gateway, userFor } = warehouseLoads(system);
    const before = (await system.wider.warehouse.requests()).length;
    const answer = await gateway.forUser(userFor(noExport!.hubUserId), randomUUID()).runLoad({ loadId: "LOAD-NO-EXPORT" });
    // F-006 answers a role that cannot even view business records with `not_found`, so as not to show that the table exists.
    expect(answer.status === "failure" && ["not_allowed", "not_found"].includes(answer.error.category), `${noExport!.roles.join(",")} ${JSON.stringify(answer)}`).toBe(true);
    expect((await system.wider.warehouse.requests()).length).toBe(before);
    expect(logRowsOf("export", noExport!.hubUserId).some((row) => row.srih_outcome === "refused")).toBe(true);
  });
});

describe("T-EXP-02 CT-WH-LOAD-OWN: an engager exports only what they are responsible for", () => {
  // The base role table (F-033 CR-F033-02 E) gives an engager `own-saved-view`, which allows no record until F-027, so the hub
  // refuses the load (CR-F042-04, question A: fail closed). OI-F042-EXPORT stays open for the product owner.
  it("sends own-G nothing: the engager has no export right, so the hub refuses with not_allowed and the key lists no row", async () => {
    const expected = entryOf("CT-WH-LOAD-OWN", "own-G");
    const { gateway, userFor } = warehouseLoads(system);
    const before = (await system.wider.warehouse.requests()).length;
    const answer = await gateway.forUser(userFor("own-G"), randomUUID()).runLoad({ loadId: "LOAD-OWN-G" });
    // The key's expectation: no row at all. The one commitment the generator seeded for own-G is not among the rows (the key's id list is empty).
    expect(expected.sourceRecordIds).toEqual([]);
    expect(expected.rowCount).toBe(0);
    expectRanAtLeastOne(runAnswerKeyCases([{ name: "CT-WH-LOAD-OWN", expected }], ({ expected: entry }) => {
      expect(heldRows("LOAD-OWN-G").map((row) => row.sourceRecordId).sort()).toEqual([...(entry.sourceRecordIds ?? [])].sort());
      // The one outcome the hub gives: a refusal, not an empty load. A change to an empty success fails here.
      expect(answer.status === "failure" && answer.error.category, JSON.stringify(answer)).toBe("not_allowed");
    }));
    // A refusal is made before any call: the mock received nothing.
    expect((await system.wider.warehouse.requests()).length).toBe(before);
    expect(logRowsOf("export", requesterId("own-G")).some((row) => row.srih_outcome === "allowed")).toBe(false);
  });
});

describe("T-EXP-03 one export entry per table, and a read entry for a requester who may open restricted records", () => {
  it("writes an export entry for each table sent, all allowed, with exec-R also holding a read entry", async () => {
    const expected = entryOf("CT-WH-LOAD-EXEC-RESTRICTED", "exec-R");
    const person = requesterId("exec-R");
    const { gateway, userFor } = warehouseLoads(system);
    const answer = await gateway.forUser(userFor("exec-R"), randomUUID()).runLoad({ loadId: "LOAD-EXEC-R" });
    expect(answer.status, JSON.stringify(answer)).toBe("success");
    const tables = Object.keys(expected.rowsByTable ?? {});
    const cases: Array<AnswerKeyCase<string>> = tables.map((table) => ({ name: table, expected: "one export entry" }));
    const entries = logRowsOf("export", person).filter((row) => row.srih_outcome === "allowed");
    const briefingIds = briefingRowIds();
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name }) => {
      const ofTable = entries.filter((row) => String(row.srih_recordtable).endsWith(name));
      const ids = ofTable.flatMap((row) => String(row.srih_recordids).match(/[0-9a-f-]{36}/g) ?? []);
      // F-042's check: the table's own rows fill one entry (no more than IDS_PER_ENTRY ids), so the table has one entry.
      expect(ids.filter((id) => !briefingIds.has(id)).length, `${name} rows without F-030's`).toBeLessThanOrEqual(IDS_PER_ENTRY);
      // F-030's rows are set aside, not the check: they can push the table past the log's limit of ids for one entry, so the
      // table has one entry for each IDS_PER_ENTRY ids it holds, and a table that fits in one still has exactly one.
      expect(ofTable, name).toHaveLength(Math.ceil(ids.length / IDS_PER_ENTRY));
    }));
    expect(logRowsOf("read", person).length).toBeGreaterThan(0);
  });
});

describe("T-EXP-04 a log that cannot be written stops the load before any request", () => {
  it("answers log_unavailable and the mock receives nothing", async () => {
    system.records.setAccessLogWritable(false);
    const { gateway, userFor } = warehouseLoads(system);
    const before = (await system.wider.warehouse.requests()).length;
    const answer = await gateway.forUser(userFor("exec-S"), randomUUID()).runLoad({ loadId: "LOAD-NO-LOG" });
    expect(answer.status === "failure" && answer.error.category).toBe("log_unavailable");
    expect((await system.wider.warehouse.requests()).length).toBe(before);
  });
});
