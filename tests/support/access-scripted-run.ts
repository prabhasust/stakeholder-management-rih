// Runs the answer key's scripted events (data/synthetic/answer-key/access-answer-key.json, `scriptedEvents`) against
// the backend and the real records mock, one request each, and remembers the request id each event used. The log
// tests (T080, T083, T085) read the entries each event wrote by that id and compare them with `expectedLogEntries`.
// Reads, approvals and the bulk read go through AccessControlledRecords (no record route exists yet: F-013); the
// scope change, the settings change and the log read go through their routes. Synthetic data only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { sensitivityKeyOf } from "../../mocks/record-store/columns";
import { fakeTokenFor, type AccessBackend } from "./access-backend";
import { loadRecordsSeed } from "./records-fixtures";
import { API } from "./records-mock-client";

export interface ScriptedEvent {
  eventId: string;
  hubUserId: string;
  operation: string;
  target: string;
  logWritable?: boolean;
}

export interface ExpectedLogEntry {
  eventId: string;
  action: string;
  outcome: string;
  receipt?: string;
  recordCount?: number;
  securityEvent: string;
}

interface AccessAnswerKey {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: { scriptedEvents: ScriptedEvent[]; expectedLogEntries: ExpectedLogEntry[] };
}

export const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as AccessAnswerKey;
export const scriptedEvents = answerKey.accessExpectations.scriptedEvents;
export const expectedLogEntries = answerKey.accessExpectations.expectedLogEntries;
export const reviewer = answerKey.seededHubUsers.find((user) => user.roles.includes("compliance_reviewer"))!;

export const LOG_ENTITY_SET = "srih_accesslogentries";
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;

/** The canonical table of each entity set a scripted target names. */
const TABLE_OF_ENTITY_SET: Record<string, "interaction" | "issue" | "position-version" | "person"> = {
  srih_interactions: "interaction",
  srih_issues: "issue",
  srih_positionversions: "position-version",
  contacts: "person",
};

/** The first uuid in a scripted target, or a new one for "an id no record holds". */
export function recordIdOf(target: string): string {
  return UUID.exec(target)?.[0] ?? randomUUID();
}

function tableOf(target: string): "interaction" | "issue" | "position-version" | "person" {
  const entitySet = /^[a-z_]+/.exec(target)?.[0] ?? "";
  return TABLE_OF_ENTITY_SET[entitySet];
}

export function userOf(hubUserId: string): SeededHubUserEntry {
  return answerKey.seededHubUsers.find((user) => user.hubUserId === hubUserId)!;
}

const bearerOf = (user: Pick<SeededHubUserEntry, "hubUserId" | "groupIds">) => `Bearer ${fakeTokenFor(user)}`;

/** The version (etag) and level of a record, read straight from the mock as the user, around the BFF (nothing logged). */
async function versionOf(world: AccessBackend, user: SeededHubUserEntry, entitySet: string, id: string): Promise<{ etag: string; sensitivity: string }> {
  const reply = await world.records.call(user.hubUserId, "GET", `${API}/${entitySet}(${id})?$select=srih_sensitivity`);
  return { etag: String(reply.body["@odata.etag"]), sensitivity: sensitivityKeyOf(reply.body.srih_sensitivity) ?? "general" };
}

async function runScopeChange(world: AccessBackend, event: ScriptedEvent, requestId: string): Promise<void> {
  const user = userOf(event.hubUserId);
  const id = recordIdOf(event.target);
  // The lead may read the record; the engager of the refused case may not, so the lead's view gives the version.
  const lead = answerKey.seededHubUsers.find((candidate) => candidate.roles.includes("se_lead") && candidate.clearance["retail-facing"] === "restricted")!;
  const { etag, sensitivity } = await versionOf(world, lead, "contacts", id);
  await world.backend.request(`/api/v1/records/person/${id}/scope-change`, {
    method: "POST",
    headers: { authorization: bearerOf(user), "content-type": "application/json", "idempotency-key": randomUUID(), "x-request-id": requestId },
    body: JSON.stringify({ version: etag, scope: "retail-facing", sensitivity }),
  });
}

/** Saves access.ringFencedScopes with the value it holds, so the change is logged and nothing else changes. */
async function runSettingsChange(world: AccessBackend, event: ScriptedEvent, requestId: string): Promise<void> {
  const user = userOf(event.hubUserId);
  const view = (await world.backend.request("/api/v1/access/settings", { headers: { authorization: bearerOf(user) } })).json();
  await world.backend.request("/api/v1/access/settings/access.ringFencedScopes", {
    method: "PUT",
    headers: {
      authorization: bearerOf(user), "content-type": "application/json", "if-match": view.versions["access.ringFencedScopes"],
      "idempotency-key": randomUUID(), "x-request-id": requestId,
    },
    body: JSON.stringify({ value: view.settings["access.ringFencedScopes"] }),
  });
}

async function runLogRead(world: AccessBackend, event: ScriptedEvent, requestId: string): Promise<void> {
  const query = new URLSearchParams({ record: `srih_interaction:${recordIdOf(event.target.split(" for ")[1])}` });
  await world.backend.request(`/api/v1/access-log/entries?${query.toString()}`, {
    headers: { authorization: bearerOf(userOf(event.hubUserId)), "x-request-id": requestId },
  });
}

const BULK_ISSUE_TITLE = /^Synthetic bulk issue /;

/** The change token one below the version of the first seeded bulk issue (the mock's etag is `W/"<version>"`). */
export async function tokenBeforeFirstBulkIssue(world: AccessBackend, user: SeededHubUserEntry): Promise<string> {
  const first = loadRecordsSeed().records.find((record) => BULK_ISSUE_TITLE.test(String(record.mockSeedForm.srih_title ?? "")))!;
  const { etag } = await versionOf(world, user, "srih_issues", String(first.mockSeedForm.srih_issueid));
  return String(Number(/\d+/.exec(etag)?.[0]) - 1);
}

/** A read of one record; with `logWritable: false` the log refuses writes for this one request (Story 4 scenario 10). */
async function runRead(world: AccessBackend, event: ScriptedEvent, requestId: string): Promise<void> {
  const records = world.recordsFor(userOf(event.hubUserId), requestId);
  if (event.target.startsWith("srih_issues:")) {
    // The large read: the issue change feed from just before the first bulk issue was saved returns the 101 seeded
    // bulk issues, and no other issue, in one request. The mock's change token is its row version counter.
    await records.changesSince("issue", await tokenBeforeFirstBulkIssue(world, userOf(event.hubUserId)));
    return;
  }
  if (event.logWritable === false) world.records.mock.setWritable(world.records.run.runId, LOG_ENTITY_SET, false);
  await records.read(tableOf(event.target), recordIdOf(event.target));
  world.records.mock.setWritable(world.records.run.runId, LOG_ENTITY_SET, true);
}

/** Runs one scripted event as its user, with the given request id. */
async function runEvent(world: AccessBackend, event: ScriptedEvent, requestId: string): Promise<void> {
  if (event.operation === "scope-change") return runScopeChange(world, event, requestId);
  if (event.operation === "settings-change") return runSettingsChange(world, event, requestId);
  if (event.operation === "log-read") return runLogRead(world, event, requestId);
  if (event.operation === "edit") {
    // "<target> approve": the drafting approver approves their own draft (AM-03).
    await world.recordsFor(userOf(event.hubUserId), requestId).approve(tableOf(event.target), recordIdOf(event.target), "1");
    return;
  }
  return runRead(world, event, requestId);
}

export interface ScriptedRun {
  /** The request id each event used, by event id. */
  requestIdOf: Record<string, string>;
  /** Just before the first event and just after the last, for a period query. */
  from: string;
  to: string;
}

/** Runs every scripted event in order and gives back the request ids and the period they cover. */
export async function runScriptedEvents(world: AccessBackend): Promise<ScriptedRun> {
  const requestIdOf: Record<string, string> = {};
  const from = new Date(Date.now() - 1).toISOString();
  for (const event of scriptedEvents) {
    requestIdOf[event.eventId] = randomUUID();
    await runEvent(world, event, requestIdOf[event.eventId]);
  }
  return { requestIdOf, from, to: new Date(Date.now() + 1).toISOString() };
}

/** Every entry the mock holds, as stored (test hook, around the access rules). */
export function storedEntries(world: AccessBackend): Array<Record<string, unknown>> {
  return world.records.mock.readRows(world.records.run.runId, LOG_ENTITY_SET);
}

/** The stored entries one request wrote. */
export function entriesOfRequest(world: AccessBackend, requestId: string): Array<Record<string, unknown>> {
  return storedEntries(world).filter((entry) => entry.srih_requestid === requestId);
}
