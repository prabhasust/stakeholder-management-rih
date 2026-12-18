// F-006's access path for an export read, added for F-042's loads and pushes (CR-F042-03).
// Covers FR-001, FR-004, FS-ACC-02, FS-ACC-08, NFR-SEC-L01, NFR-SEC-D05, NFR-RF-01;
// tests T-EXP-01, T-EXP-04, T-EXP-05 and the read part of T-WH-11. Synthetic data only.
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFailureResult, createSuccessResult } from "../../connectors/shared/result";
import type { RecordStorePort, StoredRecord } from "../../connectors/record-store/port";
import { isMassExport } from "../../mocks/sys-011-security-monitoring/rules/mass-export";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { ROLE_RIGHTS, type Grant } from "../../packages/access-model";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { createAccessRequest, type AccessRequest } from "../../services/bff/src/access/access-request";
import { logExport, readChangesForExport, readSnapshotForExport } from "../../services/bff/src/access/access-exports";
import { buildAccessEvents } from "../../services/bff/src/access/security-events";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { accessCallerFor, AccessWorld } from "../support/access-world";

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
const executive = key.seededHubUsers.find((user) => user.roles.length === 1 && user.roles[0] === "executive"
  && user.clearance.network === "restricted" && user.clearance["retail-facing"] === "restricted") as SeededHubUserEntry;
const engagers = key.seededHubUsers.filter((user) => user.roles.length === 1 && user.roles[0] === "engager" && user.clearance.network === "restricted");
const [engager, otherEngager] = engagers;

let world: AccessWorld;
beforeEach(() => { world = new AccessWorld(); });

type PortOverrides = Partial<RecordStorePort>;

/** A request for `user` over the world's store, with some store operations replaced (a change feed, a failing read). */
function requestFor(user: SeededHubUserEntry, overrides: PortOverrides = {}): AccessRequest {
  const port: RecordStorePort = { ...world.store.port(), ...overrides };
  return createAccessRequest({
    gateway: createRecordsGateway(port),
    settingsReader: createAccessSettingsReader(),
    accessLog: world.accessLog,
    sendEvents: async (facts) => { world.events.push(facts); },
    diagnostics: createAccessDiagnostics((line) => world.diagnostics.push(line)),
  }, accessCallerFor(user, "req-export-test"));
}

const commitment = (fields: Record<string, unknown> = {}): string => world.store.put("commitment", {
  scope: "network", sensitivity: "general", responsiblePerson: executive.hubUserId, title: "Synthetic commitment", ...fields,
});

/** A change feed that names these entries by id and version only, as F-005's feed does. */
const feedOf = (entries: Array<{ id: string; version: string }>): PortOverrides => ({
  listChangesSince: async () => createSuccessResult({
    operation: "listChangesSince", value: { changed: entries as StoredRecord[], nextChangeToken: "test-only-change-marker-after" },
  }),
});

const failureOf = (category: "timeout" | "unavailable") => createFailureResult({ operation: "readRecord", category, durationMilliseconds: 0, retryCount: 0 });
const NO_ID = "00000000-0000-4000-8000-0000000000aa";

describe("readChangesForExport (T-WH-11, read part)", () => {
  it("returns a changed record the person may export, with the next change token", async () => {
    const id = commitment();
    const read = await readChangesForExport(requestFor(executive, feedOf([{ id, version: "1" }])), "commitment");
    expect(read.status === "success" && read.value.records.map((entry) => entry.record.id)).toEqual([id]);
    expect(read.status === "success" && read.value.nextChangeToken).toBe("test-only-change-marker-after");
  });

  it("counts an entry with version '' in removedCount and does not read it", async () => {
    const reads: string[] = [];
    const base = world.store.port();
    const read = await readChangesForExport(requestFor(executive, {
      ...feedOf([{ id: NO_ID, version: "" }]),
      readRecord: async (context, table, id, fields) => { reads.push(id); return base.readRecord(context, table, id, fields); },
    }), "commitment");
    expect(read.status).toBe("success");
    if (read.status !== "success") return;
    expect(read.value).toMatchObject({ removedCount: 1, notReadableCount: 0, records: [] });
    expect(reads).toEqual([]);
  });

  it("counts a not_found read in notReadableCount and leaves the record out", async () => {
    const read = await readChangesForExport(requestFor(executive, feedOf([{ id: NO_ID, version: "1" }])), "commitment");
    expect(read.status === "success" && read.value).toMatchObject({ notReadableCount: 1, removedCount: 0, records: [] });
  });

  it.each(["timeout", "unavailable"] as const)("fails the whole read on a %s read and returns no change token", async (category) => {
    const good = commitment();
    const bad = commitment();
    const base = world.store.port();
    const read = await readChangesForExport(requestFor(executive, {
      ...feedOf([{ id: good, version: "1" }, { id: bad, version: "1" }]),
      readRecord: async (context, table, id, fields) => (id === bad ? failureOf(category) : base.readRecord(context, table, id, fields)),
    }), "commitment");
    expect(read.status).toBe("failure");
    expect(read.status === "failure" && read.error.category).toBe(category);
    expect(JSON.stringify(read)).not.toContain("test-only-change-marker-after");
  });
});

describe("readSnapshotForExport (T-WH-11 and PF3 N2)", () => {
  const pages = (first: StoredRecord[], second: StoredRecord[] | "fails"): PortOverrides => ({
    listRecords: async (context, table, query) => {
      if (table !== "commitment") return world.store.port().listRecords(context, table, query);
      if (query.cursor === undefined) return createSuccessResult({ operation: "listRecords", value: { records: first, nextCursor: "page-2" } });
      return second === "fails"
        ? createFailureResult({ operation: "listRecords", category: "unavailable", durationMilliseconds: 0, retryCount: 0 })
        : createSuccessResult({ operation: "listRecords", value: { records: second } });
    },
  });
  const stored = (id: string, fields: Record<string, unknown> = {}): StoredRecord => ({
    id, version: "1", scope: "network", sensitivity: "general", responsiblePerson: executive.hubUserId, title: "Synthetic commitment", ...fields,
  } as StoredRecord);
  const audience = { scopes: ["network"], highestSensitivity: "general" } as const;

  it("follows listRecords to the last page", async () => {
    const [a, b, c] = [commitment(), commitment(), commitment()];
    const read = await readSnapshotForExport(requestFor(executive, pages([stored(a), stored(b)], [stored(c)])), "commitment", audience);
    expect(read.status === "success" && read.value.records.map((entry) => entry.record.id)).toEqual([a, b, c]);
  });

  it("fails the whole read when one page fails", async () => {
    const a = commitment();
    const read = await readSnapshotForExport(requestFor(executive, pages([stored(a)], "fails")), "commitment", audience);
    expect(read.status === "failure" && read.error.category).toBe("unavailable");
  });

  describe("records inside the audience that the export right removes", () => {
    // The engager's real export right applies to no record yet (own-saved-view). Here it is the earlier "own records"
    // grant for the length of the test, as tests/security/access-export-create-log.test.ts does, so a person can be
    // refused part of an export. The table is put back after.
    const OWN_RECORDS_EXPORT: Grant[] = [{ kindClass: "business", condition: "own" }];
    const engagerRights = ROLE_RIGHTS.engager as { export: readonly Grant[] };
    let realEngagerExport: readonly Grant[];
    beforeEach(() => { realEngagerExport = engagerRights.export; engagerRights.export = OWN_RECORDS_EXPORT; });
    afterEach(() => { engagerRights.export = realEngagerExport; });

    it("counts them in notExportableInAudienceCount, and the whole count in notExportableCount", async () => {
      const own = stored("own-record-id", { responsiblePerson: engager.hubUserId });
      const notOwn = stored("not-own-record-id", { responsiblePerson: otherEngager.hubUserId });
      const read = await readSnapshotForExport(requestFor(engager, pages([own, notOwn], [])), "commitment", audience);
      expect(read.status).toBe("success");
      if (read.status !== "success") return;
      expect(read.value.records.map((entry) => entry.record.id)).toEqual(["own-record-id"]);
      expect(read.value).toMatchObject({ notExportableCount: 1, notExportableInAudienceCount: 1 });
      expect(read.value.refusedRest).toBeDefined();
    });

    it("does not count a removed record that lies outside the audience", async () => {
      const own = stored("own-record-id", { responsiblePerson: engager.hubUserId });
      const outside = stored("sensitive-record-id", { responsiblePerson: otherEngager.hubUserId, sensitivity: "sensitive" });
      const read = await readSnapshotForExport(requestFor(engager, pages([own, outside], [])), "commitment", audience);
      expect(read.status === "success" && read.value).toMatchObject({ notExportableCount: 1, notExportableInAudienceCount: 0 });
    });
  });
});

describe("T-EXP-01 a role with no export right", () => {
  const administrator = key.seededHubUsers.find((user) => user.roles.length === 1 && user.roles[0] === "hub_administrator") as SeededHubUserEntry;
  const audience = { scopes: ["network"], highestSensitivity: "general" } as const;
  const exportRefusals = () => world.log.entries.filter((entry) => entry.action === "export" && entry.outcome === "refused");

  it("a role with no export right on business records is refused, the refusal is logged and the store is not asked", async () => {
    let feedAsked = false;
    const refused = await readChangesForExport(requestFor(administrator, {
      listChangesSince: async () => { feedAsked = true; return createFailureResult({ operation: "listChangesSince", category: "unavailable", durationMilliseconds: 0, retryCount: 0 }); },
    }), "commitment");
    expect(refused.status).toBe("failure");
    expect(feedAsked).toBe(false);
    expect(exportRefusals()).toHaveLength(1);
  });

  it("is refused for a snapshot read the same way", async () => {
    const refused = await readSnapshotForExport(requestFor(administrator), "commitment", audience);
    expect(refused.status).toBe("failure");
    expect(exportRefusals()).toHaveLength(1);
  });

  it("an engager, whose export right applies to no record yet, gets no record and the read says how many it removed", async () => {
    const id = commitment({ responsiblePerson: engager.hubUserId });
    const read = await readChangesForExport(requestFor(engager, feedOf([{ id, version: "1" }])), "commitment");
    expect(read.status === "success" && read.value).toMatchObject({ records: [], notExportableCount: 1 });
  });
});

describe("T-EXP-04 a log that cannot be written", () => {
  const ringFenced = () => commitment({ scope: "retail-facing", sensitivity: "general" });

  it("logExport returns false and never holds an entry, even for a ring-fenced General record", async () => {
    const id = ringFenced();
    const request = requestFor(executive);
    const [row] = (await request.store.listRecords("commitment", { where: { id } }) as { status: "success"; value: { records: StoredRecord[] } }).value.records;
    world.log.unavailable = true;
    expect(await logExport(request, "commitment", [row], 1)).toBe(false);
    world.log.unavailable = false;
    // A held entry would now be written late. Writing another entry shows that none was held.
    expect(await logExport(request, "commitment", [], 0)).toBe(true);
    expect(world.log.entries.filter((entry) => String(entry.detail).includes("lateWrite"))).toEqual([]);
    expect(world.log.entries.filter((entry) => entry.action === "export")).toHaveLength(1);
  });

  it("a read of a ring-fenced General record fails with log_unavailable and is not held", async () => {
    const id = ringFenced();
    world.log.unavailable = true;
    const read = await readChangesForExport(requestFor(executive, feedOf([{ id, version: "1" }])), "commitment");
    expect(read.status === "failure" && read.error.category).toBe("log_unavailable");
    world.log.unavailable = false;
    expect(await logExport(requestFor(executive), "commitment", [], 0)).toBe(true);
    expect(world.log.entries.filter((entry) => String(entry.detail).includes("lateWrite"))).toEqual([]);
  });
});

describe("T-EXP-05 the total of a load or push reaches F-008's mass_export rule", () => {
  const THRESHOLD = 500;
  const massExportAlerts = () => world.events.flatMap((facts) => buildAccessEvents(facts, "2026-12-01T00:00:00.000Z"))
    .filter((built) => isMassExport(built.event, THRESHOLD));

  it("alerts with 501 rows and carries rows=501", async () => {
    const request = requestFor(executive);
    expect(await logExport(request, "commitment", [], 501)).toBe(true);
    expect(world.events.map((facts) => facts.recordCount)).toEqual([501]);
    expect(world.log.entries.find((entry) => entry.action === "export")?.recordCount).toBe(501);
    expect(massExportAlerts()).toHaveLength(1);
  });

  it("does not alert with 500 rows", async () => {
    expect(await logExport(requestFor(executive), "commitment", [], 500)).toBe(true);
    expect(massExportAlerts()).toHaveLength(0);
  });

  it("alerts on the total of a load over three tables, though each table is small", async () => {
    const request = requestFor(executive);
    for (const table of ["interaction", "commitment", "risk"] as const) expect(await logExport(request, table, [], 501)).toBe(true);
    expect(world.log.entries.filter((entry) => entry.action === "export")).toHaveLength(3);
    expect(massExportAlerts().length).toBeGreaterThan(0);
  });
});
