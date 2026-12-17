// F-051 T012 (TS-09, TS-20; FR-041, FS-ACC-05; SC-018): the count read behind Home's two charts, on the started system.
// It counts only what the signed-in user may open, by organisation type, and names no record. Every expected number
// comes from the theme answer key (FAM-ORGTYPE-*), which is worked out from the records seed.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { familiesUser, loadFamiliesPlan, type FamiliesProfileKey } from "../../../data/synthetic/families-items";
import type { SeededHubUserEntry } from "../../../data/synthetic/seeded-users";
import { RecordStoreConnector } from "../../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../../connectors/record-store/settings";
import { DEFAULT_LOCAL_PROFILE } from "../../../scripts/local-system/start-system";
import { callBackend, type DoorReply } from "../../helpers/record-doors";
import { startSystem, type StartedSystem } from "../../helpers/started-system";
import { registerDoors, seedTable } from "../../support/register-doors";

const DOOR = "/api/v1/register/summary/by-organisation-type";
const plan = loadFamiliesPlan();
const users = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
const userOf = (profile: FamiliesProfileKey) => familiesUser(plan, profile, users).hubUserId;

interface KeyBlock { total: number; groups: Array<{ typeName: string; count: number }> }
interface Counted { total: number; groups: Array<{ organisationType: { id: string; name: string } | null; count: number }> }
const answerKey = (JSON.parse(readFileSync("data/synthetic/generated/families-answer-key.json", "utf8")) as {
  entries: Array<{ kind: string; profile: FamiliesProfileKey; expected: { stakeholders: KeyBlock; organisations: KeyBlock } }>;
}).entries.filter((entry) => entry.kind === "org-type-counts");

const asKey = (block: Counted): KeyBlock => ({
  total: block.total,
  groups: block.groups.map((group) => ({ typeName: group.organisationType?.name ?? "No type set", count: group.count })),
});

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const countAs = async (profile: FamiliesProfileKey, on: StartedSystem = system, query = ""): Promise<DoorReply> =>
  callBackend(on, await on.tokenFor(userOf(profile)), "GET", `${DOOR}${query}`);

function expectCounts(reply: DoorReply, profile: FamiliesProfileKey): void {
  const expected = answerKey.find((entry) => entry.profile === profile)!.expected;
  expect(reply.status, `${profile} ${reply.text}`).toBe(200);
  const body = reply.body as { stakeholders: Counted; organisations: Counted };
  expect({ stakeholders: asKey(body.stakeholders), organisations: asKey(body.organisations) }, profile).toEqual(expected);
}

function expectProblem(reply: DoorReply, status: number, type: string): void {
  expect(reply.status, reply.text).toBe(status);
  expect(reply.body.type).toBe(`urn:srih:problem:${type}`);
  expect(reply.body.stakeholders).toBeUndefined();
  expect(reply.body.organisations).toBeUndefined();
}

describe("the counts each seeded user is given", () => {
  it.each(answerKey.map((entry) => entry.profile))("equal the answer key for %s", async (profile) => {
    expectCounts(await countAs(profile), profile);
  });

  it("are 200 with totals of 0 for a user who may open the register but no record", async () => {
    const reply = await countAs("register-no-records");
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ stakeholders: { total: 0, groups: [] }, organisations: { total: 0, groups: [] } });
  });

  it("are refused with 403 not_allowed for a user with no register role", async () => {
    expectProblem(await countAs("no-register"), 403, "not_allowed");
  });

  it("hold no record id or name and no undeclared property", async () => {
    const reply = await countAs("executive");
    const records = [...seedTable("contacts"), ...seedTable("accounts")];
    for (const record of records) {
      expect(reply.text).not.toContain(record.id);
      const name = String(record.row.fullname ?? record.row.name ?? "");
      if (name !== "") expect(reply.text).not.toContain(`"${name}"`);
    }
    expect(Object.keys(reply.body).sort()).toEqual(["organisations", "stakeholders"]);
    for (const block of [reply.body.stakeholders, reply.body.organisations] as Counted[]) {
      expect(Object.keys(block).sort()).toEqual(["groups", "total"]);
      expect(block.groups.length).toBeLessThanOrEqual(50);
      expect(block.groups.reduce((sum, group) => sum + group.count, 0)).toBe(block.total);
      for (const group of block.groups) expect(Object.keys(group).sort()).toEqual(["count", "organisationType"]);
    }
    expect(reply.headers["cache-control"]).toBe("no-store");
  });
});

describe("refusals and limits", () => {
  it("answers 401 with no token and 400 for any query parameter", async () => {
    expectProblem(await callBackend(system, undefined, "GET", DOOR), 401, "not_signed_in");
    expectProblem(await countAs("executive", system, "?kind=person"), 400, "bad_request");
  });

  it("answers 429 with Retry-After over the backend's limit", async () => {
    const profile = JSON.parse(readFileSync(DEFAULT_LOCAL_PROFILE, "utf8"));
    profile.backend.rateLimit = { requests: 1, unit: "minute" };
    const path = join(mkdtempSync(join(tmpdir(), "srih-count-limit-")), "profile.json");
    writeFileSync(path, JSON.stringify(profile));
    const own = await startSystem({ profilePath: path, write: () => undefined });
    try {
      const token = await own.tokenFor(userOf("executive"));
      await callBackend(own, token, "GET", DOOR);
      const reply = await callBackend(own, token, "GET", DOOR);
      expectProblem(reply, 429, "throttled");
      expect(Number(reply.headers["retry-after"])).toBeGreaterThanOrEqual(1);
    } finally {
      await own.stop();
    }
  }, 120_000);
});

describe("the record cap (DEC-F051-14)", () => {
  /** Writes the cap setting straight into the records mock, as an administrator. */
  async function setCap(value: string): Promise<void> {
    const administrator = users.find((user) => user.roles.includes("hub_administrator"))!;
    const connector = new RecordStoreConnector({
      ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem,
    });
    const context = {
      identity: { kind: "signed-in" as const, reference: administrator.hubUserId },
      userToken: system.recordsMock.run.tokens[administrator.hubUserId], requestContext: { requestIdentifier: crypto.randomUUID() },
    };
    const created = await connector.createRecord(context, "setting", { key: "register.countRecordCap", value });
    expect(created.status, JSON.stringify(created)).toBe("success");
  }

  it("answers 503 count_limit_reached with no count when a kind has more rows than the cap", async () => {
    await setCap("1");
    try {
      expectProblem(await countAs("executive"), 503, "count_limit_reached");
    } finally {
      system.records.reset();
    }
  });

  it.each(["0", "5001", "many"])("uses 5,000 when the setting is %s, so the pack's counts come back", async (value) => {
    await setCap(value);
    try {
      expectCounts(await countAs("executive"), "executive");
    } finally {
      system.records.reset();
    }
  });
});

describe("the access log (T-51-07)", () => {
  // CR-F025-09 (F-025 FR-008): the list writes one summary entry for the cards that show a relationship status, in place of the
  // per-table entries; the count door writes the same one entry for the cards it counts. Field names and a count, no value.
  const readsOf = (requestId: string) => system.records.accessLogRows()
    .filter((row) => row.srih_requestid === requestId)
    .map((row) => `${row.srih_action} ${row.srih_outcome} ${row.srih_recordtable} ${row.srih_fieldnames}`);

  // The same time limit as the next test: a 100-card list page reads the store about 86 times (about 5 s here), and the
  // count asked with the log down waits out the connector's retries (about 2 s), so 5 s is too short for this test.
  it("writes the list door's one summary entry for a holder of the column profile, with no value, and fails closed without the log", async () => {
    const token = await system.tokenFor(userOf(plan.accessLogProfile));
    const listed = await registerDoors.listStakeholders(system, token, { pageSize: 100 });
    const counted = await callBackend(system, token, "GET", DOOR);
    expect(readsOf(listed.requestId).length, "the list writes its one entry").toBe(1);
    expect(readsOf(counted.requestId), "the count door writes the same one entry").toEqual(readsOf(listed.requestId));
    const entry = system.records.accessLogRows().find((row) => row.srih_requestid === counted.requestId)!;
    const body = counted.body as { stakeholders: { total: number }; organisations: { total: number } };
    expect(Number(entry.srih_recordcount)).toBe(body.stakeholders.total + body.organisations.total);
    expect(JSON.stringify(entry)).not.toMatch(/\b(strong|steady|cooling|at-risk|not-assessed)\b/);
    system.records.setAccessLogWritable(false);
    try {
      expectProblem(await callBackend(system, token, "GET", DOOR), 503, "log_unavailable");
    } finally {
      system.records.setAccessLogWritable(true);
    }
  }, 60_000);

  it("follows the list door's rule for a reply of general records only", async () => {
    const token = await system.tokenFor(userOf("engager-retail"));
    system.records.setAccessLogWritable(false);
    try {
      const listed = await registerDoors.listStakeholders(system, token, { pageSize: 100 });
      const counted = await callBackend(system, token, "GET", DOOR);
      expect(counted.status).toBe(listed.status);
    } finally {
      system.records.setAccessLogWritable(true);
    }
  }, 60_000);

  it("is asked with the caller's request id, and the store's log holds no record name", async () => {
    const reply = await countAs("executive");
    const entries = system.records.requestLog().filter((entry) => JSON.stringify(entry).includes(reply.requestId));
    expect(entries.length).toBeGreaterThan(0);
    const logged = JSON.stringify(system.records.requestLog());
    for (const record of seedTable("contacts")) expect(logged).not.toContain(String(record.row.fullname));
  });
});

describe("the five store faults (FR-028)", () => {
  /** A system of its own, so the connector's circuit breaker of one case never answers another. */
  async function withFault(fault: "down" | "throttled" | "slow"): Promise<DoorReply> {
    const own = await startSystem({ write: () => undefined });
    try {
      const token = await own.tokenFor(userOf("executive"));
      own.records.setFault(fault);
      return await callBackend(own, token, "GET", DOOR);
    } finally {
      await own.stop();
    }
  }

  it("down gives 503, throttled 429 and slow 503", async () => {
    expectProblem(await withFault("down"), 503, "unavailable");
    expectProblem(await withFault("throttled"), 429, "throttled");
    expectProblem(await withFault("slow"), 503, "unavailable");
  }, 180_000);

  it("bad data gives 503 and no partial count; duplicate rows are counted once", async () => {
    try {
      system.records.setFault("bad_data");
      expectProblem(await countAs("executive"), 503, "unavailable");
      system.records.setFault("duplicate");
      expectCounts(await countAs("executive"), "executive");
    } finally {
      system.records.setFault("none");
    }
  }, 120_000);
});
