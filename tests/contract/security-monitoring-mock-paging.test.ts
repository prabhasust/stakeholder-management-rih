// Paging of the monitoring mock's list routes (contract: pageSize, pageToken, nextPageToken).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BackendRouter } from "../../mocks/shared/backend-router";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { mountSecurityMonitoringMock } from "../../mocks/sys-011-security-monitoring";
import { startRun } from "../support/conformance-harness";
import { targetFacts } from "../support/conformance-targets";
import { eventOf, timeAfter } from "../support/security-event-fixtures";
import { startMockServer, type RunningMockServer } from "../support/start-mock-server";

const facts = targetFacts["security-monitoring"];
let server: RunningMockServer;

beforeAll(async () => {
  const backendRouter = new BackendRouter();
  const manager = new MockRunManager();
  mountSecurityMonitoringMock(backendRouter, manager);
  server = await startMockServer({ backendRouter, manager });
});
afterAll(async () => {
  await server.stop();
});

type Query = Record<string, string | undefined>;

async function getEvents(run: { runAddress: string; bearer: string }, query: Query) {
  const parameters = new URLSearchParams(Object.entries(query).flatMap(([name, value]) => (value === undefined ? [] : [[name, value]])));
  const response = await fetch(`${run.runAddress}/siem/events?${parameters}`, { headers: { authorization: `Bearer ${run.bearer}` } });
  return { status: response.status, body: await response.json() as { events: { record: { id: string } }[]; nextPageToken?: string } };
}

describe("TS-MOCK-01: the list of received events is paged", () => {
  it("gives a page, then the next page by the marker it issued, and no marker on the last page", async () => {
    const run = await startRun(facts, server.baseUrl);
    const events = [1, 2, 3].map((number) => eventOf({ record: { table: "pack_item", id: `ITEM-${number}` }, time: timeAfter(number) }));
    await fetch(`${run.runAddress}/siem/events`, {
      method: "POST",
      headers: { authorization: `Bearer ${run.bearer}`, "content-type": "application/json" },
      body: JSON.stringify(events),
    });

    const first = await getEvents(run, { "pageSize": "2" });
    const second = await getEvents(run, { "pageSize": "2", "pageToken": first.body.nextPageToken });

    expect(first.body.events.map((event) => event.record.id)).toEqual(["ITEM-1", "ITEM-2"]);
    expect(first.body.nextPageToken).toBeDefined();
    expect(second.body.events.map((event) => event.record.id)).toEqual(["ITEM-3"]);
    expect(second.body.nextPageToken).toBeUndefined();
  });

  it("refuses a marker this mock did not issue, and a parameter the contract does not declare", async () => {
    const run = await startRun(facts, server.baseUrl);

    expect((await getEvents(run, { "pageToken": "test-only-made-up" })).status).toBe(400);
    expect((await getEvents(run, { "pageSize": "0" })).status).toBe(400);
    expect((await getEvents(run, { "colour": "red" })).status).toBe(400);
  });
});
