// F-022 T010 (T-CON-01, the mock side; FR-016, FR-019, FR-020, FR-021, FR-024, FR-033, FR-034, FR-035, FR-037, NFR-003, NFR-004,
// SIM-MCK-05, SIM-MCK-16; CR-F022-03): the records mock's rules for positions and the three bound actions, driven over HTTP as
// the signed-in user, never through the connector (the connector side is T012 and T013). The plan calls the rules RS-20 to RS-26;
// in the mock and the contract files they are RS-38 to RS-44, because the first numbers are used by other features (T003):
//   RS-38 draft audience, RS-39 allowed writes, RS-40 the position actions, RS-41 a change outside the audience,
//   RS-42 one open version and its number, RS-43 issue-interaction rows, RS-44 return reasons.
// Cases that need the pack's own positions (T025) or the mock's copy of the role rights (T015) are not here.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { idColumnOf, scopeOptionOf, sensitivityOptionOf } from "../../mocks/record-store/columns";
import { API, SEARCH, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";
import {
  APPROVER, callAction, change, createdId, discardOpenDraft, hubIdOf, LEAD, logEntriesFor, messageOf, newPositionBody, newVersionBody,
  openVersionState, OTHER_ENGAGER, OUTSIDE_SCOPE, OWNER, plainCreate, plainUpdate, POSITIONS, rowOf, VERSIONS, versionOf, buildWorld,
  type World,
} from "../support/f022-position-world";

const OVERLAY = "specs/022-issues-positions-and-message/contracts/record-store-f022.openapi.yaml";
const overlay = parse(readFileSync(OVERLAY, "utf8")) as { paths: Record<string, { post: { responses: Record<string, unknown> } }> };

let running: RunningRecordsMock;
beforeAll(async () => { running = await startRecordsMock(); });
afterAll(async () => { await running.close(); });

// A read by id must say which columns it wants (`$select` is required), so this asks for the id column alone.
const READ = (as: string, entitySet: string, id: string) => running.call(as, "GET", `${API}/${entitySet}(${id})?$select=${idColumnOf(entitySet)}`);

/** Makes a position the way the hub does: create, a first version, a named approver, submit, approve. */
async function approvedPosition(owner = OWNER): Promise<World> {
  const positionId = createdId();
  const versionId = createdId();
  expect((await plainCreate(running, owner, POSITIONS, positionId, newPositionBody(owner))).status).toBe(204);
  expect((await plainCreate(running, owner, VERSIONS, versionId, newVersionBody(positionId, 1))).status).toBe(204);
  const world: World = { positionId, versionId };
  expect((await change(running, owner, world, { Change: "name-approver", Approver: hubIdOf(APPROVER) }, { onPosition: true })).status).toBe(200);
  expect((await change(running, owner, world, { Change: "submit", VersionId: versionId })).status).toBe(200);
  const approved = await change(running, APPROVER, world, { Change: "approve", VersionId: versionId, SubmissionNumber: 1 });
  expect(approved.status).toBe(200);
  return { positionId, approvedVersionId: versionId };
}

// ----- the actions against the overlay (T-CON-01) -----

describe("T-CON-01 the three actions are the routes of the overlay", () => {
  it("fr_016 serves each path of record-store-f022.openapi.yaml, and answers with a status the overlay declares", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const asked = [
      { name: "srih_PositionOpenVersionState", body: { LogRequestId: randomUUID() }, ifMatch: undefined },
      { name: "srih_DiscardOpenDraft", body: { LogRequestId: randomUUID() }, ifMatch: versionOf(running, POSITIONS, world.positionId) },
      { name: "srih_ChangePositionState", body: { LogRequestId: randomUUID(), Change: "retire" }, ifMatch: versionOf(running, POSITIONS, world.positionId) },
    ] as const;
    const paths = Object.keys(overlay.paths);
    expect(paths).toHaveLength(3);
    for (const call of asked) {
      expect(paths.some((path) => path.endsWith(`.${call.name}`))).toBe(true);
      const reply = await callAction(running, { as: LEAD, positionId: world.positionId, action: call.name, body: call.body, ifMatch: call.ifMatch });
      const path = paths.find((candidate) => candidate.endsWith(`.${call.name}`)) as string;
      expect(Object.keys(overlay.paths[path].post.responses), `${call.name} answered ${reply.status}`).toContain(String(reply.status));
    }
  });

  it("fr_016 refuses an action name the overlay does not have, and a GET on an action path", async () => {
    const world = buildWorld(running, { positionStatus: "approved" });
    const unknown = await running.call(LEAD, "POST", `${API}/${POSITIONS}(${world.positionId})/Microsoft.Dynamics.CRM.srih_NoSuchAction`, { body: { LogRequestId: "x" } });
    expect(unknown.status).toBe(404);
    const read = await running.call(LEAD, "GET", `${API}/${POSITIONS}(${world.positionId})/Microsoft.Dynamics.CRM.srih_DiscardOpenDraft`);
    expect(read.status).toBe(404);
  });

  it("fr_024 refuses a body property the overlay does not declare, and a LogRequestId that is missing or over 64 characters", async () => {
    const world = buildWorld(running, { positionStatus: "approved" });
    const extra = await openVersionState(running, LEAD, world.positionId, { Surprise: 1 });
    expect(extra.status).toBe(400);
    const missing = await callAction(running, { as: LEAD, positionId: world.positionId, action: "srih_PositionOpenVersionState", body: {} });
    expect(missing.status).toBe(400);
    const long = await openVersionState(running, LEAD, world.positionId, { LogRequestId: "x".repeat(65) });
    expect(long.status).toBe(400);
  });

  it("fr_037 refuses a LogDetail that holds positionEvent or breaks the key pattern, with nothing written", async () => {
    const world = buildWorld(running, { positionStatus: "approved" });
    for (const detail of ["positionEvent=approved", "door=bff;positionEvent=retired", "no pairs here", `door=${"a".repeat(65)}`]) {
      const reply = await openVersionState(running, LEAD, world.positionId, { LogDetail: detail });
      expect(reply.status, detail).toBe(400);
      expect(messageOf(reply)).toMatch(/^SRIH:RS-40:srih_logdetail/);
    }
    expect(logEntriesFor(running, world.positionId)).toHaveLength(0);
  });

  it("fr_024 accepts a LogDetail of the published pattern and keeps it in the entry beside the positionEvent the store sets", async () => {
    const world = buildWorld(running, { positionStatus: "approved" });
    const reply = await change(running, OWNER, world, { Change: "retire", LogDetail: "door=positions-retire;requestId=abc-123" }, { onPosition: true });
    expect(reply.status).toBe(200);
    const [entry] = logEntriesFor(running, world.positionId);
    expect(entry.srih_detail).toBe("door=positions-retire;requestId=abc-123;positionEvent=retired");
  });
});

describe("T-CON-01 srih_PositionOpenVersionState", () => {
  it("fr_033 says nothing is open when nothing is", async () => {
    const world = buildWorld(running, { positionStatus: "approved" });
    const reply = await openVersionState(running, LEAD, world.positionId);
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ Open: false, VisibleToCaller: false, CanDiscardUnseen: false });
  });

  it("fr_033 tells an author the open version and its status, and cannot be asked to discard", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const reply = await openVersionState(running, OWNER, world.positionId);
    expect(reply.body).toEqual({ Open: true, VisibleToCaller: true, OpenStatus: "draft", CanDiscardUnseen: false });
  });

  it("fr_034 tells an S&E Lead outside the audience that a version is open, and that a Draft can be set aside, and nothing more", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const reply = await openVersionState(running, LEAD, world.positionId);
    expect(reply.body).toEqual({ Open: true, VisibleToCaller: false, CanDiscardUnseen: true });
    expect(JSON.stringify(reply.body)).not.toMatch(/draft|Synthetic/);
  });

  it("fr_034 does not offer to set aside an In review version", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const reply = await openVersionState(running, LEAD, world.positionId);
    expect(reply.body).toEqual({ Open: true, VisibleToCaller: false, CanDiscardUnseen: false });
  });

  it("fr_033 refuses a caller with no update right and not a lead 403, before any version is looked at", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const reply = await openVersionState(running, OTHER_ENGAGER, world.positionId);
    expect(reply.status).toBe(403);
    expect(messageOf(reply)).toMatch(/^SRIH:RS-40:not_allowed/);
  });

  it("fr_019 answers a position the caller may not open exactly as a missing one", async () => {
    const hidden = buildWorld(running, { positionStatus: "never-approved", version: "draft" });
    const missing = await openVersionState(running, LEAD, randomUUID());
    for (const reply of [await openVersionState(running, LEAD, hidden.positionId), await openVersionState(running, OUTSIDE_SCOPE, buildWorld(running, { positionStatus: "approved" }).positionId)]) {
      expect(reply.status).toBe(404);
      expect(reply.body).toEqual(missing.body);
    }
  });

  it("fr_037 writes one entry for an answered call (action read, allowed, no positionEvent) and one refused for a refused call", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    await openVersionState(running, LEAD, world.positionId);
    await openVersionState(running, OTHER_ENGAGER, world.positionId);
    const entries = logEntriesFor(running, world.positionId);
    expect(entries.map((entry) => [entry.srih_action, entry.srih_outcome, entry.srih_detail])).toEqual([["read", "allowed", undefined], ["read", "refused", undefined]]);
    expect(entries[0]).toMatchObject({ srih_recordtable: "srih_position", srih_actinguser: hubIdOf(LEAD) });
  });
});

describe("T-CON-01 srih_DiscardOpenDraft", () => {
  it("fr_034 lets an S&E Lead set aside a Draft they cannot see, and returns only Discarded", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const reply = await discardOpenDraft(running, LEAD, world);
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ Discarded: true });
    const version = rowOf(running, VERSIONS, world.versionId as string);
    expect(version).toMatchObject({ srih_status: "discarded", srih_audience: [], _srih_discardedby_value: hubIdOf(LEAD) });
    expect(version?.srih_discardedon).toEqual(expect.any(String));
    const [entry] = logEntriesFor(running, world.versionId as string);
    expect(entry).toMatchObject({ srih_action: "edit", srih_outcome: "allowed", srih_recordtable: "srih_positionversion" });
    expect(String(entry.srih_detail)).toContain("positionEvent=discarded");
  });

  it("fr_034 needs If-Match, refuses a stale one with 412 and changes nothing", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const none = await callAction(running, { as: LEAD, positionId: world.positionId, action: "srih_DiscardOpenDraft", body: { LogRequestId: randomUUID() } });
    expect(none.status).toBe(400);
    const stale = await discardOpenDraft(running, LEAD, world, 'W/"1"');
    expect(stale.status).toBe(412);
    expect(rowOf(running, VERSIONS, world.versionId as string)?.srih_status).toBe("draft");
  });

  it("fr_034 refuses an In review version with the same 409 change_in_progress as any blocked change", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const reply = await discardOpenDraft(running, LEAD, world);
    expect(reply.status).toBe(409);
    expect(messageOf(reply)).toMatch(/^SRIH:RS-40:change_in_progress/);
    expect(rowOf(running, VERSIONS, world.versionId as string)?.srih_status).toBe("in-review");
  });

  it("fr_034 refuses a caller who can see the Draft 409 version_open, a caller who is not a lead 403, and nothing open 412", async () => {
    const draft = buildWorld(running, { positionStatus: "approved", version: "draft", authors: [OWNER, LEAD] });
    expect(messageOf(await discardOpenDraft(running, LEAD, draft))).toMatch(/^SRIH:RS-40:version_open/);
    const other = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const forbidden = await discardOpenDraft(running, OTHER_ENGAGER, other);
    expect(forbidden.status).toBe(403);
    expect(messageOf(forbidden)).toMatch(/^SRIH:RS-40:not_allowed/);
    const nothing = buildWorld(running, { positionStatus: "approved" });
    expect((await discardOpenDraft(running, LEAD, nothing)).status).toBe(412);
  });

  it("fr_019 answers 404 for a never-approved position, which an S&E Lead outside its audience cannot even see", async () => {
    const world = buildWorld(running, { positionStatus: "never-approved", version: "draft" });
    expect((await discardOpenDraft(running, LEAD, world)).status).toBe(404);
    expect(rowOf(running, VERSIONS, world.versionId as string)?.srih_status).toBe("draft");
  });

  it("fr_037 writes one refused entry that names the position for a refused call", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    await discardOpenDraft(running, LEAD, world);
    const entries = logEntriesFor(running, world.positionId);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ srih_action: "edit", srih_outcome: "refused", srih_recordtable: "srih_position", srih_receipt: "action" });
    expect(entries[0].srih_detail).toBeUndefined();
  });
});

describe("T-CON-01 srih_ChangePositionState", () => {
  it("fr_015 submit: the version is In review, numbered, fingerprinted, and the named approver joins the audience", async () => {
    const positionId = createdId();
    const versionId = createdId();
    await plainCreate(running, OWNER, POSITIONS, positionId, newPositionBody(OWNER));
    await plainCreate(running, OWNER, VERSIONS, versionId, newVersionBody(positionId, 1));
    const world: World = { positionId, versionId };
    const named = await change(running, OWNER, world, { Change: "name-approver", Approver: hubIdOf(APPROVER) }, { onPosition: true });
    expect(named.status).toBe(200);
    expect(Object.keys(named.body).sort()).toEqual(["LogEntryId", "PositionVersion"]);
    expect(rowOf(running, POSITIONS, positionId)?._srih_approver_value).toBe(hubIdOf(APPROVER));

    const submitted = await change(running, OWNER, world, { Change: "submit", VersionId: versionId });
    expect(submitted.status).toBe(200);
    expect(Object.keys(submitted.body).sort()).toEqual(["LogEntryId", "PositionVersion", "Version"]);
    const version = rowOf(running, VERSIONS, versionId);
    expect(version).toMatchObject({ srih_status: "in-review", srih_submissionnumber: 1, _srih_submittedby_value: hubIdOf(OWNER) });
    expect(version?.srih_submittedfingerprint).toMatch(/^[0-9a-f]{64}$/);
    expect(version?.srih_audience).toEqual([hubIdOf(OWNER), hubIdOf(APPROVER)]);
    expect(submitted.body.Version).toBe(versionOf(running, VERSIONS, versionId));
    expect(submitted.body.PositionVersion).toBe(versionOf(running, POSITIONS, positionId));
    expect(rowOf(running, POSITIONS, positionId)?.srih_audience).toEqual([hubIdOf(OWNER), hubIdOf(APPROVER)]);
  });

  it("fr_017 approve: the version is locked and approved, and the position takes its title, type and current version", async () => {
    const world = await approvedPosition();
    const position = rowOf(running, POSITIONS, world.positionId);
    expect(position).toMatchObject({
      srih_status: "approved", srih_title: "Synthetic title", srih_positiontype: "key-message",
      _srih_currentapprovedversion_value: world.approvedVersionId, srih_audience: [],
    });
    expect(rowOf(running, VERSIONS, world.approvedVersionId as string)).toMatchObject({
      srih_status: "approved", srih_locked: true, srih_audience: [], _srih_approvedby_value: hubIdOf(APPROVER),
    });
  });

  it("fr_017 return: the version goes back to Draft with the comment, one return reason row exists, and the approver leaves the audience", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const reply = await change(running, APPROVER, world, { Change: "return", VersionId: world.versionId, Comment: "Please say who decides." });
    expect(reply.status).toBe(200);
    expect(rowOf(running, VERSIONS, world.versionId as string)).toMatchObject({
      srih_status: "draft", srih_returncomment: "Please say who decides.", srih_returnkind: "approver-return",
      _srih_returnedby_value: hubIdOf(APPROVER), srih_audience: [hubIdOf(OWNER)],
    });
    const returns = running.mock.readRows(running.run.runId, "srih_positionreturns").filter((row) => row._srih_positionversion_value === world.versionId);
    expect(returns).toHaveLength(1);
    expect(returns[0]).toMatchObject({ srih_returnkind: "approver-return", srih_comment: "Please say who decides.", srih_submissionnumber: 1 });
    const [entry] = logEntriesFor(running, world.versionId as string);
    expect(entry).toMatchObject({ srih_action: "approve", srih_outcome: "allowed" });
    expect(String(entry.srih_detail)).toContain("positionEvent=returned");
  });

  it("fr_038 return-to-draft: the owner takes the version back only while the named approver is not eligible", async () => {
    const stillEligible = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const refused = await change(running, OWNER, stillEligible, { Change: "return-to-draft", VersionId: stillEligible.versionId, Comment: "Changed my mind." });
    expect(refused.status).toBe(409);
    expect(messageOf(refused)).toMatch(/^SRIH:RS-40:approver_still_eligible/);

    const gone = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: OTHER_ENGAGER });
    const taken = await change(running, OWNER, gone, { Change: "return-to-draft", VersionId: gone.versionId, Comment: "The approver left." });
    expect(taken.status).toBe(200);
    expect(rowOf(running, VERSIONS, gone.versionId as string)).toMatchObject({ srih_status: "draft", srih_returnkind: "owner-return" });
    const [entry] = logEntriesFor(running, gone.versionId as string);
    expect(String(entry.srih_detail)).toContain("positionEvent=returned_to_draft");
  });

  it("fr_034 discard: a Draft is discarded by its owner and cannot be discarded once In review", async () => {
    const draft = buildWorld(running, { positionStatus: "approved", version: "draft" });
    expect((await change(running, OWNER, draft, { Change: "discard", VersionId: draft.versionId })).status).toBe(200);
    expect(rowOf(running, VERSIONS, draft.versionId as string)).toMatchObject({ srih_status: "discarded", srih_audience: [] });
    const inReview = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const refused = await change(running, OWNER, inReview, { Change: "discard", VersionId: inReview.versionId });
    expect(refused.status).toBe(409);
    expect(messageOf(refused)).toMatch(/^SRIH:RS-40:version_in_review/);
  });

  it("fr_021 retire: only an approved position with a current version and no open version", async () => {
    const ok = buildWorld(running, { positionStatus: "approved" });
    expect((await change(running, OWNER, ok, { Change: "retire" }, { onPosition: true })).status).toBe(200);
    expect(rowOf(running, POSITIONS, ok.positionId)).toMatchObject({ srih_status: "retired", _srih_retiredby_value: hubIdOf(OWNER) });
    expect(rowOf(running, POSITIONS, ok.positionId)?._srih_currentapprovedversion_value ?? null).toBeNull();
    const open = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const refused = await change(running, OWNER, open, { Change: "retire" }, { onPosition: true });
    expect(refused.status).toBe(409);
    expect(messageOf(refused)).toMatch(/^SRIH:RS-40:not_retirable/);
    const neverApproved = buildWorld(running, { positionStatus: "never-approved", version: "draft" });
    expect(messageOf(await change(running, OWNER, neverApproved, { Change: "retire" }, { onPosition: true }))).toMatch(/^SRIH:RS-40:not_retirable/);
    const again = await change(running, OWNER, ok, { Change: "retire" }, { onPosition: true });
    expect(messageOf(again)).toMatch(/^SRIH:RS-40:retired/);
  });

  it("fr_013 name-approver: the owner names an eligible approver who is not themselves, and not while a version is In review", async () => {
    const world = buildWorld(running, { positionStatus: "approved" });
    const named = await change(running, OWNER, world, { Change: "name-approver", Approver: hubIdOf(APPROVER) }, { onPosition: true });
    expect(named.status).toBe(200);
    const notEligible = await change(running, OWNER, world, { Change: "name-approver", Approver: hubIdOf(OTHER_ENGAGER) }, { onPosition: true });
    expect(messageOf(notEligible)).toMatch(/^SRIH:RS-40:approver_not_eligible/);
    const self = await change(running, LEAD, buildWorld(running, { positionStatus: "approved", owner: LEAD, authors: [LEAD] }), { Change: "name-approver", Approver: hubIdOf(LEAD) }, { onPosition: true });
    expect(messageOf(self)).toMatch(/^SRIH:RS-40:approver_is_self/);
    const inReview = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const blocked = await change(running, OWNER, inReview, { Change: "name-approver", Approver: hubIdOf(APPROVER) }, { onPosition: true });
    expect(messageOf(blocked)).toMatch(/^SRIH:RS-40:version_in_review/);
    const notOwner = await change(running, LEAD, world, { Change: "name-approver", Approver: hubIdOf(APPROVER) }, { onPosition: true });
    expect(notOwner.status).toBe(403);
  });

  it("fr_016 says which input a Change is missing, by the column, and refuses an input the Change does not take", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const cases: Array<[Record<string, unknown>, RegExp]> = [
      [{ Change: "submit" }, /^SRIH:RS-40:srih_versionid/],
      [{ Change: "approve", VersionId: world.versionId }, /^SRIH:RS-40:srih_submissionnumber/],
      [{ Change: "return", VersionId: world.versionId }, /^SRIH:RS-40:srih_comment/],
      [{ Change: "return-to-draft", VersionId: world.versionId }, /^SRIH:RS-40:srih_comment/],
      [{ Change: "name-approver" }, /^SRIH:RS-40:srih_approver/],
      [{ Change: "submit", VersionId: world.versionId, Comment: "not for submit" }, /^SRIH:RS-40:srih_comment/],
      [{ Change: "teleport" }, /^SRIH:RS-40:srih_change/],
    ];
    for (const [body, pattern] of cases) {
      const reply = await change(running, OWNER, world, body, { ifMatch: versionOf(running, VERSIONS, world.versionId as string) });
      expect(reply.status, JSON.stringify(body)).toBe(400);
      expect(messageOf(reply)).toMatch(pattern);
    }
    expect(logEntriesFor(running, world.versionId as string)).toHaveLength(0);
  });

  it("fr_024 needs If-Match, and a stale one is 412 with nothing changed and no entry from the store", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft", approver: APPROVER });
    const none = await callAction(running, { as: OWNER, positionId: world.positionId, action: "srih_ChangePositionState", body: { LogRequestId: randomUUID(), Change: "submit", VersionId: world.versionId } });
    expect(none.status).toBe(400);
    const stale = await change(running, OWNER, world, { Change: "submit", VersionId: world.versionId }, { ifMatch: 'W/"1"' });
    expect(stale.status).toBe(412);
    expect(rowOf(running, VERSIONS, world.versionId as string)?.srih_status).toBe("draft");
    expect(logEntriesFor(running, world.versionId as string)).toHaveLength(0);
  });

  it("fr_025 answers a missing or unseen version 404, and a version of another position 404", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft", approver: APPROVER });
    const other = buildWorld(running, { positionStatus: "approved", version: "draft", approver: APPROVER });
    expect((await change(running, OWNER, world, { Change: "submit", VersionId: randomUUID() }, { ifMatch: "*" })).status).toBe(404);
    expect((await change(running, OWNER, world, { Change: "submit", VersionId: other.versionId }, { ifMatch: "*" })).status).toBe(404);
    expect((await change(running, LEAD, world, { Change: "submit", VersionId: world.versionId }, { ifMatch: "*" })).status).toBe(404);
  });

  it("fr_025 gives the first reply again for a repeated LogRequestId, and writes nothing more", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft", approver: APPROVER });
    const body = { LogRequestId: randomUUID(), Change: "submit", VersionId: world.versionId };
    const ifMatch = versionOf(running, VERSIONS, world.versionId as string);
    const first = await callAction(running, { as: OWNER, positionId: world.positionId, action: "srih_ChangePositionState", body, ifMatch });
    const again = await callAction(running, { as: OWNER, positionId: world.positionId, action: "srih_ChangePositionState", body, ifMatch });
    expect(first.status).toBe(200);
    expect(again.status).toBe(200);
    expect(again.body).toEqual(first.body);
    expect(rowOf(running, VERSIONS, world.versionId as string)?.srih_submissionnumber).toBe(1);
    expect(logEntriesFor(running, world.versionId as string)).toHaveLength(1);
  });

  it("fr_037 writes one entry for each accepted change and none that holds wording, a title or a comment", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const comment = "A confidential reason for the return";
    await change(running, APPROVER, world, { Change: "return", VersionId: world.versionId, Comment: comment });
    const entries = logEntriesFor(running, world.versionId as string);
    expect(entries).toHaveLength(1);
    expect(JSON.stringify(entries)).not.toContain(comment);
    expect(JSON.stringify(entries)).not.toContain("Synthetic wording");
    expect(Object.keys(entries[0]).filter((name) => /body|title|comment|wording/i.test(name))).toEqual([]);
  });
});

describe("T-CON-01 the entry cannot be written", () => {
  it("nfr_004 answers 503 naming srih_accesslogentryid, changes nothing and answers nothing about the position, for each action", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft", approver: APPROVER });
    const positionBefore = JSON.stringify(rowOf(running, POSITIONS, world.positionId));
    const versionBefore = JSON.stringify(rowOf(running, VERSIONS, world.versionId as string));
    running.mock.setWritable(running.run.runId, "srih_accesslogentries", false);
    try {
      const replies = [
        await openVersionState(running, LEAD, world.positionId),
        await discardOpenDraft(running, LEAD, world),
        await change(running, OWNER, world, { Change: "submit", VersionId: world.versionId }),
      ];
      for (const reply of replies) {
        expect(reply.status).toBe(503);
        expect(messageOf(reply)).toMatch(/^SRIH:RS-40:srih_accesslogentryid/);
        expect(JSON.stringify(reply.body)).not.toMatch(/Open|Discarded|LogEntryId/);
      }
    } finally {
      running.mock.setWritable(running.run.runId, "srih_accesslogentries", true);
    }
    expect(JSON.stringify(rowOf(running, POSITIONS, world.positionId))).toBe(positionBefore);
    expect(JSON.stringify(rowOf(running, VERSIONS, world.versionId as string))).toBe(versionBefore);
    expect(logEntriesFor(running, world.positionId)).toHaveLength(0);
  });
});

// ----- RS-38: the audience, set by the store and read by every route -----

describe("RS-38 the audience is set by the store", () => {
  it("fr_019 a new position holds its owner as audience, and its first Draft holds the owner as author and audience", async () => {
    const positionId = createdId();
    const versionId = createdId();
    expect((await plainCreate(running, OWNER, POSITIONS, positionId, newPositionBody(OWNER))).status).toBe(204);
    expect(rowOf(running, POSITIONS, positionId)).toMatchObject({ srih_status: "never-approved", srih_audience: [hubIdOf(OWNER)] });
    expect((await plainCreate(running, OWNER, VERSIONS, versionId, newVersionBody(positionId, 1))).status).toBe(204);
    expect(rowOf(running, VERSIONS, versionId)).toMatchObject({
      srih_status: "draft", srih_locked: false, srih_submissionnumber: 0, srih_authors: [hubIdOf(OWNER)], srih_audience: [hubIdOf(OWNER)],
    });
  });

  it("fr_019 a Draft edited by one of its authors keeps the authors and the audience in step", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft", authors: [OWNER, LEAD] });
    const edited = await plainUpdate(running, LEAD, VERSIONS, world.versionId as string, { srih_body: "A better wording." });
    expect(edited.status).toBe(204);
    expect(rowOf(running, VERSIONS, world.versionId as string)).toMatchObject({ srih_body: "A better wording.", srih_authors: [hubIdOf(OWNER), hubIdOf(LEAD)], srih_audience: [hubIdOf(OWNER), hubIdOf(LEAD)] });
  });

  it("fr_019 a caller cannot send the audience, the authors or any other column only the store sets", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const sentByCaller = ["srih_audience", "srih_authors", "srih_locked", "srih_submissionnumber", "srih_submittedfingerprint", "srih_returncomment", "srih_returnkind", "srih_returnedon", "srih_discardedon", "srih_approvedon", "srih_submittedon"];
    const values: Record<string, unknown> = {
      srih_audience: [hubIdOf(LEAD)], srih_authors: [hubIdOf(LEAD)], srih_locked: true, srih_submissionnumber: 9, srih_submittedfingerprint: "a".repeat(64),
      srih_returncomment: "x", srih_returnkind: "owner-return", srih_returnedon: "2026-12-01T00:00:00Z", srih_discardedon: "2026-12-01T00:00:00Z",
      srih_approvedon: "2026-12-01T00:00:00Z", srih_submittedon: "2026-12-01T00:00:00Z",
    };
    for (const column of sentByCaller) {
      const reply = await plainUpdate(running, OWNER, VERSIONS, world.versionId as string, { [column]: values[column] });
      expect(reply.status, column).toBe(400);
      expect(messageOf(reply)).toMatch(new RegExp(`^SRIH:RS-39:${column}`));
    }
    const onCreate = await plainCreate(running, OWNER, VERSIONS, createdId(), newVersionBody(buildWorld(running, { positionStatus: "approved" }).positionId, 2, { srih_audience: [hubIdOf(OWNER)] }));
    expect(messageOf(onCreate)).toMatch(/^SRIH:RS-39:srih_audience/);
    const onPosition = await plainCreate(running, OWNER, POSITIONS, createdId(), newPositionBody(OWNER, { srih_audience: [hubIdOf(LEAD)] }));
    expect(messageOf(onPosition)).toMatch(/^SRIH:RS-39:srih_audience/);
  });
});

describe("RS-38 an open version, and a never-approved position, are returned only to their audience", () => {
  it("fr_019 read by id: a Draft is 404 to everyone outside it, as for a missing id", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const missing = await READ(OWNER, VERSIONS, randomUUID());
    for (const outsider of [LEAD, OTHER_ENGAGER, APPROVER]) {
      const reply = await READ(outsider, VERSIONS, world.versionId as string);
      expect(reply.status, outsider).toBe(404);
      expect(reply.body).toEqual(missing.body);
    }
    expect((await READ(OWNER, VERSIONS, world.versionId as string)).status).toBe(200);
  });

  it("fr_019 an In review version is read by its owner, its authors and its named approver, and by nobody else", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    for (const reader of [OWNER, APPROVER]) expect((await READ(reader, VERSIONS, world.versionId as string)).status, reader).toBe(200);
    for (const outsider of [LEAD, OTHER_ENGAGER]) expect((await READ(outsider, VERSIONS, world.versionId as string)).status, outsider).toBe(404);
  });

  it("fr_019 a Discarded version is read by nobody, and an Approved one by everyone who may open the position", async () => {
    const discarded = buildWorld(running, { positionStatus: "approved", version: "discarded" });
    for (const reader of [OWNER, LEAD, APPROVER]) expect((await READ(reader, VERSIONS, discarded.versionId as string)).status, reader).toBe(404);
    for (const reader of [OWNER, LEAD, APPROVER, OTHER_ENGAGER]) expect((await READ(reader, VERSIONS, discarded.approvedVersionId as string)).status, reader).toBe(200);
  });

  it("fr_019 a never-approved position, and a person link to it, are read only by its audience", async () => {
    const world = buildWorld(running, { positionStatus: "never-approved", version: "draft" });
    expect((await READ(OWNER, POSITIONS, world.positionId)).status).toBe(200);
    for (const outsider of [LEAD, OTHER_ENGAGER, APPROVER]) expect((await READ(outsider, POSITIONS, world.positionId)).status, outsider).toBe(404);
  });

  it("fr_019 a list, a search with its count, the change feed and the change history leave the hidden rows out", async () => {
    const keyword = `Zebrafish${randomUUID().replaceAll("-", "").slice(0, 8)}`;
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    running.mock.changeRow(running.run.runId, VERSIONS, world.versionId as string, { srih_body: `${keyword} wording`, srih_proposedtitle: `${keyword} title` });
    const hidden = buildWorld(running, { positionStatus: "never-approved", version: "draft", title: `${keyword} never approved` });
    const idsOf = (reply: { body: { value?: Array<Record<string, unknown>> } }, column: string) => (reply.body.value ?? []).map((row) => String(row[column]));

    const ownerList = await running.call(OWNER, "GET", `${API}/${VERSIONS}?$select=srih_positionversionid`);
    const leadList = await running.call(LEAD, "GET", `${API}/${VERSIONS}?$select=srih_positionversionid`);
    expect(idsOf(ownerList, "srih_positionversionid")).toContain(world.versionId);
    expect(idsOf(leadList, "srih_positionversionid")).not.toContain(world.versionId);
    const leadPositions = await running.call(LEAD, "GET", `${API}/${POSITIONS}?$select=srih_positionid`);
    expect(idsOf(leadPositions, "srih_positionid")).not.toContain(hidden.positionId);

    const feed = await running.call(LEAD, "GET", `${API}/${VERSIONS}?$deltatoken=0&$select=srih_positionversionid`, { headers: { Prefer: "odata.track-changes" } });
    expect(feed.status).toBe(200);
    expect(idsOf(feed, "srih_positionversionid")).not.toContain(world.versionId);
    const ownerFeed = await running.call(OWNER, "GET", `${API}/${VERSIONS}?$deltatoken=0&$select=srih_positionversionid`, { headers: { Prefer: "odata.track-changes" } });
    expect(idsOf(ownerFeed, "srih_positionversionid")).toContain(world.versionId);

    const search = (as: string) => running.call(as, "POST", SEARCH, { body: { search: keyword, entities: JSON.stringify(["srih_positionversion", "srih_position"]), count: true } });
    const ownerSearch = await search(OWNER);
    const leadSearch = await search(LEAD);
    expect(ownerSearch.body.Count).toBeGreaterThan(0);
    expect(leadSearch.body).toEqual({ Count: 0, Value: [] });

    const history = (as: string, id: string) => running.call(as, "GET", `${API}/audits?$filter=${encodeURIComponent(`_objectid_value eq ${id}`)}`);
    expect((await history(OWNER, world.versionId as string)).status).toBe(200);
    expect((await history(LEAD, world.versionId as string)).status).toBe(404);
    expect((await history(LEAD, hidden.positionId)).status).toBe(404);
  });

  it("fr_019 a person link to a never-approved position is hidden from everyone outside the position's audience", async () => {
    const world = buildWorld(running, { positionStatus: "never-approved", version: "draft" });
    const link = { id: randomUUID(), person: seededContactId(), role: seededRoleId("stakeholder") };
    running.mock.addRows(running.run.runId, "srih_links", [{
      srih_linkid: link.id, _srih_person_value: link.person, _srih_artefact_value: world.positionId, _srih_role_value: link.role, srih_rolesource: "user",
      srih_scope: scopeOptionOf("network"), srih_sensitivity: sensitivityOptionOf("general"),
    }], (row) => row.srih_linkid as string);
    expect((await READ(OWNER, "srih_links", link.id)).status).toBe(200);
    expect((await READ(LEAD, "srih_links", link.id)).status).toBe(404);
    const list = await running.call(LEAD, "GET", `${API}/srih_links?$select=srih_linkid`);
    expect((list.body.value as Array<Record<string, unknown>>).map((row) => row.srih_linkid)).not.toContain(link.id);
  });

});

function seededContactId(): string {
  const rows = running.mock.readRows(running.run.runId, "contacts").filter((row) => row.srih_persontype === "external");
  return String(rows[0].contactid);
}

function seededRoleId(side: string): string {
  const rows = running.mock.readRows(running.run.runId, "srih_roles").filter((row) => row.srih_side === side);
  return String(rows[0].srih_roleid);
}

// ----- RS-39: only the writes of data-model 2.1 and 2.2, and only the columns named there -----

describe("RS-39 a plain write is accepted only as data-model 2.1 and 2.2 list it", () => {
  it("fr_019 creates a position with the columns the table lists, and the store sets status, owner audience and no approver", async () => {
    const id = createdId();
    const reply = await plainCreate(running, OWNER, POSITIONS, id, newPositionBody(OWNER));
    expect(reply.status).toBe(204);
    const row = rowOf(running, POSITIONS, id);
    expect(row?.srih_status).toBe("never-approved");
    expect(row?._srih_currentapprovedversion_value ?? null).toBeNull();
    expect(row?._srih_approver_value ?? null).toBeNull();
  });

  it("fr_014 refuses a create that sends status, approver, current version or retirement columns, naming the column", async () => {
    const world = buildWorld(running, { positionStatus: "approved" });
    const attempts: Array<[string, Record<string, unknown>]> = [
      ["srih_status", { srih_status: "approved" }],
      ["srih_approver", { "srih_approver@odata.bind": `/systemusers(${hubIdOf(APPROVER)})` }],
      ["srih_currentapprovedversion", { "srih_currentapprovedversion@odata.bind": `/${VERSIONS}(${world.approvedVersionId})` }],
      ["srih_retiredon", { srih_retiredon: "2026-12-01T00:00:00Z" }],
    ];
    for (const [column, extra] of attempts) {
      const id = createdId();
      const reply = await plainCreate(running, OWNER, POSITIONS, id, newPositionBody(OWNER, extra));
      expect(reply.status, column).toBe(400);
      expect(messageOf(reply)).toMatch(new RegExp(`^SRIH:RS-39:${column}`));
      expect(rowOf(running, POSITIONS, id)).toBeUndefined();
    }
  });

  it("fr_020 refuses an update of a position's title, type, issue, current version, status or approver", async () => {
    const world = buildWorld(running, { positionStatus: "approved" });
    const attempts: Array<[string, Record<string, unknown>]> = [
      ["srih_title", { srih_title: "Another title" }],
      ["srih_positiontype", { srih_positiontype: "template" }],
      ["srih_issue", { "srih_issue@odata.bind": `/srih_issues(${randomUUID()})` }],
      ["srih_currentapprovedversion", { "srih_currentapprovedversion@odata.bind": `/${VERSIONS}(${randomUUID()})` }],
      ["srih_status", { srih_status: "retired" }],
      ["srih_approver", { "srih_approver@odata.bind": `/systemusers(${hubIdOf(APPROVER)})` }],
    ];
    for (const [column, body] of attempts) {
      const before = JSON.stringify(rowOf(running, POSITIONS, world.positionId));
      const reply = await plainUpdate(running, OWNER, POSITIONS, world.positionId, body);
      expect(reply.status, column).toBe(400);
      expect(messageOf(reply)).toMatch(new RegExp(`^SRIH:RS-39:${column}`));
      expect(JSON.stringify(rowOf(running, POSITIONS, world.positionId))).toBe(before);
    }
  });

  it("fr_022 accepts the review date from an owner", async () => {
    const world = buildWorld(running, { positionStatus: "approved" });
    const reply = await plainUpdate(running, OWNER, POSITIONS, world.positionId, { srih_nextreviewdate: "2027-06-30" });
    expect(reply.status).toBe(204);
    expect(rowOf(running, POSITIONS, world.positionId)?.srih_nextreviewdate).toBe("2027-06-30");
  });

  it("fr_014 refuses any status change of a version, and any change of its position or number", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    for (const [column, body] of [
      ["srih_status", { srih_status: "in-review" }],
      ["srih_status", { srih_status: "approved" }],
      ["srih_status", { srih_status: "discarded" }],
      ["srih_position", { "srih_position@odata.bind": `/${POSITIONS}(${buildWorld(running, { positionStatus: "approved" }).positionId})` }],
      ["srih_versionnumber", { srih_versionnumber: 9 }],
    ] as const) {
      const reply = await plainUpdate(running, OWNER, VERSIONS, world.versionId as string, body);
      expect(reply.status, JSON.stringify(body)).toBe(400);
      expect(messageOf(reply)).toMatch(new RegExp(`^SRIH:RS-39:${column}`));
    }
    expect(rowOf(running, VERSIONS, world.versionId as string)?.srih_status).toBe("draft");
  });

  it("fr_019 refuses an edit of an In review, an approved or a discarded version with version_locked", async () => {
    const inReview = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const reply = await plainUpdate(running, OWNER, VERSIONS, inReview.versionId as string, { srih_body: "Sneaked in." });
    expect(reply.status).toBe(409);
    expect(messageOf(reply)).toMatch(/^SRIH:RS-39:version_locked/);
    const approved = await plainUpdate(running, OWNER, VERSIONS, inReview.approvedVersionId as string, { srih_body: "Sneaked in." });
    expect(messageOf(approved)).toMatch(/^SRIH:RS-39:version_locked/);
    expect(rowOf(running, VERSIONS, inReview.versionId as string)?.srih_body).toBe("Synthetic wording 2");
    // The named approver may read the In review version but holds no update right, so the right is refused first.
    const byApprover = await plainUpdate(running, APPROVER, VERSIONS, inReview.versionId as string, { srih_body: "Sneaked in." });
    expect(byApprover.status).toBe(403);
  });

  it("fr_033 accepts a Draft edit of its content columns by its owner, and refuses a stranger who can see it nothing but 404", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const edit = await plainUpdate(running, OWNER, VERSIONS, world.versionId as string, { srih_body: "New wording.", srih_proposedtitle: "New title", srih_proposedtype: "template" });
    expect(edit.status).toBe(204);
    expect(rowOf(running, VERSIONS, world.versionId as string)).toMatchObject({ srih_body: "New wording.", srih_proposedtitle: "New title", srih_proposedtype: "template" });
    expect((await plainUpdate(running, OTHER_ENGAGER, VERSIONS, world.versionId as string, { srih_body: "Mine." })).status).toBe(404);
  });

  it("fr_033 refuses a plain write to a retired position with retired", async () => {
    const world = buildWorld(running, { positionStatus: "retired" });
    const reply = await plainUpdate(running, OWNER, POSITIONS, world.positionId, { srih_nextreviewdate: "2027-06-30" });
    expect(reply.status).toBe(409);
    expect(messageOf(reply)).toMatch(/^SRIH:RS-39:retired/);
  });

  it("fr_016 refuses a change of the owner while a version is open, and accepts it when none is", async () => {
    const open = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const refused = await plainUpdate(running, OWNER, POSITIONS, open.positionId, { "srih_responsibleperson@odata.bind": `/systemusers(${hubIdOf(OTHER_ENGAGER)})` });
    expect(refused.status).toBe(409);
    expect(messageOf(refused)).toMatch(/^SRIH:RS-41:version_open/);
    const free = buildWorld(running, { positionStatus: "approved" });
    const moved = await plainUpdate(running, LEAD, POSITIONS, free.positionId, { "srih_responsibleperson@odata.bind": `/systemusers(${hubIdOf(OTHER_ENGAGER)})` });
    expect(moved.status).toBe(204);
    expect(rowOf(running, POSITIONS, free.positionId)?._srih_responsibleperson_value).toBe(hubIdOf(OTHER_ENGAGER));
  });
});

// ----- RS-40: approval -----

describe("RS-40 approval is refused for an author, a user who is not the named approver, changed content and an older submission", () => {
  it("fr_016 refuses an author whatever roles they hold with own_draft, before any role check", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER, authors: [OWNER, APPROVER] });
    const reply = await change(running, APPROVER, world, { Change: "approve", VersionId: world.versionId, SubmissionNumber: 1 });
    expect(reply.status).toBe(409);
    expect(messageOf(reply)).toMatch(/^SRIH:RS-40:own_draft/);
    expect(rowOf(running, VERSIONS, world.versionId as string)?.srih_status).toBe("in-review");
    const [entry] = logEntriesFor(running, world.versionId as string);
    expect(entry).toMatchObject({ srih_action: "approve", srih_outcome: "refused" });
  });

  it("fr_016 refuses the owner who is an author, and every user who is not the named approver, with not_named_approver or 403", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    const byOwner = await change(running, OWNER, world, { Change: "approve", VersionId: world.versionId, SubmissionNumber: 1 });
    expect(messageOf(byOwner)).toMatch(/^SRIH:RS-40:own_draft/);
    expect((await change(running, LEAD, world, { Change: "approve", VersionId: world.versionId, SubmissionNumber: 1 })).status).toBe(404);
    const otherApprover = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER, authors: [OWNER] });
    running.mock.changeRow(running.run.runId, VERSIONS, otherApprover.versionId as string, { srih_audience: [hubIdOf(OWNER), hubIdOf(APPROVER), hubIdOf(LEAD)] });
    const notNamed = await change(running, LEAD, otherApprover, { Change: "approve", VersionId: otherApprover.versionId, SubmissionNumber: 1 });
    expect(notNamed.status).toBe(403);
    const holdsRoleNotNamed = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: LEAD, authors: [OWNER] });
    running.mock.changeRow(running.run.runId, VERSIONS, holdsRoleNotNamed.versionId as string, { srih_audience: [hubIdOf(OWNER), hubIdOf(LEAD), hubIdOf(APPROVER)] });
    const reply = await change(running, APPROVER, holdsRoleNotNamed, { Change: "approve", VersionId: holdsRoleNotNamed.versionId, SubmissionNumber: 1 });
    expect(reply.status).toBe(409);
    expect(messageOf(reply)).toMatch(/^SRIH:RS-40:not_named_approver/);
  });

  it("fr_016 refuses content that changed after the submission with content_changed, and an older number with stale_submission", async () => {
    const changed = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    running.mock.changeRow(running.run.runId, VERSIONS, changed.versionId as string, { srih_body: "Altered after submit." });
    const reply = await change(running, APPROVER, changed, { Change: "approve", VersionId: changed.versionId, SubmissionNumber: 1 });
    expect(reply.status).toBe(409);
    expect(messageOf(reply)).toMatch(/^SRIH:RS-40:content_changed/);

    const resubmitted = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    running.mock.changeRow(running.run.runId, VERSIONS, resubmitted.versionId as string, { srih_submissionnumber: 2 });
    const stale = await change(running, APPROVER, resubmitted, { Change: "approve", VersionId: resubmitted.versionId, SubmissionNumber: 1 });
    expect(stale.status).toBe(409);
    expect(messageOf(stale)).toMatch(/^SRIH:RS-40:stale_submission/);
    for (const world of [changed, resubmitted]) expect(rowOf(running, VERSIONS, world.versionId as string)?.srih_status).toBe("in-review");
  });

  it("fr_016 a return is allowed to the named approver even when an author", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER, authors: [OWNER, APPROVER] });
    const reply = await change(running, APPROVER, world, { Change: "return", VersionId: world.versionId, Comment: "Back to the authors." });
    expect(reply.status).toBe(200);
  });
});

// ----- RS-41 and RS-42 -----

describe("RS-41 a change outside an open version's audience is refused", () => {
  it("fr_033 refuses a position update, a link, and a scope change by a caller outside the audience, with change_in_progress", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const update = await plainUpdate(running, LEAD, POSITIONS, world.positionId, { srih_nextreviewdate: "2027-06-30" });
    expect(update.status).toBe(409);
    expect(messageOf(update)).toMatch(/^SRIH:RS-41:change_in_progress/);

    const link = await plainCreate(running, LEAD, "srih_links", createdId(), {
      "srih_person@odata.bind": `/contacts(${seededContactId()})`, "srih_artefact@odata.bind": `/${POSITIONS}(${world.positionId})`,
      "srih_role@odata.bind": `/srih_roles(${seededRoleId("stakeholder")})`, srih_rolesource: "user",
    });
    expect(link.status).toBe(409);
    expect(messageOf(link)).toMatch(/^SRIH:RS-41:change_in_progress/);

    const scope = await running.call(LEAD, "POST", `${API}/${POSITIONS}(${world.positionId})/Microsoft.Dynamics.CRM.srih_ChangeScopeAndSensitivity`, {
      body: { Scope: "retail-facing", Sensitivity: "general", LogRequestId: randomUUID() }, headers: { "If-Match": versionOf(running, POSITIONS, world.positionId) },
    });
    expect(scope.status).toBe(409);
    expect(messageOf(scope)).toMatch(/^SRIH:RS-41:change_in_progress/);
    expect(rowOf(running, POSITIONS, world.positionId)?.srih_nextreviewdate).toBeUndefined();
  });

  it("fr_033 lets a member of the audience make the same changes", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    expect((await plainUpdate(running, OWNER, POSITIONS, world.positionId, { srih_nextreviewdate: "2027-06-30" })).status).toBe(204);
  });

  it("fr_033 gives a caller with no update right the role refusal 403, never the block", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const reply = await plainUpdate(running, OTHER_ENGAGER, POSITIONS, world.positionId, { srih_nextreviewdate: "2027-06-30" });
    expect(reply.status).toBe(403);
  });
});

describe("RS-42 one open version, and the number is approved versions plus one", () => {
  it("p_01 refuses a second Draft or In review version for one position", async () => {
    for (const open of ["draft", "in-review"] as const) {
      const world = buildWorld(running, { positionStatus: "approved", version: open, approver: APPROVER });
      const reply = await plainCreate(running, OWNER, VERSIONS, createdId(), newVersionBody(world.positionId, 3));
      expect(reply.status, open).toBe(409);
      expect(messageOf(reply)).toMatch(/^SRIH:RS-42:version_open/);
      expect(running.mock.readRows(running.run.runId, VERSIONS).filter((row) => row._srih_position_value === world.positionId)).toHaveLength(2);
    }
  });

  it("fr_017 refuses a number that is not the approved versions plus one, and accepts that number", async () => {
    const world = buildWorld(running, { positionStatus: "approved" });
    for (const wrong of [1, 3, 9]) {
      const reply = await plainCreate(running, OWNER, VERSIONS, createdId(), newVersionBody(world.positionId, wrong));
      expect(reply.status, String(wrong)).toBe(400);
      expect(messageOf(reply)).toMatch(/^SRIH:RS-42:srih_versionnumber/);
    }
    const id = createdId();
    expect((await plainCreate(running, OWNER, VERSIONS, id, newVersionBody(world.positionId, 2))).status).toBe(204);
    expect(rowOf(running, VERSIONS, id)).toMatchObject({ srih_status: "draft", srih_authors: [hubIdOf(OWNER)] });
  });

  it("fr_020 refuses a new version of a retired position with retired", async () => {
    const world = buildWorld(running, { positionStatus: "retired" });
    const reply = await plainCreate(running, OWNER, VERSIONS, createdId(), newVersionBody(world.positionId, 2));
    expect(reply.status).toBe(409);
    expect(messageOf(reply)).toMatch(/^SRIH:RS-39:retired/);
  });

  it("fr_033 gives a caller outside the open version's audience change_in_progress, not version_open", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "draft" });
    const reply = await plainCreate(running, LEAD, VERSIONS, createdId(), newVersionBody(world.positionId, 3));
    expect(reply.status).toBe(409);
    expect(messageOf(reply)).toMatch(/^SRIH:RS-41:change_in_progress/);
  });
});

describe("RS-39 the restart of a never-approved position whose every version was discarded (DEC-F022-13)", () => {
  it("fr_035 resets the position row's title, type, issue and audience from the new blank draft, in the same write", async () => {
    const world = buildWorld(running, { positionStatus: "never-approved", version: "discarded", authors: [OWNER, LEAD], title: "Discarded title" });
    expect(rowOf(running, POSITIONS, world.positionId)?.srih_audience).toEqual([hubIdOf(OWNER), hubIdOf(LEAD)]);
    const id = createdId();
    const reply = await plainCreate(running, OWNER, VERSIONS, id, newVersionBody(world.positionId, 1, { srih_proposedtitle: "A fresh title", srih_proposedtype: "template" }));
    expect(reply.status).toBe(204);
    expect(rowOf(running, POSITIONS, world.positionId)).toMatchObject({ srih_title: "A fresh title", srih_positiontype: "template", srih_audience: [hubIdOf(OWNER)] });
    expect(rowOf(running, POSITIONS, world.positionId)?._srih_issue_value ?? null).toBeNull();
    expect(rowOf(running, VERSIONS, id)).toMatchObject({ srih_authors: [hubIdOf(OWNER)], srih_audience: [hubIdOf(OWNER)], srih_status: "draft" });
  });

  it("fr_035 is the owner's alone, needs the three required fields, and leaves nothing of the discarded version on the row", async () => {
    const world = buildWorld(running, { positionStatus: "never-approved", version: "discarded", authors: [OWNER, LEAD], title: "Discarded title" });
    const byAuthor = await plainCreate(running, LEAD, VERSIONS, createdId(), newVersionBody(world.positionId, 1));
    expect(byAuthor.status).toBe(403);
    const noTitle = await plainCreate(running, OWNER, VERSIONS, createdId(), { ...newVersionBody(world.positionId, 1), srih_proposedtitle: undefined });
    expect(noTitle.status).toBe(400);
    expect(messageOf(noTitle)).toMatch(/^SRIH:RS-39:srih_proposedtitle/);
    expect(rowOf(running, POSITIONS, world.positionId)?.srih_title).toBe("Discarded title");
  });
});

// ----- RS-43 and RS-44 -----

describe("RS-43 issue-interaction rows", () => {
  /** The same issue with the `n`th interaction, so each case that makes a row uses a pair no other case made (the run is shared). */
  function twoEnds(n = 0): { issue: string; interaction: string } {
    const ends = endsOf("network", "network", n);
    return { issue: String(ends.issue.srih_issueid), interaction: String(ends.interaction.srih_interactionid) };
  }
  /** A seeded general issue of one scope and a seeded general interaction (not a draft) of another. */
  function endsOf(issueScope: string, interactionScope: string, n = 0): { issue: Record<string, unknown>; interaction: Record<string, unknown> } {
    const general = sensitivityOptionOf("general");
    const issue = running.mock.readRows(running.run.runId, "srih_issues").find((row) => row.srih_scope === scopeOptionOf(issueScope) && row.srih_sensitivity === general);
    const interactions = running.mock.readRows(running.run.runId, "srih_interactions")
      .filter((row) => row.srih_scope === scopeOptionOf(interactionScope) && row.srih_sensitivity === general && row.srih_status !== "draft");
    if (!issue || interactions.length === 0) throw new Error(`The seed holds no general ${issueScope} issue and ${interactionScope} interaction.`);
    return { issue, interaction: interactions[n % interactions.length] };
  }
  const pair = (ends: { issue: string; interaction: string }) => ({
    "srih_issue@odata.bind": `/srih_issues(${ends.issue})`, "srih_interaction@odata.bind": `/srih_interactions(${ends.interaction})`,
  });

  it("fr_007 the store sets the shared scope and the stricter level; a caller's own value is refused", async () => {
    const ends = twoEnds();
    const id = createdId();
    expect((await plainCreate(running, LEAD, "srih_issueinteractions", id, pair(ends))).status).toBe(204);
    expect(rowOf(running, "srih_issueinteractions", id)).toMatchObject({ srih_scope: scopeOptionOf("network"), srih_sensitivity: sensitivityOptionOf("general") });
    const wrong = await plainCreate(running, LEAD, "srih_issueinteractions", createdId(), { ...pair(twoEnds(1)), srih_sensitivity: sensitivityOptionOf("restricted") });
    expect(wrong.status).toBe(400);
    expect(messageOf(wrong)).toMatch(/^SRIH:RS-43:srih_sensitivity/);
  });

  it("fr_008 refuses a second row for a pair, any update and any delete, and a caller who cannot see both ends is told the end does not exist", async () => {
    const ends = twoEnds(2);
    const id = createdId();
    await plainCreate(running, LEAD, "srih_issueinteractions", id, pair(ends));
    const second = await plainCreate(running, LEAD, "srih_issueinteractions", createdId(), pair(ends));
    expect(second.status).toBe(409);
    expect(messageOf(second)).toMatch(/^SRIH:RS-43:/);
    const update = await plainUpdate(running, LEAD, "srih_issueinteractions", id, { srih_scope: scopeOptionOf("retail-facing") });
    expect(update.status).toBe(403);
    expect(messageOf(update)).toMatch(/^SRIH:RS-43:/);
    const del = await running.call(LEAD, "DELETE", `${API}/srih_issueinteractions(${id})`, { headers: { "If-Match": "*" } });
    expect(del.status).toBe(403);
    expect(messageOf(del)).toMatch(/^SRIH:RS-43:/);
    expect(rowOf(running, "srih_issueinteractions", id)).toBeDefined();
  });

  it("fr_007 returns a row only to a caller who may open both ends", async () => {
    const { issue, interaction } = endsOf("network", "retail-facing");
    const id = createdId();
    running.mock.addRows(running.run.runId, "srih_issueinteractions", [{
      srih_issueinteractionid: id, _srih_issue_value: issue.srih_issueid, _srih_interaction_value: interaction.srih_interactionid,
      srih_scope: scopeOptionOf("network-and-retail-facing"), srih_sensitivity: sensitivityOptionOf("general"),
    }], (row) => row.srih_issueinteractionid as string);
    expect((await READ(LEAD, "srih_issueinteractions", id)).status).toBe(200);
    expect((await READ(OWNER, "srih_issueinteractions", id)).status).toBe(404);
    expect((await READ(OUTSIDE_SCOPE, "srih_issueinteractions", id)).status).toBe(404);
  });
});

describe("RS-44 return reasons", () => {
  it("fr_038 refuses every direct create, update, delete and signed-in read, whoever asks", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    await change(running, APPROVER, world, { Change: "return", VersionId: world.versionId, Comment: "Say who decides." });
    const row = running.mock.readRows(running.run.runId, "srih_positionreturns").find((entry) => entry._srih_positionversion_value === world.versionId);
    expect(row).toBeDefined();
    const id = String(row?.srih_positionreturnid);
    for (const user of [OWNER, LEAD, APPROVER]) {
      for (const reply of [
        await READ(user, "srih_positionreturns", id),
        await running.call(user, "GET", `${API}/srih_positionreturns?$select=srih_comment`),
        await plainUpdate(running, user, "srih_positionreturns", id, { srih_comment: "Edited." }),
        await running.call(user, "DELETE", `${API}/srih_positionreturns(${id})`, { headers: { "If-Match": "*" } }),
        await plainCreate(running, user, "srih_positionreturns", createdId(), {
          "srih_position@odata.bind": `/${POSITIONS}(${world.positionId})`, "srih_positionversion@odata.bind": `/${VERSIONS}(${world.versionId})`,
          srih_submissionnumber: 1, srih_returnkind: "approver-return", srih_comment: "Forged.", "srih_returnedby@odata.bind": `/systemusers(${hubIdOf(user)})`, srih_returnedon: "2026-12-01T00:00:00Z",
        }),
      ]) {
        expect(reply.status, user).toBe(403);
        expect(messageOf(reply)).toMatch(/^SRIH:RS-44:/);
      }
    }
    expect(rowOf(running, "srih_positionreturns", id)?.srih_comment).toBe("Say who decides.");
  });

  it("fr_038 follows the position's scope and sensitivity when the scope is changed", async () => {
    const world = buildWorld(running, { positionStatus: "approved", version: "in-review", approver: APPROVER });
    await change(running, APPROVER, world, { Change: "return", VersionId: world.versionId, Comment: "Say who decides." });
    const returnRow = () => running.mock.readRows(running.run.runId, "srih_positionreturns").find((entry) => entry._srih_positionversion_value === world.versionId);
    expect(returnRow()).toMatchObject({ srih_scope: scopeOptionOf("network"), srih_sensitivity: sensitivityOptionOf("general") });
    // The return made a Draft, which blocks a lead outside its audience; its owner sets it aside first.
    expect((await change(running, OWNER, world, { Change: "discard", VersionId: world.versionId })).status).toBe(200);
    const moved = await running.call(LEAD, "POST", `${API}/${POSITIONS}(${world.positionId})/Microsoft.Dynamics.CRM.srih_ChangeScopeAndSensitivity`, {
      body: { Scope: "retail-facing", Sensitivity: "sensitive", LogRequestId: randomUUID() }, headers: { "If-Match": versionOf(running, POSITIONS, world.positionId) },
    });
    expect(moved.status).toBe(200);
    expect(returnRow()).toMatchObject({ srih_scope: scopeOptionOf("retail-facing"), srih_sensitivity: sensitivityOptionOf("sensitive") });
  });
});
