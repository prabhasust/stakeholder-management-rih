// T018: the feeds mock (SYS-013) over raw HTTP, rules PF-01 to PF-10 (FR-020, FR-022, FR-023; SIM-MCK-04,
// SIM-MCK-06, SIM-MCK-16; T-CTR-01, T-SEED-02). Every reply is checked against the contract the mock names
// (`contractPath`); `call` throws on a mismatch, so a passing test is also a contract check.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { contractPath } from "../../mocks/sys-013-public-feeds/description";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import {
  FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, PROBE_PERSONA_ID, SEEDED_LODGER_ID, TEST_PERSONA_ID,
  daysFromT, startPublicSources, type PublicSourcesHarness,
} from "../helpers/public-sources-harness";
import { feedsSeed } from "../helpers/public-sources-data";

const ORG = "City and Environment Directorate";
const idsOf = (body: unknown): string[] => (body as { items: Array<{ itemId: string }> }).items.map((item) => item.itemId);
const peopleQuery = (org: string, sinceDays: number, extra = ""): string =>
  `/directory/people?org=${encodeURIComponent(org)}&changedSince=${encodeURIComponent(daysFromT(sinceDays).toISOString())}${extra}`;
const policyQuery = (sinceDays: number): string => `/policy/items?since=${encodeURIComponent(daysFromT(sinceDays).toISOString())}`;

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });

describe("T-CTR-01 the feeds mock names this feature's contract (FR-022)", () => {
  it("serves the contract file of this feature", () => {
    expect(contractPath).toBe("specs/037-public-feeds-and-consultation/contracts/public-feeds-mock.openapi.yaml");
  });
});

describe("PF-02 the people read (FR-020)", () => {
  it("returns the changes since the time, the time itself included, oldest first", async () => {
    const run = harness.newRun("feeds");
    const reply = await harness.call(run, "GET", peopleQuery(ORG, -30), run.token(FEEDS_SERVICE_PERSONA_ID));
    expect(reply.status).toBe(200);
    expect(idsOf(reply.body)).toEqual(["PACK-ITEM-710044", "PACK-ITEM-710045", "PACK-ITEM-710043"]);
    expect((reply.body as { hasMore: boolean }).hasMore).toBe(false);
  });

  it("stops at `limit` and says there is more", async () => {
    const run = harness.newRun("feeds");
    const token = run.token(FEEDS_SERVICE_PERSONA_ID);
    const two = await harness.call(run, "GET", peopleQuery(ORG, -30, "&limit=2"), token);
    expect(idsOf(two.body)).toEqual(["PACK-ITEM-710044", "PACK-ITEM-710045"]);
    expect((two.body as { hasMore: boolean }).hasMore).toBe(true);
    const three = await harness.call(run, "GET", peopleQuery(ORG, -30, "&limit=3"), token);
    expect((three.body as { hasMore: boolean }).hasMore).toBe(false);
  });

  it("does not return a change dated after the simulated now", async () => {
    // T is the 1st, the clock is 10 days before it: the change 5 days before T has not happened yet.
    const run = harness.newRun("feeds", daysFromT(0), daysFromT(-10));
    const reply = await harness.call(run, "GET", peopleQuery(ORG, -30), run.token(FEEDS_SERVICE_PERSONA_ID));
    expect(idsOf(reply.body)).toEqual(["PACK-ITEM-710044", "PACK-ITEM-710045"]);
  });
});

describe("PF-05 and PF-06 times and organisations", () => {
  it("answers 400 to a time after the simulated now, on both reads that take one", async () => {
    const run = harness.newRun("feeds");
    const token = run.token(FEEDS_SERVICE_PERSONA_ID);
    expect((await harness.call(run, "GET", peopleQuery(ORG, 1), token)).status).toBe(400);
    expect((await harness.call(run, "GET", policyQuery(1), token)).status).toBe(400);
  });

  it("accepts a time equal to the simulated now", async () => {
    const run = harness.newRun("feeds");
    const reply = await harness.call(run, "GET", peopleQuery(ORG, 0), run.token(FEEDS_SERVICE_PERSONA_ID));
    expect(reply.status).toBe(200);
    expect(idsOf(reply.body)).toEqual([]);
  });

  it("answers 200 with no item for an organisation the source does not know", async () => {
    const run = harness.newRun("feeds");
    const reply = await harness.call(run, "GET", peopleQuery("Unknown Directorate", -400), run.token(FEEDS_SERVICE_PERSONA_ID));
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ items: [], hasMore: false });
  });
});

describe("PF-03 the policy read (FR-020)", () => {
  it("returns policy items and consultations published since the time, oldest first", async () => {
    const run = harness.newRun("feeds");
    const reply = await harness.call(run, "GET", policyQuery(-250), run.token(FEEDS_SERVICE_PERSONA_ID));
    expect(reply.status).toBe(200);
    // F-045 (T035) adds the consultation 730004 (published at -30) and the policy items 720003 (-10) and 720004 (-6), in date order.
    expect(idsOf(reply.body)).toEqual(["PACK-ITEM-730001", "PACK-ITEM-730002", "PACK-ITEM-720001", "PACK-ITEM-730004", "PACK-ITEM-720002", "PACK-ITEM-720003", "PACK-ITEM-720004"]);
    const kinds = (reply.body as { items: Array<{ itemKind: string }> }).items.map((item) => item.itemKind);
    expect(kinds).toEqual(["consultation", "consultation", "policy_item", "consultation", "policy_item", "policy_item", "policy_item"]);
  });

  it("holds back an item the scenario engine has not played yet", async () => {
    const run = harness.newRun("feeds");
    const reply = await harness.call(run, "GET", policyQuery(-400), run.token(FEEDS_SERVICE_PERSONA_ID));
    expect(idsOf(reply.body)).not.toContain("PACK-ITEM-730003");
  });
});

describe("PF-04 the consultations read (FR-020)", () => {
  const open = (run: ReturnType<PublicSourcesHarness["newRun"]>) =>
    harness.call(run, "GET", "/policy/consultations?status=open", run.token(FEEDS_SERVICE_PERSONA_ID));

  it("lists a consultation open now and not one that has closed", async () => {
    const run = harness.newRun("feeds");
    // F-045 (T035): 730004 opens 30 days before T and closes 7 days after it, so it is open at T with 730001.
    expect(idsOf((await open(run)).body)).toEqual(["PACK-ITEM-730001", "PACK-ITEM-730004"]);
  });

  it("opens at `opensAt` and closes at `closesAt`", async () => {
    // 730001 opens 243 days before T and closes 21 days after it.
    expect(idsOf((await open(harness.newRun("feeds", daysFromT(0), daysFromT(-244)))).body)).toEqual([]);
    expect(idsOf((await open(harness.newRun("feeds", daysFromT(0), daysFromT(-243)))).body)).toEqual(["PACK-ITEM-730001"]);
    expect(idsOf((await open(harness.newRun("feeds", daysFromT(0), daysFromT(21)))).body)).toEqual([]);
  });

  it("carries the questions and the paper reference", async () => {
    const run = harness.newRun("feeds");
    const body = (await open(run)).body as { items: Array<{ questions: string[]; paper: { fileType: string } }> };
    expect(body.items[0].questions.length).toBeGreaterThan(0);
    expect(body.items[0].paper.fileType).toBe("application/pdf");
  });
});

describe("PF-07 the feed modes (DEC-F037-05)", () => {
  it("adds the one seeded change of a mode while it is on and neither while it is normal", async () => {
    const run = harness.newRun("feeds");
    const reader = run.token(FEEDS_SERVICE_PERSONA_ID);
    const tester = run.token(TEST_PERSONA_ID);
    // From 15 days before T: the changes 14 and 5 days before T, then whatever a mode adds (3 and 2 days before T).
    const read = async () => idsOf((await harness.call(run, "GET", peopleQuery(ORG, -15), reader)).body);
    const setMode = (mode: string) => harness.call(run, "PUT", "/directory/feed-mode", tester, { body: { mode } });

    expect(await read()).toEqual(["PACK-ITEM-710045", "PACK-ITEM-710043"]);
    expect((await setMode("person_not_in_hub")).status).toBe(204);
    expect(await read()).toEqual(["PACK-ITEM-710045", "PACK-ITEM-710043", "PACK-ITEM-710048"]);
    expect((await setMode("contradicts_confirmed_record")).status).toBe(204);
    expect(await read()).toEqual(["PACK-ITEM-710045", "PACK-ITEM-710043", "PACK-ITEM-710049"]);
    expect((await setMode("normal")).status).toBe(204);
    expect(await read()).toEqual(["PACK-ITEM-710045", "PACK-ITEM-710043"]);
  });
});

describe("PF-01 who may read (FR-023, SIM-MCK-04, SIM-MCK-16)", () => {
  it("gives the reading identity items and every other persona of the run 403 with no item", async () => {
    const run = harness.newRun("feeds");
    expect((await harness.call(run, "GET", peopleQuery(ORG, -30), run.token(FEEDS_SERVICE_PERSONA_ID))).status).toBe(200);
    for (const persona of [SEEDED_LODGER_ID, PROBE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, TEST_PERSONA_ID]) {
      const reply = await harness.call(run, "GET", peopleQuery(ORG, -30), run.token(persona));
      expect(reply.status, persona).toBe(403);
      expect(reply.text).not.toContain("PACK-ITEM");
    }
  });

  it("gives 401 to no token, a made-up token, the run's control credential and a token of another seed's run", async () => {
    const run = harness.newRun("feeds");
    const portalRun = harness.newRun("portal");
    const tokens = [undefined, "MOCK-TOKEN-not-issued", run.controlCredential(), portalRun.token(FEEDS_SERVICE_PERSONA_ID)];
    for (const token of tokens) {
      const reply = await harness.call(run, "GET", peopleQuery(ORG, -30), token);
      expect(reply.status).toBe(401);
      expect(reply.text).not.toContain("PACK-ITEM");
    }
  });
});

describe("PF-08 the test controls (E-02)", () => {
  it("lets only the test persona set the feed mode and read the status, and never faults them", async () => {
    const run = harness.newRun("feeds");
    const reader = run.token(FEEDS_SERVICE_PERSONA_ID);
    const tester = run.token(TEST_PERSONA_ID);
    expect((await harness.call(run, "PUT", "/directory/feed-mode", reader, { body: { mode: "normal" } })).status).toBe(403);
    expect((await harness.call(run, "GET", "/status", reader)).status).toBe(403);

    harness.setFault(run, "down");
    expect((await harness.call(run, "PUT", "/directory/feed-mode", tester, { body: { mode: "normal" } })).status).toBe(204);
    const status = await harness.call(run, "GET", "/status", tester);
    expect(status.status).toBe(200);
    expect((status.body as { faultMode: string }).faultMode).toBe("down");
  });
});

describe("PF-09 text is returned as stored", () => {
  it("returns a change and a policy title exactly as the seed holds them", async () => {
    const run = harness.newRun("feeds");
    const token = run.token(FEEDS_SERVICE_PERSONA_ID);
    const stored = (itemId: string) => feedsSeed().records.find((record) => record.itemId === itemId)!.realInterfaceForm;

    const people = await harness.call(run, "GET", peopleQuery(ORG, -5), token);
    const change = (people.body as { items: Array<Record<string, unknown>> }).items[0];
    expect(change.positionTitle).toBe(stored("PACK-ITEM-710043").positionTitle);
    expect(change.personName).toBe(stored("PACK-ITEM-710043").personName);

    const policy = await harness.call(run, "GET", policyQuery(-60), token);
    const item = (policy.body as { items: Array<Record<string, unknown>> }).items[0];
    expect(item.title).toBe(stored("PACK-ITEM-720001").title);
  });
});

describe("PF-10 a malformed request (FR-022)", () => {
  it("answers 400 to a missing or non-UUID-v4 x-request-id and still logs it", async () => {
    const run = harness.newRun("feeds");
    const token = run.token(FEEDS_SERVICE_PERSONA_ID);
    expect((await harness.call(run, "GET", peopleQuery(ORG, -30), token, { headers: { "x-request-id": null } })).status).toBe(400);
    expect((await harness.call(run, "GET", peopleQuery(ORG, -30), token, { headers: { "x-request-id": "not-a-uuid" } })).status).toBe(400);
    expect(harness.feedsMock.requestLog(run.runId).map((entry) => entry.status)).toEqual([400, 400]);
  });

  it("answers 400 to an undeclared query parameter, a missing required one and a `limit` out of range", async () => {
    const run = harness.newRun("feeds");
    const token = run.token(FEEDS_SERVICE_PERSONA_ID);
    expect((await harness.call(run, "GET", peopleQuery(ORG, -30, "&colour=red"), token)).status).toBe(400);
    expect((await harness.call(run, "GET", "/directory/people", token)).status).toBe(400);
    expect((await harness.call(run, "GET", peopleQuery(ORG, -30, "&limit=0"), token)).status).toBe(400);
    expect((await harness.call(run, "GET", peopleQuery(ORG, -30, "&limit=201"), token)).status).toBe(400);
    expect((await harness.call(run, "GET", "/policy/consultations?status=closed", token)).status).toBe(400);
  });

  it("answers 400 to an undeclared body field or an unknown mode, and 413 to a body over 4 KiB", async () => {
    const run = harness.newRun("feeds");
    const tester = run.token(TEST_PERSONA_ID);
    expect((await harness.call(run, "PUT", "/directory/feed-mode", tester, { body: { mode: "normal", extra: 1 } })).status).toBe(400);
    expect((await harness.call(run, "PUT", "/directory/feed-mode", tester, { body: { mode: "sideways" } })).status).toBe(400);
    const tooLarge = JSON.stringify({ mode: "normal", padding: "x".repeat(5000) });
    expect((await harness.call(run, "PUT", "/directory/feed-mode", tester, { rawBody: tooLarge })).status).toBe(413);
  });
});

describe("SIM-MCK-06 reset", () => {
  it("returns the run to its seed: the feed mode is normal again and the log is empty", async () => {
    const run = harness.newRun("feeds");
    const tester = run.token(TEST_PERSONA_ID);
    await harness.call(run, "PUT", "/directory/feed-mode", tester, { body: { mode: "person_not_in_hub" } });
    expect(harness.manager.reset(run.runId, TEST_PERSONA_ID)).toBe(true);
    const status = await harness.call(run, "GET", "/status", tester);
    expect(status.body).toMatchObject({ feedMode: "normal", requests: [], faultMode: "none" });
  });
});

describe("bad_data breaks the contract on purpose (T-CTR-01, SIM-MCK-05)", () => {
  it("answers 200 with a body that fails the contract", async () => {
    const run = harness.newRun("feeds");
    harness.setFault(run, "bad_data");
    const reply = await harness.call(run, "GET", peopleQuery(ORG, -30), run.token(FEEDS_SERVICE_PERSONA_ID), { expectContractFailure: true });
    expect(reply.status).toBe(200);
    expect(reply.contractErrors.length).toBeGreaterThan(0);
  });
});

describe("T-SEED-02 a seed of another pack version is refused at run creation (SYN-SEED-04)", () => {
  it("refuses a copy of the feeds seed built from another pack version, and accepts the real one", () => {
    const folder = mkdtempSync(join(tmpdir(), "srih-feeds-seed-"));
    cpSync("data/synthetic/seeds/sys-013.json", join(folder, "sys-013.json"));
    expect(loadMockSeed("sys-013", { seedsFolder: folder }).seedName).toBe("sys-013");

    const changed = JSON.parse(readFileSync(join(folder, "sys-013.json"), "utf8")) as { packVersion: string };
    changed.packVersion = "0.0.1";
    writeFileSync(join(folder, "sys-013.json"), JSON.stringify(changed));
    expect(() => loadMockSeed("sys-013", { seedsFolder: folder })).toThrow(/pack version/);
  });
});
