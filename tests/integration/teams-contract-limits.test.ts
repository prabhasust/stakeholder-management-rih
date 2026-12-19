// F-032 T066 (T-MODE-07 to T-MODE-09; FR-023, FR-028, NFR-005, NFR-PERF-10): the connector specification states the items a reviewer
// checks (E12); one contract file is used by the mock and by the tests, and the connector's body passes it with no Teams type
// reaching the caller; the connector's test-only request limit holds extra calls back and loses none.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { TEAMS_PORT_CAPABILITIES } from "../../connectors/teams/port";
import { startTeamsHarness, type TeamsHarness } from "../support/teams-connector-harness";

const CONTRACT_PATH = "specs/032-notifications/contracts/teams-activity-graph.openapi.yaml";

describe("T-MODE-07 the specification states the required items", () => {
  const specification = readFileSync("connectors/teams/SPEC.md", "utf8");
  const connectorSpecification = readFileSync("specs/032-notifications/connector-specifications/CON-04.md", "utf8");
  it.each(["CON-04", "simulated", "sandbox", "Australia", "TLS"])("fr_023 names %s", (word) => {
    expect(`${specification}\n${connectorSpecification}`).toContain(word);
  });
  it("fr_023 states the data classes, the limits and the error mapping", () => {
    expect(connectorSpecification).toMatch(/general/);
    expect(connectorSpecification).toMatch(/8,?000/);
    expect(connectorSpecification).toMatch(/throttled/);
  });
});

describe("T-MODE-08 one contract file, and no Teams type reaches the caller", () => {
  let harness: TeamsHarness;
  beforeAll(async () => { harness = await startTeamsHarness(); });
  afterAll(async () => { await harness.close(); });

  it("fr_028 the body the connector sent passes the contract the mock is built from", async () => {
    const contract = loadOpenApiContract(CONTRACT_PATH);
    expect(readFileSync("mocks/teams/server.ts", "utf8")).toContain(CONTRACT_PATH);
    const result = await harness.connector.sendNotification({ requestId: "f032-lim-08" }, { recipient: harness.hubUsers[0], kind: "risk-escalated" });
    expect(result.status).toBe("success");
    const sent = harness.mock.requestLog(harness.runId).find((entry) => entry.requestId === "f032-lim-08");
    expect(contract.validate("ActivityNotification", sent?.body)).toEqual([]);
  });

  it("fr_028 the caller gets the hub's result shape only: a time, never a Graph body or header", async () => {
    const result = await harness.connector.sendNotification({ requestId: "f032-lim-08b" }, { recipient: harness.hubUsers[0], kind: "risk-escalated" });
    expect(result.status).toBe("success");
    if (result.status === "success") expect(Object.keys(result.value)).toEqual(["sentAt"]);
    expect(harness.connector.capabilities()).toEqual([...TEAMS_PORT_CAPABILITIES]);
  });
});

describe("T-MODE-09 the test-only limit holds back extra calls and loses none", () => {
  it("nfr_perf_10 a call over the limit is held back with a wait and sends nothing; after the wait it goes, so every message arrives once", async () => {
    // The connector's limiter counts each user at half the configured limit: 2 a second gives 1 a second.
    const harness = await startTeamsHarness({ connector: { requestLimit: { requests: 2, unit: "second" } } });
    try {
      const [first, second] = harness.hubUsers;
      const one = await harness.connector.sendNotification({ requestId: "f032-lim-09a" }, { recipient: first, kind: "owner-changed" });
      const held = await harness.connector.sendNotification({ requestId: "f032-lim-09b" }, { recipient: first, kind: "owner-changed" });
      expect(one.status).toBe("success");
      expect(held).toMatchObject({ status: "failure", error: { category: "throttled" } });
      expect(harness.mock.messagesOf(harness.runId, first)).toHaveLength(1);
      // The held-back call is told how long to wait; nothing was queued or dropped on the connector's side.
      const wait = held.status === "failure" ? held.error.retryAfterMilliseconds ?? 0 : 0;
      expect(wait).toBeGreaterThan(0);
      await new Promise((resolve) => setTimeout(resolve, wait + 50));
      const again = await harness.connector.sendNotification({ requestId: "f032-lim-09b" }, { recipient: first, kind: "owner-changed" });
      expect(again.status).toBe("success");
      // Why a whole window and not `wait` again: `wait` was what was left of the window after the first call. The send above opened a new
      // window, so a slow run (the offline run) that makes `wait` shorter than the window would send into it. 1 a second is a 1000 ms window.
      await new Promise((resolve) => setTimeout(resolve, 1000 + 50));
      expect((await harness.connector.sendNotification({ requestId: "f032-lim-09c" }, { recipient: second, kind: "owner-changed" })).status).toBe("success");
      expect(harness.mock.messagesOf(harness.runId, first)).toHaveLength(2);
      expect(harness.mock.messagesOf(harness.runId, second)).toHaveLength(1);
    } finally {
      await harness.close();
    }
  });
});
