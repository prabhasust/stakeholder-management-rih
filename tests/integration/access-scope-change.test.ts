// T068 (T-SCH-01 to T-SCH-06, SC-008; FR-013, FR-014, BRU-11, FS-ACC-07): POST /api/v1/records/{table}/{id}/scope-change
// through the backend over the real records mock, and CON-08's changeScopeAndSensitivity under timeout and throttle.
// Replies are checked against contracts/access-bff.openapi.yaml. An applied change has one `scope-change` entry,
// written by the store's own step, and one permission.change keyed on the LogEntryId the store returned; a refusal is
// 403, logged and sent as access.denied, with nothing changed. Synthetic data only.
//
// pr feedback 2 (CR-F006-04): the scope change moved to F-049. Until it is built the route refuses every caller, and
// only the refusal suite and the input limits run here; the suites that prove the change itself are skipped.
//
// Not covered here, and why: the Document's derived `moveStatus` field (T-SCH-06) has no column in the Web API
// contracts (F-005's Document schema, F-006's overlay), so neither the mock nor CON-08 can carry it; this file proves the
// held move's visibility rule instead. See the T068 report.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { buildAccessEvents, type AccessEventFacts } from "../../services/bff/src/access/security-events";
import { completeMoveStandIn } from "../stand-ins/test-complete-move";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";
import { entriesWithUnlistedDetailKeys } from "../support/access-log-detail";
import { validateSchema } from "../support/contract-validator";
import { loadRecordsSeed } from "../support/records-fixtures";
import { arrangePersonWithDocument, arrangeScenarioFive } from "../support/scope-change-fixtures";
import { scopeKeyOf, sensitivityKeyOf } from "../../mocks/record-store/columns";

const CONTRACT = "specs/006-access-model/contracts/access-bff.openapi.yaml";
const LOG = "srih_accesslogentries";
/** The connector's whole budget for one call, shorter than the mock's slow delay, so `slow` is a timeout. */
const CALL_BUDGET_MILLISECONDS = 2000;
const SLOW_DELAY_MILLISECONDS = 4000;

type User = Pick<SeededHubUserEntry, "hubUserId" | "groupIds">;
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
const users = key.seededHubUsers;
const lead = users.find((user) => user.roles.includes("se_lead") && user.clearance.network === "restricted")!;
const sensitiveLead = users.find((user) => user.roles.includes("se_lead") && user.clearance.network === "sensitive")!;
const executive = users.find((user) => user.roles.includes("executive") && user.clearance.network === "restricted" && user.clearance["retail-facing"] === "restricted")!;
/** Story 3 scenario 5a: a user in each single scope and one holding both, all cleared to sensitive. */
const networkOnly = users.find((user) => user.roles.includes("engager") && user.scopes.length === 1 && user.clearance.network === "sensitive")!;
const retailOnly = users.find((user) => user.roles.includes("engager") && user.scopes.length === 1 && user.clearance["retail-facing"] === "sensitive")!;
const bothScopes = users.find((user) => user.roles.includes("executive") && user.clearance.network === "sensitive" && user.clearance["retail-facing"] === "sensitive")!;

/** The lead's token without the retail-facing scope group: an S&E lead who does not hold the target scope. */
const hubGroupScopes = JSON.parse(String(loadRecordsSeed().records.find((record) => record.mockSeedForm.srih_key === "identity.hubGroupScopes")?.mockSeedForm.srih_value)) as Array<{ groupId: string; scope: string }>;
const retailScopeGroups = hubGroupScopes.filter((entry) => entry.scope === "retail-facing").map((entry) => entry.groupId);
const leadWithoutRetail: User = { hubUserId: lead.hubUserId, groupIds: lead.groupIds.filter((groupId) => !retailScopeGroups.includes(groupId)) };

let world: AccessBackend;
beforeAll(async () => {
  world = await startAccessBackend({
    mock: { slowDelayMilliseconds: SLOW_DELAY_MILLISECONDS, retryAfterSeconds: 1 },
    connector: { callBudgetMilliseconds: CALL_BUDGET_MILLISECONDS, attemptTimeoutMilliseconds: CALL_BUDGET_MILLISECONDS },
  });
});
afterAll(async () => { await world.close(); });

const toRetailSensitive = (version: string) => ({ version, scope: "retail-facing", sensitivity: "sensitive" });
const changeScope = (user: User, table: string, id: string, body: object, headers: Record<string, string> = {}) =>
  world.backend.request(`/api/v1/records/${table}/${id}/scope-change`, {
    method: "POST",
    headers: { authorization: `Bearer ${fakeTokenFor(user)}`, "content-type": "application/json", "idempotency-key": randomUUID(), ...headers },
    body: JSON.stringify(body),
  });
const row = (entitySet: string, id: string) => world.records.mock.readRow(world.records.run.runId, entitySet, id);
const accessOfRow = (entitySet: string, id: string) => {
  const stored = row(entitySet, id);
  return { scope: scopeKeyOf(stored?.srih_scope), sensitivity: sensitivityKeyOf(stored?.srih_sensitivity) };
};
const entriesOf = (requestId: string | string[] | undefined) =>
  world.records.mock.readRows(world.records.run.runId, LOG).filter((entry) => entry.srih_requestid === requestId);
const NETWORK_GENERAL = { scope: "network", sensitivity: "general" };

// pr feedback 2 items 5 and 6 (CR-F006-04): until F-049 is built the route refuses every caller, before any store
// call, with one refusal entry and one access.denied; a repeated Idempotency-Key is refused and logged again (item 1).
describe("until F-049 the scope change route refuses every caller and changes nothing (CR-F006-04)", () => {
  it.each([
    ["an S&E lead holding both scopes", lead],
    ["an S&E lead cleared to sensitive", sensitiveLead],
    ["an S&E lead without the target scope", leadWithoutRetail],
    ["an executive", executive],
  ] as const)("fr_013 %s: 403 not_allowed, one refused scope-change entry, one access.denied, no store call", async (_case, user) => {
    const arranged = await arrangeScenarioFive(world.records);
    const eventsBefore = world.events.length;
    const sendsBefore = world.scopeChangeSends();
    const reply = await changeScope(user, "position", arranged.positionId, toRetailSensitive(arranged.positionVersion));

    expect(reply.status).toBe(403);
    expect(validateSchema(CONTRACT, "Problem", reply.json())).toEqual([]);
    expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
    expect(entriesOf(reply.headers["x-request-id"])).toEqual([expect.objectContaining({
      srih_action: "scope-change", srih_outcome: "refused", srih_receipt: "action", srih_actinguser: user.hubUserId, srih_recordids: arranged.positionId,
    })]);
    const sent = world.events.slice(eventsBefore) as AccessEventFacts[];
    expect(sent.flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()).map((event) => event.event.type))).toEqual(["access.denied"]);
    expect(world.scopeChangeSends()).toBe(sendsBefore);
    expect(accessOfRow("srih_positions", arranged.positionId)).toEqual(NETWORK_GENERAL);
    expect(accessOfRow("srih_positionversions", arranged.versionIds[0])).toEqual(NETWORK_GENERAL);
    expect(entriesWithUnlistedDetailKeys(world)).toEqual([]);
  });

  it("fr_015 a repeated Idempotency-Key is refused again and logged again, never given a kept reply", async () => {
    const arranged = await arrangeScenarioFive(world.records);
    const idempotencyKey = randomUUID();
    const body = toRetailSensitive(arranged.positionVersion);
    const first = await changeScope(lead, "position", arranged.positionId, body, { "idempotency-key": idempotencyKey });
    const eventsBefore = world.events.length;
    const repeat = await changeScope(lead, "position", arranged.positionId, body, { "idempotency-key": idempotencyKey });

    expect([first.status, repeat.status]).toEqual([403, 403]);
    expect(entriesOf(repeat.headers["x-request-id"]).map((entry) => [entry.srih_action, entry.srih_outcome])).toEqual([["scope-change", "refused"]]);
    expect(world.events.length - eventsBefore).toBe(1);
  });
});

// The suites below prove the scope change itself. They wait for F-049 "Access settings restore, scope change and
// impact" (CR-F006-04, T068 moved there) and are skipped, not deleted, so F-049 starts from them.
describe.skip("T-SCH-01, T-SCH-04 an S&E lead holding both scopes changes a record (Story 3 scenario 5, SC-008)", () => {
  it("moves the record, both children and the three links, writes one entry with the counts and sends one permission.change", async () => {
    const arranged = await arrangeScenarioFive(world.records);
    const eventsBefore = world.events.length;
    const reply = await changeScope(lead, "position", arranged.positionId, toRetailSensitive(arranged.positionVersion));

    expect(reply.status).toBe(200);
    expect(reply.headers["cache-control"]).toBe("no-store");
    const body = reply.json();
    expect(validateSchema(CONTRACT, "ScopeChangeResult", body)).toEqual([]);
    expect(body).toMatchObject({ id: arranged.positionId, scope: "retail-facing", sensitivity: "sensitive", childrenReset: 2, linksReset: 3, documentsHeld: 0 });
    expect(accessOfRow("srih_positionversions", arranged.versionIds[1])).toEqual({ scope: "retail-facing", sensitivity: "sensitive" });
    expect(accessOfRow("srih_links", arranged.linkToNetworkPerson)).toEqual({ scope: "network-and-retail-facing", sensitivity: "sensitive" });
    expect(accessOfRow("srih_links", arranged.linkToHubWidePerson)).toEqual({ scope: "retail-facing", sensitivity: "sensitive" });

    const entries = entriesOf(reply.headers["x-request-id"]);
    expect(entries).toEqual([expect.objectContaining({
      srih_action: "scope-change", srih_outcome: "allowed", srih_actinguser: lead.hubUserId, srih_recordids: arranged.positionId,
      srih_oldscope: "network", srih_newscope: "retail-facing", srih_oldsensitivity: "general", srih_newsensitivity: "sensitive",
      srih_childrenreset: 2, srih_linksreset: 3,
    })]);
    const sent = world.events.slice(eventsBefore) as AccessEventFacts[];
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ action: "scope-change", outcome: "allowed", actingUser: lead.hubUserId, logEntryId: entries[0].srih_accesslogentryid });
    const built = buildAccessEvents(sent[0], new Date().toISOString());
    expect(built.map((event) => [event.event.type, event.eventKey])).toEqual([["permission.change", `access:${entries[0].srih_accesslogentryid}:1:retail-facing`]]);
    expect(entriesWithUnlistedDetailKeys(world)).toEqual([]);
  });
});

describe.skip("Idempotency-Key (BE-13, API-08): a repeat returns the first reply and is not logged twice", () => {
  it("fr_015 the same key gives the first reply again, with no second store call, entry or event", async () => {
    const arranged = await arrangeScenarioFive(world.records);
    const idempotencyKey = randomUUID();
    const body = toRetailSensitive(arranged.positionVersion);
    const first = await changeScope(lead, "position", arranged.positionId, body, { "idempotency-key": idempotencyKey });
    expect(first.status).toBe(200);
    const eventsAfterFirst = world.events.length;
    const sendsAfterFirst = world.scopeChangeSends();

    const repeat = await changeScope(lead, "position", arranged.positionId, body, { "idempotency-key": idempotencyKey });
    expect(repeat.status).toBe(200);
    expect(repeat.json()).toEqual(first.json());
    expect(world.scopeChangeSends()).toBe(sendsAfterFirst);
    expect(world.events.length).toBe(eventsAfterFirst);
    expect(entriesOf(repeat.headers["x-request-id"])).toEqual([]);
  });

  it("fr_015 the same key from another user is not that user's reply: it is decided afresh", async () => {
    const arranged = await arrangeScenarioFive(world.records);
    const idempotencyKey = randomUUID();
    const body = toRetailSensitive(arranged.positionVersion);
    expect((await changeScope(lead, "position", arranged.positionId, body, { "idempotency-key": idempotencyKey })).status).toBe(200);
    const other = await changeScope(networkOnly, "position", arranged.positionId, body, { "idempotency-key": idempotencyKey });
    expect(other.status).not.toBe(200);
  });

  it("fr_015 a missing key is 400 naming Idempotency-Key", async () => {
    const arranged = await arrangeScenarioFive(world.records);
    const reply = await world.backend.request(`/api/v1/records/position/${arranged.positionId}/scope-change`, {
      method: "POST",
      headers: { authorization: `Bearer ${fakeTokenFor(lead)}`, "content-type": "application/json" },
      body: JSON.stringify(toRetailSensitive(arranged.positionVersion)),
    });
    expect(reply.status).toBe(400);
    expect(JSON.stringify(reply.json())).toContain("Idempotency-Key");
  });
});

describe.skip("T-SCH-05 the composite link reaches only the user who holds both scopes (Story 3 scenario 5a)", () => {
  /** Scenario 5's records after the change; the link to the `network` person is now `network-and-retail-facing`. */
  async function movedScenarioFive(): Promise<{ link: string; linksOfPosition: { where: { artefact: string }; pageSize: number } }> {
    const arranged = await arrangeScenarioFive(world.records);
    expect((await changeScope(lead, "position", arranged.positionId, toRetailSensitive(arranged.positionVersion))).status).toBe(200);
    return { link: arranged.linkToNetworkPerson, linksOfPosition: { where: { artefact: arranged.positionId }, pageSize: 100 } };
  }

  it("fr_014 the user holding both scopes reads it, lists it and finds it in the change feed", async () => {
    const { link, linksOfPosition } = await movedScenarioFive();
    const reader = world.recordsFor(bothScopes);
    expect((await reader.read("link", link)).status).toBe("success");
    expect(JSON.stringify(await reader.list("link", linksOfPosition))).toContain(link);
    expect(JSON.stringify(await reader.changesSince("link"))).toContain(link);
  }, 60_000);

  it.each([["network only", networkOnly], ["retail-facing only", retailOnly]] as const)(
    "fr_014 a user holding %s gets the missing-record reply and finds it by no route", async (_scope, user) => {
      const { link, linksOfPosition } = await movedScenarioFive();
      const reader = world.recordsFor(user);
      const read = await reader.read("link", link);
      expect(read.status === "failure" && read.error.category).toBe("not_found");
      expect(JSON.stringify(await reader.list("link", linksOfPosition))).not.toContain(link);
      expect(JSON.stringify(await reader.changesSince("link"))).not.toContain(link);
      expect(JSON.stringify(await reader.exportRows("link", linksOfPosition))).not.toContain(link);
    }, 60_000);
});

describe.skip("T-SCH-02 refused changes are 403, logged and change nothing", () => {
  it.each([
    ["a user who is not an S&E lead", executive, "action", toRetailSensitive],
    ["an S&E lead not cleared to the new level", sensitiveLead, "sensitivity", (version: string) => ({ version, scope: "retail-facing", sensitivity: "restricted" })],
    ["an S&E lead who does not hold the target scope", leadWithoutRetail, "action", toRetailSensitive],
  ] as const)("fr_013 %s", async (_case, user, receipt, bodyOf) => {
    const arranged = await arrangeScenarioFive(world.records);
    const eventsBefore = world.events.length;
    const reply = await changeScope(user, "position", arranged.positionId, bodyOf(arranged.positionVersion));

    expect(reply.status).toBe(403);
    expect(validateSchema(CONTRACT, "Problem", reply.json())).toEqual([]);
    expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
    expect(entriesOf(reply.headers["x-request-id"])).toEqual([expect.objectContaining({ srih_action: "scope-change", srih_outcome: "refused", srih_receipt: receipt })]);
    const sent = world.events.slice(eventsBefore) as AccessEventFacts[];
    expect(sent.flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()).map((event) => event.event.type))).toEqual(["access.denied"]);
    expect(accessOfRow("srih_positions", arranged.positionId)).toEqual(NETWORK_GENERAL);
  });
});

describe.skip("T-SCH-03 a child or a link is changed only with its parent", () => {
  it("answers 400 naming the field scope for a position version and for a link, and changes nothing", async () => {
    const arranged = await arrangeScenarioFive(world.records);
    const child = await changeScope(lead, "position-version", arranged.versionIds[0], toRetailSensitive("W/\"1\""));
    const link = await changeScope(lead, "link", arranged.linkToRetailPerson, toRetailSensitive("W/\"1\""));
    expect([child.status, link.status]).toEqual([400, 400]);
    expect([child.json().field, link.json().field]).toEqual(["scope", "scope"]);
    expect(accessOfRow("srih_positionversions", arranged.versionIds[0])).toEqual(NETWORK_GENERAL);
  });
});

describe.skip("a stale version", () => {
  it("fr_043 is a conflict and nothing changes", async () => {
    const arranged = await arrangeScenarioFive(world.records);
    const reply = await changeScope(lead, "position", arranged.positionId, toRetailSensitive("W/\"1\""));
    expect(reply.status).toBe(409);
    expect(reply.json().type).toBe("urn:srih:problem:conflict");
    expect(accessOfRow("srih_positions", arranged.positionId)).toEqual(NETWORK_GENERAL);
  });
});

describe.skip("T-SCH-06 a record with one linked Document", () => {
  it("holds the Document mid-move: only a user who sees both scopes reads it until the move completes", async () => {
    const arranged = await arrangePersonWithDocument(world.records);
    const reply = await changeScope(lead, "person", arranged.personId, toRetailSensitive(arranged.personVersion));
    expect(reply.status).toBe(200);
    expect(reply.json().documentsHeld).toBe(1);

    expect((await world.recordsFor(bothScopes).read("document", arranged.documentId)).status).toBe("success");
    const oldScopeOnly = await world.recordsFor(networkOnly).read("document", arranged.documentId);
    expect(oldScopeOnly.status === "failure" && oldScopeOnly.error.category).toBe("not_found");

    expect(completeMoveStandIn(world.records, arranged.documentId)).toBe(1);
    expect((await world.recordsFor(networkOnly).read("document", arranged.documentId)).status).toBe("success");
  });

  it("fr_014 a held move that cannot be written gives 503 and nothing changed", async () => {
    const arranged = await arrangePersonWithDocument(world.records);
    world.records.mock.setWritable(world.records.run.runId, "srih_incompletemoves", false);
    const reply = await changeScope(lead, "person", arranged.personId, toRetailSensitive(arranged.personVersion));
    world.records.mock.setWritable(world.records.run.runId, "srih_incompletemoves", true);
    expect(reply.status).toBe(503);
    expect(validateSchema(CONTRACT, "Problem", reply.json())).toEqual([]);
    expect(accessOfRow("contacts", arranged.personId)).toEqual(NETWORK_GENERAL);
    expect(world.records.mock.readRows(world.records.run.runId, "srih_incompletemoves").map((move) => move.srih_documentid)).not.toContain(arranged.documentId);
  });
});

describe.skip("the bound action is sent once and never repeated (tasks feedback 1 item 8)", () => {
  it.each(["slow", "throttled"] as const)("fr_013 on %s: one send, 503 unavailable titled outcome unknown, no permission.change", async (fault) => {
    const arranged = await arrangeScenarioFive(world.records);
    const sendsBefore = world.scopeChangeSends();
    const eventsBefore = world.events.length;
    world.faultScopeChangesWith(fault);
    const reply = await changeScope(lead, "position", arranged.positionId, toRetailSensitive(arranged.positionVersion));

    expect(reply.status).toBe(503);
    expect(validateSchema(CONTRACT, "Problem", reply.json())).toEqual([]);
    expect(reply.json()).toMatchObject({ type: "urn:srih:problem:outcome_unknown", title: expect.stringMatching(/outcome is unknown/i) });
    expect(world.scopeChangeSends() - sendsBefore).toBe(1);
    expect(world.events.slice(eventsBefore)).toEqual([]);
  }, 30_000);
});

describe.skip("tasks feedback 4 item 2: the event key comes from the store's LogEntryId, never from x-request-id", () => {
  it("two allowed changes of two records sent with the same x-request-id give two permission.change events with different keys", async () => {
    const first = await arrangeScenarioFive(world.records);
    const second = await arrangeScenarioFive(world.records);
    const requestId = randomUUID();
    const eventsBefore = world.events.length;
    expect((await changeScope(lead, "position", first.positionId, toRetailSensitive(first.positionVersion), { "x-request-id": requestId })).status).toBe(200);
    expect((await changeScope(lead, "position", second.positionId, toRetailSensitive(second.positionVersion), { "x-request-id": requestId })).status).toBe(200);

    const built = (world.events.slice(eventsBefore) as AccessEventFacts[]).flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()));
    expect(built.map((event) => event.event.type)).toEqual(["permission.change", "permission.change"]);
    expect(new Set(built.map((event) => event.eventKey)).size).toBe(2);
    expect(built.map((event) => event.event.detail.includes(`requestId=${requestId}`))).toEqual([true, true]);
  });
});

describe("input limits", () => {
  it("refuses a missing Idempotency-Key, an undeclared property, and a table that is not a no-parent business table", async () => {
    const arranged = await arrangeScenarioFive(world.records);
    const body = toRetailSensitive(arranged.positionVersion);
    const noKey = await changeScope(lead, "position", arranged.positionId, body, { "idempotency-key": "" });
    const extra = await changeScope(lead, "position", arranged.positionId, { ...body, role: "se_lead" });
    const setting = await changeScope(lead, "setting", arranged.positionId, body);
    expect([noKey.status, extra.status, setting.status]).toEqual([400, 400, 400]);
    expect(accessOfRow("srih_positions", arranged.positionId)).toEqual(NETWORK_GENERAL);
  });
});
