// F-016 T036 and T039 (TS-32; NFR-PERF-10): the store calls one request makes, counted in the records mock's request log
// by the request id, for a person's timeline page, an organisation's, one interaction and one create. The budgets are
// nfr-verification-plan.md's, raised for person (10) and organisation (11) by ADR-F021-08: getInteraction 8, a write 6. The counts are written to
// test-results/interaction-store-calls.json so the figures can be recorded as measured, never guessed.
// F-006's access-log writes are bookkeeping that follows the reads and are not counted (as in the organisation test).
import { mkdirSync, writeFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { WebApiClient } from "../../connectors/record-store/web-api-client";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, keyTimelines } from "../support/interaction-doors";
import { activeRole, creators, interactionWrites, newInteractionBody } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";
import { writeInternalPerson } from "../support/register-writes";
import { seededUsers } from "../../data/synthetic/seeded-users";

// person and organisation were 8 and 14 until F-021's commitments joined the timeline. Measured on 10 Dec 2026, after
// CR-F021-12 skipped the interaction read for commitment links: 10 and 11 (ADR-F021-08).
const BUDGET = { person: 10, organisation: 11, getInteraction: 8, write: 6 };
const measured: Record<string, { calls: number; byKind: Record<string, number>; connectorCalls: string[] }> = {};

let system: StartedSystem;
/** Each request the CON-08 client sends, by request id: path, selected fields and filter, so a count over budget names its reads. */
const sent: Array<{ requestId: string; line: string }> = [];
const send = WebApiClient.prototype.send;
vi.spyOn(WebApiClient.prototype, "send").mockImplementation(function (this: WebApiClient, request) {
  const query = request.query ?? {};
  sent.push({ requestId: request.requestIdentifier, line: `${request.method} ${request.path.replace("/api/data/v9.2/", "")} ${query.$select ?? ""} | ${(query.$filter ?? "").slice(0, 160)}` });
  return send.call(this, request);
});
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/interaction-store-calls.json", `${JSON.stringify({ budget: BUDGET, measured }, null, 2)}\n`);
  await system?.stop();
}, 60_000);

function countFor(label: string, requestId: string): number {
  const byKind: Record<string, number> = {};
  for (const entry of system.records.requestLog()) {
    // A change set is one call (the plan counts "one change set"); the mock also logs each write inside it as `:write:`.
    if (entry.requestIdentifier !== requestId || entry.fieldNames.includes("srih_requestid") || entry.outcome.includes(":write:")) continue;
    // The fields asked for say which table was read, so a count over budget names the reads that made it.
    const kind = `${entry.outcome} ${entry.fieldNames.slice(0, 6).join(",")}`;
    byKind[kind] = (byKind[kind] ?? 0) + 1;
  }
  const calls = Object.values(byKind).reduce((sum, count) => sum + count, 0);
  measured[label] = { calls, byKind, connectorCalls: sent.filter((one) => one.requestId === requestId).map((one) => one.line) };
  return calls;
}

const timelineOf = (recordType: "person" | "organisation") =>
  keyTimelines().filter((timeline) => timeline.recordType === recordType && timeline.expect === "ok").sort((a, b) => b.entries.length - a.entries.length)[0];

describe("TS-32 store calls per door (NFR-PERF-10)", () => {
  for (const recordType of ["person", "organisation"] as const) {
    it(`nfr_perf_10 one page of a ${recordType}'s timeline stays within ${BUDGET[recordType]} store calls`, async () => {
      const timeline = timelineOf(recordType);
      const reply = await interactionDoors.getTimeline(system, await system.tokenFor(timeline.seededUser), { recordType, recordId: timeline.recordId, pageSize: 25 });
      expect(reply.status, reply.text).toBe(200);
      expect(countFor(`${recordType}Timeline`, reply.requestId)).toBeLessThanOrEqual(BUDGET[recordType]);
    }, 60_000);
  }

  it("nfr_perf_10 one create and its page stay within their budgets", async () => {
    const user = creators()[0];
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user));
    expect(created.status, created.text).toBe(201);
    expect(countFor("createInteraction", created.requestId)).toBeLessThanOrEqual(BUDGET.write);
    const page = await interactionWrites.get(system, token, String(created.body.id));
    expect(page.status, page.text).toBe(200);
    expect(countFor("getInteraction", page.requestId)).toBeLessThanOrEqual(BUDGET.getInteraction);
  }, 60_000);

  // A person who may not edit makes the page ask who owns the linked stakeholders (Q6), which must not cost a read a person.
  it("nfr_perf_10 the page of an interaction the user may not edit stays within its budget", async () => {
    const creator = creators()[0];
    const created = await interactionWrites.create(system, await system.tokenFor(creator), newInteractionBody(creator));
    expect(created.status, created.text).toBe(201);
    // A draft is its owner's alone, so it is confirmed before anyone else can open it.
    const confirmed = await interactionWrites.confirm(system, await system.tokenFor(creator), String(created.body.id), { version: String(created.body.version) });
    expect(confirmed.status, confirmed.text).toBe(200);
    for (const { hubUserId } of seededUsers()) {
      const page = await interactionWrites.get(system, await system.tokenFor(hubUserId), String(created.body.id));
      const actions = page.body.interactionActions as { mayEdit: boolean } | undefined;
      if (page.status !== 200 || actions?.mayEdit !== false) continue;
      expect(countFor("getInteractionNoEdit", page.requestId)).toBeLessThanOrEqual(BUDGET.getInteraction);
      return;
    }
    throw new Error("No seeded user can open this interaction without being able to edit it.");
  }, 60_000);

  it("nfr_perf_10 the page of an interaction whose owner is one of its people stays within its budget", async () => {
    const creator = creators()[0];
    const ownPerson = await writeInternalPerson(system, { hubUser: creator, givenName: "Synthetic", familyName: "Owner" });
    const token = await system.tokenFor(creator);
    const body = newInteractionBody(creator);
    const [external] = body.people as Array<{ person: string; role: string }>;
    const created = await interactionWrites.create(system, token, { ...body, people: [external, { person: ownPerson, role: activeRole("client").id }] });
    expect(created.status, created.text).toBe(201);
    const page = await interactionWrites.get(system, token, String(created.body.id));
    expect(page.status, page.text).toBe(200);
    expect(countFor("getInteractionOwnerLinked", page.requestId)).toBeLessThanOrEqual(BUDGET.getInteraction);
  }, 60_000);
});
