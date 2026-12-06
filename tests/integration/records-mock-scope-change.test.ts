// T064 (T-MCK-02 RS-14, RS-16 and RS-17 parts; FR-013, FR-014, FR-026, FS-ACC-07): the records mock's bound action
// srih_ChangeScopeAndSensitivity (contracts/record-store-access.openapi.yaml), its held moves of Documents
// (data-model section 13) and the count-only read. The mock is called directly, never through CON-08, so a connector
// bug cannot hide a mock bug. A copy of the store's rule: early warning only (NFR-INT-11). Synthetic data only.
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { scopeKeyOf, scopeOptionOf, sensitivityKeyOf } from "../../mocks/record-store/columns";
import { completeMoveStandIn } from "../stand-ins/test-complete-move";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";
import { arrangePersonWithDocument, arrangeScenarioFive } from "../support/scope-change-fixtures";

const ACTION = "Microsoft.Dynamics.CRM.srih_ChangeScopeAndSensitivity";
const LOG = "srih_accesslogentries";
const HELD_MOVES = "srih_incompletemoves";

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
const users = key.seededHubUsers;
const isOnly = (scope: string, level: string) => (user: SeededHubUserEntry) => user.roles.includes("engager") && user.scopes.length === 1 && user.clearance[scope as "network"] === level;
/** The S&E lead who holds both scopes, cleared to restricted in each. */
const lead = users.find((user) => user.roles.includes("se_lead") && user.clearance.network === "restricted")!;
/** The S&E lead who holds both scopes, cleared to sensitive only. */
const sensitiveLead = users.find((user) => user.roles.includes("se_lead") && user.clearance.network === "sensitive")!;
/** An executive who holds both scopes and is cleared to restricted, but is not an S&E lead. */
const executive = users.find((user) => user.roles.includes("executive") && user.clearance.network === "restricted" && user.clearance["retail-facing"] === "restricted")!;
const networkOnly = users.find(isOnly("network", "sensitive"))!;

let records: RunningRecordsMock;
beforeAll(async () => { records = await startRecordsMock(); });
afterAll(async () => { await records.close(); });
beforeEach(() => { records.mock.resetRun(records.run.runId); });

const toRetailSensitive = (requestId = `r-${randomUUID()}`) => ({ Scope: "retail-facing", Sensitivity: "sensitive", LogRequestId: requestId });
const changeScope = (userId: string, entitySet: string, id: string, version: string, body: object = toRetailSensitive()) =>
  records.call(userId, "POST", `${API}/${entitySet}(${id})/${ACTION}`, { body, headers: { "if-match": version } });
const row = (entitySet: string, id: string) => records.mock.readRow(records.run.runId, entitySet, id);
const accessOfRow = (entitySet: string, id: string) => {
  const stored = row(entitySet, id);
  return { scope: scopeKeyOf(stored?.srih_scope), sensitivity: sensitivityKeyOf(stored?.srih_sensitivity) };
};
const heldMoves = () => records.mock.readRows(records.run.runId, HELD_MOVES);
const logEntries = () => records.mock.readRows(records.run.runId, LOG);

describe("RS-14 the bound action changes a record, its children and its links in one step", () => {
  it("fr_014 Story 3 scenario 5: the record and both children take retail-facing/sensitive, each link is re-set by RS-03", async () => {
    const arranged = await arrangeScenarioFive(records);
    const reply = await changeScope(lead.hubUserId, "srih_positions", arranged.positionId, arranged.positionVersion);
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ ChildrenReset: 2, LinksReset: 3, DocumentsHeld: 0 });
    expect(Object.keys(reply.body).sort()).toEqual(["ChildrenReset", "DocumentsHeld", "LinksReset", "LogEntryId", "Version"]);

    const moved = { scope: "retail-facing", sensitivity: "sensitive" };
    expect(accessOfRow("srih_positions", arranged.positionId)).toEqual(moved);
    expect(accessOfRow("srih_positionversions", arranged.versionIds[0])).toEqual(moved);
    expect(accessOfRow("srih_positionversions", arranged.versionIds[1])).toEqual(moved);
    expect(accessOfRow("srih_links", arranged.linkToRetailPerson)).toEqual(moved);
    expect(accessOfRow("srih_links", arranged.linkToNetworkPerson)).toEqual({ scope: "network-and-retail-facing", sensitivity: "sensitive" });
    expect(accessOfRow("srih_links", arranged.linkToHubWidePerson)).toEqual(moved);
    const reread = await records.call(lead.hubUserId, "GET", `${API}/srih_positions(${arranged.positionId})?$select=srih_title`);
    expect(reply.body.Version).toBe(reread.body["@odata.etag"]);
  });

  it("fr_013 writes the scope-change entry in the same step, under the LogEntryId it returns, naming the caller", async () => {
    const arranged = await arrangeScenarioFive(records);
    const requestId = `r-${randomUUID()}`;
    const reply = await changeScope(lead.hubUserId, "srih_positions", arranged.positionId, arranged.positionVersion, toRetailSensitive(requestId));
    expect(reply.status).toBe(200);
    expect(logEntries()).toHaveLength(1);
    expect(row(LOG, reply.body.LogEntryId)).toMatchObject({
      srih_accesslogentryid: reply.body.LogEntryId, srih_action: "scope-change", srih_outcome: "allowed", srih_receipt: "action",
      srih_actinguser: lead.hubUserId, srih_requestid: requestId, srih_recordtable: "srih_position", srih_recordids: arranged.positionId,
      srih_oldscope: "network", srih_newscope: "retail-facing", srih_oldsensitivity: "general", srih_newsensitivity: "sensitive",
      srih_childrenreset: 2, srih_linksreset: 3, srih_documentsheld: 0,
    });
  });

  it("fr_014 creates one held IncompleteMove for the Document the record links to, in the same step", async () => {
    const arranged = await arrangePersonWithDocument(records);
    const requestId = `r-${randomUUID()}`;
    const reply = await changeScope(lead.hubUserId, "contacts", arranged.personId, arranged.personVersion, toRetailSensitive(requestId));
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ DocumentsHeld: 1, LinksReset: 1, ChildrenReset: 0 });
    expect(heldMoves()).toEqual([expect.objectContaining({
      srih_documentid: arranged.documentId, srih_fromscope: "network", srih_fromsensitivity: "general",
      srih_toscope: "retail-facing", srih_tosensitivity: "sensitive", srih_requestid: requestId, srih_state: "held",
    })]);
    expect(row(LOG, reply.body.LogEntryId)).toMatchObject({ srih_documentsheld: 1 });
  });
});

describe("RS-14 a failed write undoes the whole change", () => {
  it("fr_017 when the entry cannot be written: 503, and the record, children, links, log and held moves are as before", async () => {
    const arranged = await arrangeScenarioFive(records);
    const before = [row("srih_positions", arranged.positionId), row("srih_positionversions", arranged.versionIds[0]), row("srih_links", arranged.linkToNetworkPerson)];
    records.mock.setWritable(records.run.runId, LOG, false);
    const reply = await changeScope(lead.hubUserId, "srih_positions", arranged.positionId, arranged.positionVersion);
    expect(reply.status).toBe(503);
    expect(reply.body.error.message).toMatch(/^SRIH:RS-14:srih_accesslogentryid /);
    expect([row("srih_positions", arranged.positionId), row("srih_positionversions", arranged.versionIds[0]), row("srih_links", arranged.linkToNetworkPerson)]).toEqual(before);
    expect(logEntries()).toEqual([]);
    expect(heldMoves()).toEqual([]);
  });

  it("fr_014 when a held move cannot be written: 503, and nothing changed and no entry was kept", async () => {
    const arranged = await arrangePersonWithDocument(records);
    const before = [row("contacts", arranged.personId), row("srih_links", arranged.linkId)];
    records.mock.setWritable(records.run.runId, HELD_MOVES, false);
    const reply = await changeScope(lead.hubUserId, "contacts", arranged.personId, arranged.personVersion);
    expect(reply.status).toBe(503);
    expect(reply.body.error.message).toMatch(/^SRIH:RS-14:srih_incompletemoveid /);
    expect([row("contacts", arranged.personId), row("srih_links", arranged.linkId)]).toEqual(before);
    expect(logEntries()).toEqual([]);
    expect(heldMoves()).toEqual([]);
  });
});

describe("RS-14 who may change scope or sensitivity (AM-07)", () => {
  it("fr_013 refuses a user who is not an S&E lead, 403 naming srih_scope, nothing changed", async () => {
    const arranged = await arrangeScenarioFive(records);
    const before = row("srih_positions", arranged.positionId);
    const reply = await changeScope(executive.hubUserId, "srih_positions", arranged.positionId, arranged.positionVersion);
    expect(reply.status).toBe(403);
    expect(reply.body.error.message).toMatch(/^SRIH:RS-14:srih_scope /);
    expect(row("srih_positions", arranged.positionId)).toEqual(before);
    expect(logEntries()).toEqual([]);
  });

  it("fr_013 refuses an S&E lead not cleared to the new level, 403 naming srih_sensitivity", async () => {
    const arranged = await arrangeScenarioFive(records);
    const toRestricted = { Scope: "retail-facing", Sensitivity: "restricted", LogRequestId: "r-restricted" };
    const reply = await changeScope(sensitiveLead.hubUserId, "srih_positions", arranged.positionId, arranged.positionVersion, toRestricted);
    expect(reply.status).toBe(403);
    expect(reply.body.error.message).toMatch(/^SRIH:RS-14:srih_sensitivity /);
    expect(accessOfRow("srih_positions", arranged.positionId)).toEqual({ scope: "network", sensitivity: "general" });
  });

  it("fr_013 refuses an S&E lead who does not hold the target scope, 403 naming srih_scope", async () => {
    const arranged = await arrangeScenarioFive(records);
    records.mock.changeUserAccess(records.run.runId, lead.hubUserId, { scopes: ["network"], clearance: { network: "restricted" } });
    const reply = await changeScope(lead.hubUserId, "srih_positions", arranged.positionId, arranged.positionVersion);
    expect(reply.status).toBe(403);
    expect(reply.body.error.message).toMatch(/^SRIH:RS-14:srih_scope /);
    expect(accessOfRow("srih_positions", arranged.positionId)).toEqual({ scope: "network", sensitivity: "general" });
  });

  it("fr_013 a child and a link are 400 naming srih_scope: they change only with their parent", async () => {
    const arranged = await arrangeScenarioFive(records);
    const child = await changeScope(lead.hubUserId, "srih_positionversions", arranged.versionIds[0], "W/\"1\"");
    const link = await changeScope(lead.hubUserId, "srih_links", arranged.linkToRetailPerson, "W/\"1\"");
    expect([child.status, link.status]).toEqual([400, 400]);
    expect(child.body.error.message).toMatch(/^SRIH:RS-14:srih_scope /);
    expect(link.body.error.message).toMatch(/^SRIH:RS-14:srih_scope /);
  });

  it("fr_043 a stale If-Match is 412 and nothing changes", async () => {
    const arranged = await arrangeScenarioFive(records);
    const reply = await changeScope(lead.hubUserId, "srih_positions", arranged.positionId, "W/\"1\"");
    expect(reply.status).toBe(412);
    expect(accessOfRow("srih_positions", arranged.positionId)).toEqual({ scope: "network", sensitivity: "general" });
    expect(logEntries()).toEqual([]);
  });

  it("fr_008 a record the caller may not see is 404 like a missing one", async () => {
    const arranged = await arrangeScenarioFive(records);
    const retailOnlyLead = { scopes: ["retail-facing"] as SeededHubUserEntry["scopes"], clearance: { "retail-facing": "restricted" as const } };
    records.mock.changeUserAccess(records.run.runId, lead.hubUserId, retailOnlyLead);
    const hidden = await changeScope(lead.hubUserId, "srih_positions", arranged.positionId, arranged.positionVersion);
    const missing = await changeScope(lead.hubUserId, "srih_positions", randomUUID(), arranged.positionVersion);
    expect([hidden.status, missing.status]).toEqual([404, 404]);
    expect(hidden.body).toEqual(missing.body);
  });

  it("fr_013 a plain PATCH of scope or sensitivity is still refused by RS-13", async () => {
    const arranged = await arrangeScenarioFive(records);
    const reply = await records.call(lead.hubUserId, "PATCH", `${API}/srih_positions(${arranged.positionId})`, {
      body: { srih_scope: scopeOptionOf("retail-facing") }, headers: { "if-match": arranged.positionVersion },
    });
    expect(reply.status).toBe(400);
    expect(reply.body.error.message).toMatch(/^SRIH:RS-13:srih_scope /);
  });
});

describe("RS-16 a Document held mid-move", () => {
  it("fs_acc_07 is visible only to a user who sees both the old and the new scope until the move completes", async () => {
    const arranged = await arrangePersonWithDocument(records);
    const readDocument = (userId: string) => records.call(userId, "GET", `${API}/srih_documents(${arranged.documentId})?$select=srih_title`);
    expect((await readDocument(networkOnly.hubUserId)).status).toBe(200);
    expect((await changeScope(lead.hubUserId, "contacts", arranged.personId, arranged.personVersion)).status).toBe(200);

    expect((await readDocument(networkOnly.hubUserId)).status).toBe(404);
    expect((await readDocument(sensitiveLead.hubUserId)).status).toBe(200);
    const listed = await records.call(networkOnly.hubUserId, "GET", `${API}/srih_documents?$select=srih_title`);
    expect(listed.body.value.map((document: { srih_documentid?: string }) => document.srih_documentid)).not.toContain(arranged.documentId);

    expect(completeMoveStandIn(records, arranged.documentId)).toBe(1);
    expect(heldMoves()).toEqual([expect.objectContaining({ srih_documentid: arranged.documentId, srih_state: "completed" })]);
    expect((await readDocument(networkOnly.hubUserId)).status).toBe(200);
  });

  it("fs_acc_07 held rows are not listable by a user persona", async () => {
    const arranged = await arrangePersonWithDocument(records);
    await changeScope(lead.hubUserId, "contacts", arranged.personId, arranged.personVersion);
    const listed = await records.call(lead.hubUserId, "GET", `${API}/${HELD_MOVES}`);
    expect(listed.status).not.toBe(200);
    expect(JSON.stringify(listed.body ?? "")).not.toContain(arranged.documentId);
  });
});

describe("RS-14 and RS-17 for the backend service persona", () => {
  it("dec_f006_20 the service persona is refused the bound action (403) and nothing changes", async () => {
    const arranged = await arrangeScenarioFive(records);
    const reply = await records.call(undefined, "POST", `${API}/srih_positions(${arranged.positionId})/${ACTION}`, {
      credential: records.run.serviceToken, body: toRetailSensitive(), headers: { "if-match": arranged.positionVersion },
    });
    expect(reply.status).toBe(403);
    expect(accessOfRow("srih_positions", arranged.positionId)).toEqual({ scope: "network", sensitivity: "general" });
  });

  it("r_12 a $count per (scope, sensitivity) is an integer for the service persona and 403 for a user persona", async () => {
    const filter = encodeURIComponent("srih_scope eq 'network' and srih_sensitivity eq 'general'");
    const asService = await records.call(undefined, "GET", `${API}/srih_interactions/$count?$filter=${filter}`, { credential: records.run.serviceToken });
    const asUser = await records.call(lead.hubUserId, "GET", `${API}/srih_interactions/$count?$filter=${filter}`);
    expect(asService.status).toBe(200);
    expect(String(asService.body)).toMatch(/^[0-9]{1,9}$/);
    expect(asUser.status).toBe(403);
  });
});
