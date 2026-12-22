// F-032 T050 (T-CON-04 to T-CON-07, T-CON-09; FR-020, FR-029, SIM-CON-04, SIM-CON-05, SIM-MCK-05): the Teams connector against the
// mock in each fault mode. Throttled waits at least the retry time; slow gives `timeout`; down opens the breaker; a malformed
// reply gives `bad_data`; health reports the mock's state; every failure is one of the shared errors. A failed send is never
// reported as sent. Limits are the approved ones (8,000 ms attempt, 2 retries, 500 ms back-off, 5 failures, 30,000 ms open),
// lowered only where a test would otherwise wait seconds.
import { describe, expect, it } from "vitest";
import { SHARED_ERROR_CATEGORIES } from "../../connectors/shared/result";
import { TEAMS_LIMITS } from "../../connectors/teams/settings";
import { startTeamsHarness } from "../support/teams-connector-harness";

const reminder = { kind: "commitment-reminder" as const };
const context = (requestId: string) => ({ requestId });
const KNOWN = [...SHARED_ERROR_CATEGORIES, "not_allowed"];

describe("the approved limits (SIM-CON-04)", () => {
  it("are 8,000 ms per attempt, 2 retries, 500 ms back-off, and a breaker of 5 failures open for 30,000 ms", () => {
    expect(TEAMS_LIMITS).toMatchObject({ attemptTimeoutMilliseconds: 8_000, retryLimit: 2, backOffMilliseconds: 500, breakerFailureThreshold: 5, breakerOpenMilliseconds: 30_000 });
  });
});

describe("T-CON-04 throttled", () => {
  it("waits at least the retry time between attempts, then returns `throttled` and is never reported sent", async () => {
    const h = await startTeamsHarness({ mock: { retryAfterSeconds: 1 } });
    try {
      h.manager.setFault(h.runId, "throttled");
      const started = Date.now();
      const result = await h.connector.sendNotification(context("f032-thr-1"), { recipient: h.hubUsers[0], ...reminder });
      // Two retries, each after at least the 1 second Retry-After the mock sent.
      expect(Date.now() - started).toBeGreaterThanOrEqual(2000);
      expect(result).toMatchObject({ status: "failure", error: { category: "throttled", retryable: true } });
      expect(h.mock.messagesOf(h.runId, h.hubUsers[0]).filter((message) => message.origin === "hub")).toEqual([]);
    } finally {
      await h.close();
    }
  }, 20_000);

  it("after the wait, logs one message when the mock lets the repeat through", async () => {
    const h = await startTeamsHarness({ mock: { requestLimit: { requests: 1, perMilliseconds: 1000, retryAfterSeconds: 1 } } });
    try {
      expect((await h.connector.sendNotification(context("f032-thr-2a"), { recipient: h.hubUsers[0], ...reminder })).status).toBe("success");
      const started = Date.now();
      const second = await h.connector.sendNotification(context("f032-thr-2b"), { recipient: h.hubUsers[1], ...reminder });
      expect(second.status).toBe("success");
      expect(second.retryCount).toBeGreaterThanOrEqual(1);
      expect(Date.now() - started).toBeGreaterThanOrEqual(1000);
      const log = h.mock.requestLog(h.runId);
      expect(log.filter((entry) => entry.requestId === "f032-thr-2b").map((entry) => entry.outcome)).toEqual(["429", "204"]);
      expect(h.mock.messagesOf(h.runId, h.hubUsers[1]).filter((message) => message.origin === "hub")).toHaveLength(1);
    } finally {
      await h.close();
    }
  }, 20_000);
});

describe("T-CON-05 slow", () => {
  it("returns `timeout` when no reply comes within the attempt limit", async () => {
    const h = await startTeamsHarness({ mock: { slowDelayMilliseconds: 600 }, connector: { lowerLimits: { attemptTimeoutMilliseconds: 100, backOffMilliseconds: 10 } } });
    try {
      h.manager.setFault(h.runId, "slow");
      const result = await h.connector.sendNotification(context("f032-slow"), { recipient: h.hubUsers[0], ...reminder });
      expect(result).toMatchObject({ status: "failure", error: { category: "timeout", retryable: true } });
    } finally {
      await h.close();
    }
  }, 20_000);
});

describe("T-CON-06 down", () => {
  it("returns `unavailable`, opens the breaker after five failed sends, and then reaches the mock no more", async () => {
    const h = await startTeamsHarness({ connector: { lowerLimits: { backOffMilliseconds: 5 } } });
    try {
      h.manager.setFault(h.runId, "down");
      for (let call = 0; call < TEAMS_LIMITS.breakerFailureThreshold; call += 1) {
        const result = await h.connector.sendNotification(context(`f032-down-${call}`), { recipient: h.hubUsers[0], ...reminder });
        expect(result).toMatchObject({ status: "failure", error: { category: "unavailable" } });
      }
      expect((await h.connector.health()).breaker).toBe("open");
      const reached = h.mock.requestLog(h.runId).length;
      const refused = await h.connector.sendNotification(context("f032-down-open"), { recipient: h.hubUsers[0], ...reminder });
      expect(refused).toMatchObject({ status: "failure", error: { category: "unavailable" } });
      expect(h.mock.requestLog(h.runId)).toHaveLength(reached);
    } finally {
      await h.close();
    }
  }, 20_000);
});

describe("T-CON-07 bad data", () => {
  it("returns `bad_data` for a reply that fails the contract, and does not retry it", async () => {
    const h = await startTeamsHarness();
    try {
      h.manager.setFault(h.runId, "bad_data");
      const result = await h.connector.sendNotification(context("f032-bad"), { recipient: h.hubUsers[0], ...reminder });
      expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", retryable: false }, retryCount: 0 });
    } finally {
      await h.close();
    }
  });
});

describe("T-CON-09 health, and every failure is a shared error", () => {
  it("reports the mock's state in each mode, and the mode it runs in", async () => {
    const h = await startTeamsHarness({ mock: { slowDelayMilliseconds: 50 }, connector: { lowerLimits: { backOffMilliseconds: 5 } } });
    try {
      for (const mode of ["none", "slow", "throttled", "bad_data", "duplicate"] as const) {
        h.manager.setFault(h.runId, mode);
        expect(await h.connector.health(), mode).toEqual({ state: "available", breaker: "closed", mode: "simulated" });
      }
      h.manager.setFault(h.runId, "down");
      for (let call = 0; call < TEAMS_LIMITS.breakerFailureThreshold; call += 1) await h.connector.sendNotification(context(`f032-h-${call}`), { recipient: h.hubUsers[0], ...reminder });
      expect(await h.connector.health()).toEqual({ state: "unavailable", breaker: "open", mode: "simulated" });
    } finally {
      await h.close();
    }
  }, 20_000);

  it("gives every failure one of the shared categories, and a diagnostic with no recipient and no text", async () => {
    const h = await startTeamsHarness({ connector: { lowerLimits: { backOffMilliseconds: 5 } } });
    try {
      h.manager.setFault(h.runId, "bad_data");
      const results = [
        await h.connector.sendNotification(context("f032-k-1"), { recipient: h.hubUsers[0], ...reminder }),
        await h.connector.sendNotification(context("f032-k-2"), { recipient: "not-a-uuid", ...reminder }),
        await h.connector.sendNotification(context("f032-k-3"), { recipient: "11111111-1111-4111-8111-111111111111", ...reminder }),
      ];
      for (const result of results) {
        expect(result.status).toBe("failure");
        if (result.status === "failure") expect(KNOWN, result.error.category).toContain(result.error.category);
      }
      expect(h.diagnostics).toHaveLength(3);
      const text = JSON.stringify(h.diagnostics);
      expect(text).not.toContain(h.hubUsers[0]);
      expect(text).not.toContain("Commitment reminder");
    } finally {
      await h.close();
    }
  });
});
