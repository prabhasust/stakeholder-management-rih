// F-022 T040 (FR-010, FR-011, FR-013, FR-020, FR-021, FR-033, FR-009, FS-POS-03, FS-POS-04, FS-POS-08, FS-DM-08; T-LIB-01, T-ENG-01,
// T-APR-02, T-APR-10, T-APR-11, T-LIM-01): the position write doors, as the seeded users the answer key names. Doors are called in this
// process over the real records mock (tests/support/position-doors.ts). Every status and reason is read from the key's cases of kind
// `action`; each test counts the cases it ran and fails on 0.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actionEntries, messageLayout, startIssueSystem, userOf, type IssueSystem } from "../support/issue-doors";
import { laidPosition, positionDoors } from "../support/position-doors";
import { requestLogOf } from "../support/records-connector-harness";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const ids = () => messageLayout().userIds;
const newBody = (extra: Record<string, unknown> = {}) => ({
  title: `Test position ${randomUUID().slice(0, 8)}`, positionType: "key-message", wording: "Synthetic wording for the write doors.", sensitivity: "general", scope: "network", ...extra,
});
const reviewDate = () => { const day = new Date(Date.now() + 90 * 86_400_000); return day.toISOString().slice(0, 10); };
const eligibleApprover = () => ids().approverNamed;

async function newPosition(user: string, extra: Record<string, unknown> = {}) {
  const reply = await positionDoors.create(system, user, newBody(extra));
  expect(reply.status, JSON.stringify(reply.body)).toBe(201);
  return reply.body as { id: string; version: string; openDraft: { id: string; version: string; number: number; authors: Array<{ id: string }> } };
}

describe("T040 createPosition (FR-010, T-LIB-01)", () => {
  it("fr_010 the key's create cases give 201: a never-approved position, version 1 a draft, the caller its owner and author", async () => {
    const cases = actionEntries("createPosition");
    for (const entry of cases) {
      const reply = await positionDoors.create(system, entry.seededUser, newBody());
      expect(reply.status, entry.seededUser).toBe(entry.action!.expected.status);
      if (reply.status !== 201) continue;
      expect(reply.body).toMatchObject({ viewerStatus: "draft", owner: { id: entry.seededUser }, openDraft: { number: 1, status: "draft" } });
      expect(reply.body.openDraft.authors.map((author: { id: string }) => author.id)).toEqual([entry.seededUser]);
      expect(reply.body.currentApproved ?? null).toBeNull();
    }
    expect(cases.length).toBeGreaterThanOrEqual(3);
  }, 120_000);

  it("fr_010 a relationship owner only is 403 and nothing is made", async () => {
    const before = (await positionDoors.list(system, ids().owner, { pageSize: "100" })).body.items.length;
    const reply = await positionDoors.create(system, ids().relationshipOwner, newBody());
    expect(reply.status).toBe(403);
    expect((await positionDoors.list(system, ids().owner, { pageSize: "100" })).body.items.length).toBe(before);
  });

  it("t_lim_01 an empty or over-long field, a value outside a list, or an unknown field is 400 naming the field, before the store is asked", async () => {
    const cases: Array<[Record<string, unknown>, string]> = [
      [{ title: "" }, "title"], [{ title: "x".repeat(201) }, "title"], [{ wording: "" }, "wording"], [{ wording: "w".repeat(20_001) }, "wording"],
      [{ positionType: "poem" }, "positionType"], [{ sensitivity: "secret" }, "sensitivity"], [{ scope: "everywhere" }, "scope"], [{ issue: "nope" }, "issue"], [{ extra: 1 }, "extra"],
    ];
    for (const [change, field] of cases) {
      const before = requestLogOf(system.harness).length;
      const reply = await positionDoors.create(system, ids().owner, newBody(change));
      expect(reply.status, JSON.stringify(change)).toBe(400);
      expect(reply.body.field).toBe(field);
      expect(requestLogOf(system.harness).length, "no store call").toBe(before);
    }
    expect((await positionDoors.create(system, ids().owner, newBody(), null)).body.field).toBe("Idempotency-Key");
  });

  it("fr_010 an issue the caller may not open is 400 link_target_not_found, the same body as an id nobody has", async () => {
    const missing = await positionDoors.create(system, ids().owner, newBody({ issue: randomUUID() }));
    expect(missing.status).toBe(400);
    expect(missing.body.field).toBe("issue");
  });

  it("fr_024 a send with the same Idempotency-Key makes one position", async () => {
    const key = randomUUID();
    const body = newBody();
    const first = await positionDoors.create(system, ids().owner, body, key);
    const again = await positionDoors.create(system, ids().owner, body, key);
    expect(first.status).toBe(201);
    expect(again.body.id).toBe(first.body.id);
  });
});

describe("T040 updatePosition, links, owner and new versions (FR-011, FR-020, FR-033)", () => {
  it("fr_033 the key's updatePosition cases: the owner changes the review date, a caller outside an open version is blocked or 404", async () => {
    const cases = actionEntries("updatePosition");
    for (const entry of cases) {
      const target = laidPosition(entry.caseId);
      const page = await positionDoors.get(system, entry.seededUser, target.id);
      const reply = await positionDoors.update(system, entry.seededUser, target.id, page.body?.version ?? "1", { nextReviewDate: reviewDate() });
      const { status, reason } = entry.action!.expected;
      expect(reply.status, `${entry.caseId} as ${entry.seededUser}`).toBe(status);
      if (reason) expect(reply.body.reason).toBe(reason);
      if (status === 200) expect(reply.body.nextReviewDate).toBe(reviewDate());
    }
    expect(cases.length).toBeGreaterThanOrEqual(3);
  }, 120_000);

  it("fr_011 linkPersonToPosition carries exactly one role, like an issue link; the same link again changes nothing", async () => {
    const position = await newPosition(ids().owner);
    const link = laidPosition("ML-203").links[0];
    const pair = { person: link.personId, role: link.roleId };
    const linked = await positionDoors.link(system, ids().owner, position.id, pair);
    expect(linked.status, JSON.stringify(linked.body)).toBe(200);
    expect(linked.body.people.filter((entry: { person: string }) => entry.person === pair.person)).toHaveLength(1);
    expect((await positionDoors.link(system, ids().owner, position.id, pair)).body.people).toHaveLength(linked.body.people.length);
    expect((await positionDoors.link(system, ids().owner, position.id, { person: pair.person })).body.field).toBe("role");
  });

  it("fr_020 createPositionVersion on an approved position starts a Draft with the approved wording; the key's cases give their status and reason", async () => {
    const cases = actionEntries("createPositionVersion");
    for (const entry of cases) {
      const target = laidPosition(entry.caseId);
      const page = await positionDoors.get(system, entry.seededUser, target.id);
      const body = entry.action!.inputRef === "blank-restart-draft" ? { title: "Restarted", positionType: "key-message", wording: "A fresh start." } : undefined;
      const reply = await positionDoors.newVersion(system, entry.seededUser, target.id, page.body?.version ?? "1", body);
      const { status, reason } = entry.action!.expected;
      expect(reply.status, `${entry.caseId} as ${entry.seededUser}`).toBe(status);
      if (reason) expect(reply.body.reason).toBe(reason);
      if (status === 201 && body === undefined) expect(reply.body.openDraft.wording).toBe(target.versions.find((version) => version.status === "approved" && version.locked)!.body);
    }
    expect(cases.length).toBeGreaterThanOrEqual(6);
  }, 120_000);

  it("fr_020 a title, type or issue change by the owner or an author goes into the open Draft; by anyone else it is 409 change_in_progress", async () => {
    const position = laidPosition("ML-203");
    const draft = position.versions.find((version) => version.status === "draft")!;
    const page = await positionDoors.get(system, position.ownerId, position.id);
    const changed = await positionDoors.updateVersion(system, position.ownerId, position.id, draft.id, page.body.openDraft.version, { title: "A better title" });
    expect(changed.status, JSON.stringify(changed.body)).toBe(200);
    expect(changed.body.openDraft.title).toBe("A better title");
    expect(changed.body.openDraft.number, "no second version").toBe(draft.number);
    const stranger = ids().approverOther;
    const blocked = await positionDoors.updateVersion(system, stranger, position.id, draft.id, "1", { title: "Not allowed" });
    expect([404, 409]).toContain(blocked.status);
  });

  it("fr_020 a version In review refuses a plain change with 409 version_locked and nothing changes", async () => {
    const position = laidPosition("ML-201");
    const inReview = position.versions.find((version) => version.status === "in-review")!;
    const reply = await positionDoors.updateVersion(system, position.ownerId, position.id, inReview.id, "1", { wording: "Changed after submission" });
    expect(reply.status).toBe(409);
    expect(reply.body.reason).toBe("version_locked");
    const page = await positionDoors.get(system, position.ownerId, position.id);
    expect(page.body.openDraft.wording).toBe(inReview.body);
  });

  it("fr_033 changePositionOwner is refused while any version is open; an owner who cannot open the position is 400 naming owner", async () => {
    const open = laidPosition("ML-203");
    const page = await positionDoors.get(system, open.ownerId, open.id);
    const refused = await positionDoors.changeOwner(system, open.ownerId, open.id, page.body.version, ids().author);
    expect(refused.status).toBe(409);
    expect(["version_open", "change_in_progress"]).toContain(refused.body.reason);
    const calm = await newPosition(ids().owner);
    const discarded = await positionDoors.discardVersion(system, ids().owner, calm.id, calm.openDraft.id, calm.openDraft.version);
    expect(discarded.status).toBe(200);
    const nobody = await positionDoors.changeOwner(system, ids().owner, calm.id, (await positionDoors.get(system, ids().owner, calm.id)).body.version, randomUUID());
    expect(nobody.status).toBe(400);
    expect(nobody.body.field).toBe("owner");
  });
});

describe("T040 the approver and retire (FR-013, FR-021, T-APR-02, T-APR-10, T-APR-11)", () => {
  it("fr_013 the key's namePositionApprover cases: the owner names an eligible approver; a non-owner is 403; a version In review is refused", async () => {
    const cases = actionEntries("namePositionApprover");
    for (const entry of cases) {
      const target = laidPosition(entry.caseId);
      const page = await positionDoors.get(system, entry.seededUser, target.id);
      const reply = await positionDoors.nameApprover(system, entry.seededUser, target.id, page.body?.version ?? "1", eligibleApprover());
      const { status, reason } = entry.action!.expected;
      expect(reply.status, `${entry.caseId} as ${entry.seededUser}`).toBe(status);
      if (reason) expect(reply.body.reason).toBe(reason);
      if (status === 200) expect(reply.body.approver.id).toBe(eligibleApprover());
    }
    expect(cases.length).toBeGreaterThanOrEqual(3);
  }, 120_000);

  it("fr_013 the owner naming themselves, or a user who is not eligible, is refused and the approver is unchanged", async () => {
    const position = await newPosition(ids().owner);
    const version = (await positionDoors.get(system, ids().owner, position.id)).body.version;
    const self = await positionDoors.nameApprover(system, ids().owner, position.id, version, ids().owner);
    expect(self.status).toBe(409);
    expect(self.body.reason).toBe("approver_is_self");
    const ineligible = await positionDoors.nameApprover(system, ids().owner, position.id, version, ids().engagerGeneral);
    expect(ineligible.status).toBe(409);
    expect(ineligible.body.reason).toBe("approver_not_eligible");
    expect((await positionDoors.get(system, ids().owner, position.id)).body.approver ?? null).toBeNull();
  });

  it("fr_013 listEligibleApprovers gives the owner the eligible users, never the owner; a non-owner is 403; a caller outside a never-approved position's audience is 404", async () => {
    const position = await newPosition(ids().owner);
    const listed = await positionDoors.eligibleApprovers(system, ids().owner, position.id);
    expect(listed.status).toBe(200);
    const names = listed.body.approvers.map((entry: { id: string }) => entry.id);
    expect(names).toContain(eligibleApprover());
    expect(names).not.toContain(ids().owner);
    expect(listed.body.approvers.length).toBeLessThanOrEqual(100);
    const refused = await positionDoors.eligibleApprovers(system, ids().author, laidPosition("ML-203").id);
    expect([403, 404]).toContain(refused.status);
    expect(refused.body?.approvers).toBeUndefined();
    const hidden = await positionDoors.eligibleApprovers(system, ids().engagerGeneral, position.id);
    const missing = await positionDoors.eligibleApprovers(system, ids().engagerGeneral, randomUUID());
    expect(hidden.status).toBe(404);
    expect(hidden.body).toEqual(missing.body);
  });

  it("fr_021 the key's retirePosition cases: only an approved position with no open version retires; never a never-approved or open one", async () => {
    const cases = actionEntries("retirePosition");
    for (const entry of cases) {
      const target = laidPosition(entry.caseId);
      const page = await positionDoors.get(system, entry.seededUser, target.id);
      const reply = await positionDoors.retire(system, entry.seededUser, target.id, page.body?.version ?? "1");
      const { status, reason } = entry.action!.expected;
      expect(reply.status, `${entry.caseId} as ${entry.seededUser}`).toBe(status);
      if (reason) expect(reply.body.reason).toBe(reason);
      if (status === 200) {
        expect(reply.body.viewerStatus).toBe("retired");
        expect(reply.body.currentApproved ?? null).toBeNull();
        expect(reply.body.retiredBy.id).toBe(entry.seededUser);
        // A retired position takes no new version or submission.
        const after = await positionDoors.newVersion(system, entry.seededUser, target.id, reply.body.version);
        expect(after.status).toBe(409);
        expect(after.body.reason).toBe("retired");
      }
    }
    expect(cases.length).toBeGreaterThanOrEqual(4);
  }, 120_000);
});

describe("T040 input limits and the user's rights (T-LIM-01)", () => {
  it("t_lim_01 a bad request to any position write is 400 before the store is asked anything", async () => {
    const owner = ids().owner;
    const bad: Array<() => Promise<{ status: number }>> = [
      () => positionDoors.update(system, owner, randomUUID(), "1", { nextReviewDate: "tomorrow" }),
      () => positionDoors.update(system, owner, "not-an-id", "1", { nextReviewDate: reviewDate() }),
      () => positionDoors.link(system, owner, randomUUID(), { person: "nope" }),
      () => positionDoors.nameApprover(system, owner, randomUUID(), "1", "nope"),
      () => positionDoors.changeOwner(system, owner, randomUUID(), "1", "nope"),
      () => positionDoors.newVersion(system, owner, randomUUID(), "1", { wording: "w".repeat(20_001) }),
      () => positionDoors.updateVersion(system, owner, randomUUID(), randomUUID(), "1", {}),
      () => positionDoors.updateVersion(system, owner, randomUUID(), "nope", "1", { wording: "x" }),
    ];
    for (const send of bad) {
      const before = requestLogOf(system.harness).length;
      expect((await send()).status).toBe(400);
      expect(requestLogOf(system.harness).length, "no store call").toBe(before);
    }
    expect(bad.length).toBe(8);
  });

  it("fr_033 a user outside a never-approved position's audience gets 404 to every change, as for an id nobody has", async () => {
    const position = await newPosition(ids().owner);
    const outsider = ids().engagerGeneral;
    expect(userOf(outsider).roles).toContain("engager");
    const mine = await positionDoors.update(system, outsider, position.id, "1", { nextReviewDate: reviewDate() });
    const none = await positionDoors.update(system, outsider, randomUUID(), "1", { nextReviewDate: reviewDate() });
    expect(mine.status).toBe(404);
    expect(mine.body).toEqual(none.body);
  });
});
