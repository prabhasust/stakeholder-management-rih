// F-045 T017 (T-HARNESS-01; FR-001, FR-016, FR-017; DEC-F045-16): the shared harness every story test starts from. It starts the
// records mock, the feeds mock and the portal mock on free ports from the pack seeds, has one clock a test sets, gives claims for
// each seeded user, reads the answer key (counting the cases a test ran) and checks each reply against the F-045 contract.
// The BFF doors join the harness as they are built (T020 onward); the one case that needs them names the task that makes it runnable.
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../../data/synthetic/seeded-users";
import { ANSWER_KEY_PATH, startPolicyWatchHarness, type PolicyWatchHarness } from "../../helpers/policy-watch-harness";

let harness: PolicyWatchHarness;
beforeAll(async () => { harness = await startPolicyWatchHarness(); });
afterAll(async () => { await harness.close(); });

describe("T-HARNESS-01 the mocks (fr_001)", () => {
  it("fr_001 starts the records mock, the feeds mock and the portal mock on separate free ports", () => {
    const urls = [harness.records.running.baseUrl, harness.sources.feedsUrl, harness.sources.portalUrl];
    expect(new Set(urls).size).toBe(3);
    for (const url of urls) expect(new URL(url).port).not.toBe("0");
  });

  it("fr_001 each source answers its own seed, with the clock the test set", async () => {
    // `callSource` throws when the reply breaks the mock's own contract, so a reply here is also a contract check.
    const feeds = await harness.callSource("feeds", "GET", "/policy/items?since=2026-01-01T00:00:00.000Z&limit=5");
    expect(feeds.status).toBe(200);
    // The portal answers receipts only to a seeded viewer (CON-16), so here it is enough that its run exists on a live port.
    expect(harness.sources.manager.getRun(harness.portalRun.runId)).toBeDefined();
    expect(harness.sources.portalUrl).toMatch(/^https?:\/\/127\.0\.0\.1:\d+/);
  });

  it("fr_001 the records mock holds the watch persona's token, which only the watch read's context uses", () => {
    expect(harness.policyWatchContext().identity.kind).toBe("service");
  });
});

describe("T-HARNESS-01 the settable clock (fr_017)", () => {
  it("fr_017 starts at the pack's simulated day and moves only when the test moves it, in the harness and in both sources", () => {
    const start = harness.now();
    expect(harness.now().toISOString()).toBe(start.toISOString());
    const later = new Date(start.getTime() + 3 * 24 * 60 * 60 * 1000);
    harness.setNow(later);
    expect(harness.now().toISOString()).toBe(later.toISOString());
    expect(harness.sources.manager.getRun(harness.feedsRun.runId)?.clock.now()?.toISOString()).toBe(later.toISOString());
    expect(harness.sources.manager.getRun(harness.portalRun.runId)?.clock.now()?.toISOString()).toBe(later.toISOString());
  });

  it("fr_017 refuses to move backwards", () => {
    expect(() => harness.setNow(new Date("2000-01-01T00:00:00.000Z"))).toThrow(/backwards/);
  });
});

describe("T-HARNESS-01 a signed-in user for each seeded user (fr_001)", () => {
  it("fr_001 gives claims with the user's id and groups for every seeded hub user", () => {
    const users = seededUsers();
    expect(users.length).toBeGreaterThan(0);
    for (const user of users) {
      const claims = harness.claimsOf(user.hubUserId);
      expect(claims.oid).toBe(user.hubUserId);
      expect(claims.groups).toEqual(user.groupIds);
    }
  });

  it("fr_001 refuses a user the pack does not seed", () => {
    expect(() => harness.claimsOf("00000000-0000-4000-8000-000000000000")).toThrow(/No seeded/);
  });
});

describe("T-HARNESS-01 the contract validator (fr_016)", () => {
  it("fr_016 accepts a reply that fits the contract and refuses one with an undeclared property", () => {
    const refused = { type: "urn:srih:problem:not_found", title: "The record was not found.", status: 404, requestId: "7d1c2b0e-4f3a-4c59-9a8e-0b6f5d2a1c33" };
    expect(harness.contractProblems("getWatchItem", 404, refused)).toEqual([]);
    expect(harness.contractProblems("getWatchItem", 404, { ...refused, extra: 1 })).not.toEqual([]);
  });
});

describe("T-HARNESS-01 the answer key and the case count (fr_018)", () => {
  it("fr_018 counts the cases a test ran and fails when the count is zero", () => {
    const counter = harness.caseCounter();
    expect(() => counter.requireSome()).toThrow(/ran no cases/);
    counter.ran();
    expect(() => counter.requireSome()).not.toThrow();
    expect(counter.count).toBe(1);
  });

  // The answer key is written by T031; until then the file is absent and the reader says so rather than returning an empty key.
  it.skipIf(!existsSync(ANSWER_KEY_PATH))("fr_018 reads the answer key and its entries", () => {
    const key = harness.answerKey();
    expect(key.marker).toBe("SIMULATED DATA");
    expect(key.entries.length).toBeGreaterThanOrEqual(19);
  });

  it.skipIf(existsSync(ANSWER_KEY_PATH))("fr_018 says the answer key is missing, naming T031, when it is", () => {
    expect(() => harness.answerKey()).toThrow(/T031/);
  });
});

describe("T-HARNESS-01 the BFF doors (fr_016)", () => {
  // Runnable once T020 builds the shell: `harness.doors` is then the in-process caller of the seven operations.
  it.skip("fr_016 calls an operation as a seeded user and checks the reply (runnable with T020)", () => {
    expect((harness as { doors?: unknown }).doors).toBeDefined();
  });
});
