// F-022 T059 (T-AUDIT-01; FR-024, FR-037, SC-009, NFR-DAT-01, FS-ACC-08): the access log of the position doors. Each row of the table in data-model.md
// section 1.7 that the hub can produce writes exactly the entries of that row: `action`, `outcome`, `positionEvent` (set by the store only, on `allowed`
// store-written entries), the acting user, the record named, and no wording, title or comment. A retry with the same key adds no change entry, and the
// request id the caller passes is the one on every entry. Run in this process over the real records mock and the real simulated access services.
// Not here: `return-to-draft` (the store's own entry, tested in tests/contract/record-store-f022-rules.test.ts), and the refusal of a `LogDetail` that
// holds `positionEvent` (same file, fr_037). Every expected value is the table's, not read from the code under test.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { callPosition, laidPosition, positionDoors } from "../support/position-doors";
import { messageLayout, startIssueSystem, type IssueSystem } from "../support/issue-doors";
import { ACCESS_LOG } from "../support/f022-position-world";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

type Entry = Record<string, unknown>;
const ids = () => messageLayout().userIds;
const rows = (): Entry[] => system.harness.running.mock.readRows(system.harness.running.run.runId, ACCESS_LOG);
const idOf = (entry: Entry) => String(entry.srih_accesslogentryid);

/** The entries one call writes, whoever writes them (the store or the backend). */
async function entriesOf(call: () => Promise<unknown>): Promise<Entry[]> {
  const before = new Set(rows().map(idOf));
  await call();
  return rows().filter((entry) => !before.has(idOf(entry)));
}
const detail = (entry: Entry) => String(entry.srih_detail ?? "");
const eventOf = (entry: Entry) => /positionEvent=(\w+)/.exec(detail(entry))?.[1];
const shape = (entry: Entry) => [entry.srih_action, entry.srih_outcome, eventOf(entry) ?? null, entry.srih_recordtable];

const WORDING = "Synthetic audit wording that must never reach a log entry.";
const TITLE = "Synthetic audit title that must never reach a log entry";
const COMMENT = "Synthetic audit return comment that must never reach a log entry.";
let everyEntry: Entry[] = [];
const kept = async (call: () => Promise<unknown>) => { const found = await entriesOf(call); everyEntry = everyEntry.concat(found); return found; };

describe("T059 the entries of each store call and each plain write (data-model 1.7)", () => {
  const position = { id: "", version: "", draftId: "", draftVersion: "", submissionNumber: 1 };
  const owner = () => ids().owner;
  const approver = () => ids().approverNamed;
  const refresh = async () => {
    const page = (await positionDoors.get(system, owner(), position.id)).body;
    position.version = page.version;
    if (page.openDraft) Object.assign(position, { draftId: page.openDraft.id, draftVersion: page.openDraft.version, submissionNumber: page.openDraft.submissionNumber });
    return page;
  };

  // Every test starts from what the page shows now, so one that fails does not make the next fail on a stale version.
  beforeEach(async () => { if (position.id !== "") await refresh(); });

  it("fr_024 a plain create (position with version 1) writes only `create` entries, allowed, for the caller, naming the position and its version", async () => {
    const requestId = randomUUID();
    const found = await kept(async () => {
      const reply = await callPosition(system, owner(), "POST", "/api/v1/positions", {
        body: { title: TITLE, positionType: "key-message", wording: WORDING, sensitivity: "general", scope: "network" }, requestId,
      });
      expect(reply.status, JSON.stringify(reply.body)).toBe(201);
      position.id = reply.body.id;
    });
    // Two entries, as F-006 writes for a create: one before the call, one naming the new record (the version is created in the same change set).
    expect(found).toHaveLength(2);
    for (const entry of found) {
      expect(shape(entry)).toEqual(["create", "allowed", null, "srih_position"]);
      expect(entry.srih_actinguser).toBe(owner());
      expect(entry.srih_requestid, "the caller's request id").toBe(requestId);
    }
    expect(found.filter((entry) => String(entry.srih_recordids ?? "") === position.id)).toHaveLength(1);
    await refresh();
  });

  it("fr_024 naming the approver is one store entry: edit, allowed, approver_changed, naming the position", async () => {
    const found = await kept(async () => { expect((await positionDoors.nameApprover(system, owner(), position.id, position.version, approver())).status).toBe(200); });
    expect(found.map(shape)).toEqual([["edit", "allowed", "approver_changed", "srih_position"]]);
    expect(String(found[0].srih_recordids)).toContain(position.id);
    await refresh();
  });

  it("fr_024 changing the Draft's content is a plain `edit` of the version and logs no position event", async () => {
    const found = await kept(async () => { expect((await positionDoors.updateVersion(system, owner(), position.id, position.draftId, position.draftVersion, { wording: `${WORDING} Changed.` })).status).toBe(200); });
    const changes = found.filter((entry) => entry.srih_action !== "read");
    expect(changes.map(shape)).toEqual([["edit", "allowed", null, "srih_positionversion"]]);
    expect(String(changes[0].srih_recordids), "the entry names the version").toContain(position.draftId);
    await refresh();
  });

  it("fr_024 submitting is one store entry: edit, allowed, submitted, naming the version; the same key again adds none", async () => {
    const key = randomUUID();
    const first = await kept(async () => { expect((await callPosition(system, owner(), "POST", `/api/v1/positions/${position.id}/versions/${position.draftId}/submit`, { version: position.draftVersion, key })).status).toBe(200); });
    expect(first.map(shape)).toEqual([["edit", "allowed", "submitted", "srih_positionversion"]]);
    expect(String(first[0].srih_recordids)).toContain(position.draftId);
    const again = await kept(async () => { expect((await callPosition(system, owner(), "POST", `/api/v1/positions/${position.id}/versions/${position.draftId}/submit`, { version: position.draftVersion, key })).status).toBe(200); });
    expect(again, "a retry with the same key adds no change entry").toEqual([]);
    await refresh();
  });

  it("fr_024 returning is one store entry that logs as `approve` with the event `returned`", async () => {
    const found = await kept(async () => { expect((await positionDoors.returnVersion(system, approver(), position.id, position.draftId, position.draftVersion, COMMENT)).status).toBe(200); });
    // After a return the Draft is back with its audience, so the page the door then reads for the approver is a refused `read` (the state check of the call's page).
    const events = found.filter((entry) => eventOf(entry) !== undefined);
    expect(events.map(shape)).toEqual([["approve", "allowed", "returned", "srih_positionversion"]]);
    expect(events[0].srih_actinguser).toBe(approver());
    for (const entry of found.filter((candidate) => eventOf(candidate) === undefined)) expect(entry.srih_action).toBe("read");
    await refresh();
  });

  it("fr_024 approving is one store entry: approve, allowed, approved; and an approval refused by the store is a `refused` entry with no event", async () => {
    await kept(async () => { expect((await positionDoors.submit(system, owner(), position.id, position.draftId, position.draftVersion)).status).toBe(200); });
    await refresh();
    // The owner is not the named approver: the store refuses and logs it (`refused`, no position event).
    const refused = await kept(async () => { expect((await positionDoors.approve(system, owner(), position.id, position.draftId, position.draftVersion, position.submissionNumber)).status).toBeGreaterThanOrEqual(403); });
    expect(refused.length).toBeGreaterThan(0);
    for (const entry of refused) { expect(entry.srih_outcome).toBe("refused"); expect(eventOf(entry)).toBeUndefined(); }
    const approved = await kept(async () => { expect((await positionDoors.approve(system, approver(), position.id, position.draftId, position.draftVersion, position.submissionNumber)).status).toBe(200); });
    expect(approved.map(shape)).toEqual([["approve", "allowed", "approved", "srih_positionversion"]]);
    await refresh();
  });

  it("fr_024 a review-date change and a link are plain `edit` entries naming the position; neither carries an event", async () => {
    const dated = await kept(async () => { expect((await positionDoors.update(system, owner(), position.id, position.version, { nextReviewDate: "2027-11-01" })).status).toBe(200); });
    expect(dated.filter((entry) => entry.srih_action !== "read").map(shape)).toEqual([["edit", "allowed", null, "srih_position"]]);
    await refresh();
    const link = laidPosition("ML-203").links[0];
    const linked = await kept(async () => { expect((await positionDoors.link(system, owner(), position.id, { person: link.personId, role: link.roleId })).status).toBe(200); });
    expect(linked.filter((entry) => entry.srih_action !== "read").map(shape)).toEqual([["edit", "allowed", null, "srih_position"]]);
  });

  it("fr_024 a new version is a plain `create` of the version, and discarding it is one store entry: edit, allowed, discarded", async () => {
    await refresh();
    const started = await kept(async () => { expect((await positionDoors.newVersion(system, owner(), position.id, position.version)).status).toBe(201); });
    // Two `create` entries, as F-006 writes for a create (one before, one naming the new version), both on the version.
    const creates = started.filter((entry) => entry.srih_action !== "read");
    expect(creates.map(shape)).toEqual([["create", "allowed", null, "srih_positionversion"], ["create", "allowed", null, "srih_positionversion"]]);
    const page = await refresh();
    const discarded = await kept(async () => { expect((await positionDoors.discardVersion(system, owner(), position.id, page.openDraft.id, page.openDraft.version)).status).toBe(200); });
    expect(discarded.map(shape)).toEqual([["edit", "allowed", "discarded", "srih_positionversion"]]);
  });

  it("fr_024 retiring is one store entry: edit, allowed, retired, naming the position", async () => {
    await refresh();
    const found = await kept(async () => { expect((await positionDoors.retire(system, owner(), position.id, position.version)).status).toBe(200); });
    expect(found.map(shape)).toEqual([["edit", "allowed", "retired", "srih_position"]]);
  });
});

describe("T059 a blind discard, a blocked change and a tamper attempt (data-model 1.7)", () => {
  it("fr_034 the blind discard is one store entry: edit, allowed, discarded, naming the version", async () => {
    const target = laidPosition("ML-203");
    const draft = target.versions.find((version) => version.status === "draft")!;
    const version = (await positionDoors.get(system, target.ownerId, target.id)).body.version;
    const found = await kept(async () => { expect((await positionDoors.discardUnseen(system, ids().lead, target.id, version)).status).toBe(200); });
    const discarded = found.filter((entry) => eventOf(entry) === "discarded");
    expect(discarded.map(shape)).toEqual([["edit", "allowed", "discarded", "srih_positionversion"]]);
    expect(String(discarded[0].srih_recordids)).toContain(draft.id);
    for (const entry of found.filter((candidate) => eventOf(candidate) === undefined)) expect(entry.srih_action, "the state check is a read").toBe("read");
  });

  it("fr_033 a change blocked by an open version is one `refused` entry of the door's value, and the state check is a read", async () => {
    const target = laidPosition("ML-201");
    const version = (await positionDoors.get(system, target.ownerId, target.id)).body.version;
    const found = await kept(async () => { expect((await positionDoors.update(system, ids().lead, target.id, version, { nextReviewDate: "2027-10-01" })).status).toBe(409); });
    expect(found.some((entry) => entry.srih_action === "edit" && entry.srih_outcome === "refused")).toBe(true);
    for (const entry of found) {
      expect(eventOf(entry), "a refusal never carries a position event").toBeUndefined();
      expect(["read", "edit"]).toContain(entry.srih_action);
    }
  });

  it("fr_037 a tamper attempt through a door (a write to the locked approved version) is refused and logged, with no event", async () => {
    const target = laidPosition("ML-201");
    const approved = target.versions.find((candidate) => candidate.status === "approved" && candidate.locked)!;
    const found = await kept(async () => { expect((await positionDoors.updateVersion(system, ids().owner, target.id, approved.id, "1", { wording: WORDING })).status).toBe(409); });
    expect(found.filter((entry) => entry.srih_action !== "read").map(shape)).toEqual([["edit", "refused", null, "srih_positionversion"]]);
    expect(found.some((entry) => String(entry.srih_recordids).includes(approved.id)), "the entry names the version asked for").toBe(true);
  });
});

describe("T059 reads, the request id and the wording (FR-037)", () => {
  it("fr_024 a read of a restricted position writes `read` entries, allowed, naming the caller, one per record row; a list and a search the same, no row twice", async () => {
    // Only reads of a restricted record are always logged (AM-14); ML-211 is restricted. A list and a search write one entry for all their rows, or none.
    const target = laidPosition("ML-211");
    const one = await kept(() => positionDoors.get(system, ids().owner, target.id));
    // F-006 FR-016 logs a restricted row once each, so a page of the position, its version, link and linked records is one entry per record row.
    expect(one.length, "entries of one read").toBeGreaterThan(0);
    for (const entry of one) { expect(shape(entry).slice(0, 3)).toEqual(["read", "allowed", null]); expect(entry.srih_actinguser).toBe(ids().owner); expect(entry.srih_recordcount).toBe(1); }
    expect(one.filter((entry) => entry.srih_recordtable === "srih_position" && String(entry.srih_recordids) === target.id), "the position itself, once").toHaveLength(1);
    expect(new Set(one.map((entry) => String(entry.srih_recordids))).size, "no record twice").toBe(one.length);
    for (const call of [() => positionDoors.list(system, ids().owner, { pageSize: "5" }), () => positionDoors.search(system, ids().owner, "statement")]) {
      const found = await kept(call);
      for (const entry of found) { expect(shape(entry).slice(0, 3)).toEqual(["read", "allowed", null]); expect(entry.srih_actinguser).toBe(ids().owner); }
      expect(new Set(found.map((entry) => String(entry.srih_recordids))).size, "no record twice in one request").toBe(found.length);
    }
  });

  it("fr_024 the request id a caller passes is on every entry the call writes, for a read and for a store call", async () => {
    const requestId = randomUUID();
    const target = laidPosition("ML-211");
    const read = await kept(() => callPosition(system, ids().owner, "GET", `/api/v1/positions/${target.id}`, { requestId }));
    expect(read.length).toBeGreaterThan(0);
    for (const entry of read) expect(entry.srih_requestid).toBe(requestId);
    const other = laidPosition("ML-204");
    const page = (await positionDoors.get(system, other.ownerId, other.id)).body;
    const submitted = await kept(() => callPosition(system, other.ownerId, "POST", `/api/v1/positions/${other.id}/versions/${page.openDraft.id}/submit`, { version: page.openDraft.version, requestId }));
    expect(submitted.length).toBeGreaterThan(0);
    for (const entry of submitted) expect(entry.srih_requestid).toBe(requestId);
  });

  it("fr_037 no entry written by any of these calls holds a title, wording or comment", () => {
    expect(everyEntry.length, "entries read").toBeGreaterThan(20);
    for (const entry of everyEntry) {
      const text = JSON.stringify(entry);
      for (const secret of [WORDING, TITLE, COMMENT, "Changed."]) expect(text, idOf(entry)).not.toContain(secret);
    }
  });
});
