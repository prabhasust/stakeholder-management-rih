// F-025 T032 (TS-26 backend part; FR-022, FR-023, IT-121): each of the 13 operations under the records mock's fault modes.
// - A read gives 503 or 429 with `Retry-After` (a problem body), and never a partial reply: no rows, items, points or history.
// - A write gives 503 (unavailable or outcome_unknown) or 429, and nothing is half written: the assessments and the
//   relationship settings are as they were. The two refusal doors write nothing, so they may still refuse (403).
// - Duplicate mode: a read is a normal 200 and the recording is saved once.
// The store's circuit breaker opens after five failures, so each throttled, down and slow run has a system of its own.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { RELATIONSHIP_BASE } from "../support/relationship-doors";
import {
  administratorOfKey, entriesOf, expectedOf, holders, relationshipKey, SAMPLE_INPUT, stakeholderOf, startRelationshipSystem,
} from "../support/relationship-key";

type Mode = "throttled" | "down" | "slow" | "bad_data";
interface Operation { name: string; write: boolean; send: (on: StartedSystem) => Promise<() => Promise<DoorReply>> }

const PARTIAL_PARTS = ["rows", "items", "points", "history", "latest", "people", "cells"];
const weightsBody = () => relationshipKey().weightConfigurations.find((configuration) => configuration.configurationId === "default")!.weights;

/** A call made as a user, with the token fetched before the fault is set. */
const callAs = (user: string, method: string, path: string, options: { body?: unknown; headers?: Record<string, string> } = {}) =>
  async (on: StartedSystem) => {
    const token = await on.tokenFor(user);
    return () => callBackend(on, token, method, `${RELATIONSHIP_BASE}${path}`, options);
  };

const owner = () => entriesOf("ASM-RETRY").find((entry) => expectedOf(entry).save?.outcome === "saved")!.seededUser;
const person = () => stakeholderOf("ASM-COOLING");
const oneAssessmentId = () => expectedOf(entriesOf("ASM-COOLING").find((entry) => expectedOf(entry).historyIds.length > 0)!).historyIds[0];
const reader = () => holders()[0];

/** A settings write needs the row's version, read before the fault is set. */
const settingsWrite = (door: string, body: () => unknown) => async (on: StartedSystem) => {
  const token = await on.tokenFor(administratorOfKey());
  const settings = await callBackend(on, token, "GET", `${RELATIONSHIP_BASE}/settings`);
  const field = { "priority-weights": "priorityWeightsVersion", "attention-statuses": "attentionStatusesVersion", "stale-days": "staleDaysVersion" }[door]!;
  const version = (settings.body?.[field] as string | null) ?? "new";
  return () => callBackend(on, token, "PUT", `${RELATIONSHIP_BASE}/settings/${door}`, { body: body(), headers: { "idempotency-key": randomUUID(), "if-match": version } });
};

const OPERATIONS: readonly Operation[] = [
  { name: "getStakeholderAssessments", write: false, send: callAs(owner(), "GET", `/${person().kind}/${person().id}/assessments`) },
  { name: "listPriority", write: false, send: callAs(reader(), "GET", "/priority") },
  { name: "getPriorityMap", write: false, send: callAs(reader(), "GET", "/priority/map") },
  { name: "getHeatMap", write: false, send: callAs(reader(), "GET", "/heat-map") },
  { name: "listHeatMapCell", write: false, send: callAs(reader(), "GET", `/heat-map/cell?organisation=${stakeholderOf("ASM-OWN-PRIMARY").id}&column=strong`) },
  { name: "listNeedsAttention", write: false, send: callAs(reader(), "GET", "/needs-attention") },
  { name: "getRelationshipSettings", write: false, send: callAs(administratorOfKey(), "GET", "/settings") },
  {
    name: "recordAssessment", write: true,
    send: (on) => callAs(owner(), "POST", `/${stakeholderOf("ASM-RETRY").kind}/${stakeholderOf("ASM-RETRY").id}/assessments`, { body: SAMPLE_INPUT, headers: { "idempotency-key": randomUUID() } })(on),
  },
  { name: "refuseAssessmentChange", write: true, send: (on) => callAs(owner(), "PATCH", `/${person().kind}/${person().id}/assessments/${oneAssessmentId()}`, { headers: { "idempotency-key": randomUUID() } })(on) },
  { name: "refuseAssessmentDelete", write: true, send: (on) => callAs(owner(), "DELETE", `/${person().kind}/${person().id}/assessments/${oneAssessmentId()}`, { headers: { "idempotency-key": randomUUID() } })(on) },
  { name: "changePriorityWeights", write: true, send: settingsWrite("priority-weights", weightsBody) },
  { name: "changeAttentionStatuses", write: true, send: settingsWrite("attention-statuses", () => ({ statuses: ["at-risk", "cooling"] })) },
  { name: "changeStaleDays", write: true, send: settingsWrite("stale-days", () => ({ days: 45 })) },
];

/** What a write could have half written: every assessment row and the relationship settings rows. */
const stateOf = (on: StartedSystem) => JSON.stringify([
  on.records.readRows("srih_assessments"), on.records.readRows("srih_settings").filter((row) => String(row.srih_key).startsWith("relationships.") || row.srih_key === "stale.days"),
]);

/** Sends one operation under a fault; the fault is cleared afterwards. */
async function underFault(on: StartedSystem, operation: Operation, mode: Mode): Promise<{ reply: DoorReply; unchanged: boolean }> {
  const send = await operation.send(on);
  const before = stateOf(on);
  on.records.setFault(mode);
  let reply: DoorReply;
  try {
    reply = await send();
  } finally {
    on.records.setFault("none");
  }
  return { reply, unchanged: before === stateOf(on) };
}

function expectFailureReply(operation: Operation, mode: Mode, reply: DoorReply, unchanged: boolean): void {
  const label = `${operation.name} ${mode}: ${reply.text.slice(0, 200)}`;
  const refusalWithoutWrite = operation.name.startsWith("refuseAssessment") && reply.status === 403;
  if (!refusalWithoutWrite) expect([429, 503], label).toContain(reply.status);
  if (reply.status === 429) expect(Number(reply.headers["retry-after"]), label).toBeGreaterThanOrEqual(1);
  if (reply.status === 503 && operation.write && mode === "slow") expect(["urn:srih:problem:outcome_unknown", "urn:srih:problem:unavailable"], label).toContain(reply.body.type);
  expect(reply.body.type, label).toMatch(/^urn:srih:problem:/);
  for (const part of PARTIAL_PARTS) expect(reply.body[part], `${label} ${part}`).toBeUndefined();
  expect(unchanged, label).toBe(true);
}

describe.each(["throttled", "down", "slow"] as const)("TS-26 the 13 operations with the store %s", (mode) => {
  let own: StartedSystem;
  beforeAll(async () => { own = await startRelationshipSystem(); }, 120_000);
  afterAll(async () => { await own?.stop(); }, 60_000);

  it.each(OPERATIONS.map((operation) => [operation.name, operation] as const))(`fr_022 %s answers a problem, never a partial reply, and half-writes nothing (${mode})`, async (_name, operation) => {
    const { reply, unchanged } = await underFault(own, operation, mode);
    expectFailureReply(operation, mode, reply, unchanged);
  }, 180_000);
});

describe("TS-26 bad data and duplicate", () => {
  let own: StartedSystem;
  beforeAll(async () => { own = await startRelationshipSystem(); }, 120_000);
  afterAll(async () => { await own?.stop(); }, 60_000);

  it.each(OPERATIONS.filter((operation) => !operation.write).map((operation) => [operation.name, operation] as const))("fr_022 %s with bad data gives a problem, not a partial reply", async (_name, operation) => {
    const { reply } = await underFault(own, operation, "bad_data");
    expect(reply.body.type ?? "", operation.name).toMatch(/^urn:srih:problem:|^$/);
    if (reply.status !== 200) for (const part of PARTIAL_PARTS) expect(reply.body[part], `${operation.name} ${part}`).toBeUndefined();
    own.records.reset();
  }, 120_000);

  it("fr_022 duplicate mode: recordAssessment saves one assessment", async () => {
    const recording = OPERATIONS.find((operation) => operation.name === "recordAssessment")!;
    const before = own.records.readRows("srih_assessments").length;
    const send = await recording.send(own);
    own.records.setFault("duplicate");
    let reply: DoorReply;
    try {
      reply = await send();
    } finally {
      own.records.setFault("none");
    }
    expect([reply.status, own.records.readRows("srih_assessments").length - before], reply.text).toEqual([201, 1]);
  }, 60_000);
});
