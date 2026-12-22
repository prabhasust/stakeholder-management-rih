// F-022 T041 (FR-013 to FR-017, FR-020, FR-022, FR-024, FR-038, SC-003, SC-009, FS-POS-04, FS-POS-05, BRU-05; T-APR-01, T-APR-03, T-APR-05 to
// T-APR-09, T-RET-01): submit, approve, return, the owner's return to draft and discard, as the seeded users the answer key names. Doors are
// called in this process over the real records mock. The status and reason of each case are the key's cases of kind `action`; the number,
// history order and next review date are the key's `position-page` case for the pricing position. Each test counts its cases and fails on 0.
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { actionEntries, messageLayout, startIssueSystem, type IssueSystem } from "../support/issue-doors";
import { buildWorld } from "../support/f022-position-world";
import { laidPosition, positionDoors } from "../support/position-doors";

// Each test has its own started system: a key case that approves, returns or discards changes the position for every later case.
let system: IssueSystem;
beforeEach(async () => { system = await startIssueSystem(); }, 120_000);
afterEach(async () => { await system?.close(); }, 60_000);

const ids = () => messageLayout().userIds;
/** The "(test)" cases of FR-030 item 5 (ML-301 to ML-304) are made through the hub from generator inputs and are not in the seeded layout. */
const onPack = (entry: ReturnType<typeof actionEntries>[number]) => messageLayout().positions.some((position) => position.caseId === entry.caseId);
const pageOf = async (user: string, id: string) => (await positionDoors.get(system, user, id)).body;
/** The key's cases, those that change the position last, so a refusal is judged on the position as the plan lays it out. */
const inOrder = (entries: ReturnType<typeof actionEntries>) => [...entries].filter(onPack).sort((first, second) => Number(first.action!.expected.status === 200) - Number(second.action!.expected.status === 200));

/** One key case, sent as its user on the position's open version. The row versions are those the owner reads: a viewer outside the audience sees none. */
async function runCase(entry: ReturnType<typeof actionEntries>[number], comment = "Please say what the price range applies to.") {
  const target = laidPosition(entry.caseId);
  const open = target.versions.find((version) => version.status === "in-review" || version.status === "draft")!;
  const page = await pageOf(target.ownerId, target.id);
  const version = page?.openDraft?.version ?? page?.version ?? "1";
  const positionVersion = page?.version ?? "1";
  switch (entry.action!.operationId) {
    case "submitPositionVersion": return positionDoors.submit(system, entry.seededUser, target.id, open.id, version);
    case "approvePositionVersion": return positionDoors.approve(system, entry.seededUser, target.id, open.id, version, page?.openDraft?.submissionNumber ?? open.submissionNumber);
    case "returnPositionVersion": return positionDoors.returnVersion(system, entry.seededUser, target.id, open.id, version, entry.action!.expected.field === "comment" ? "" : comment);
    case "returnPositionVersionToDraft": return positionDoors.returnToDraft(system, entry.seededUser, target.id, open.id, version, "The named approver can no longer decide.");
    case "discardPositionVersion": return positionDoors.discardVersion(system, entry.seededUser, target.id, open.id, version);
    default: return positionDoors.discardUnseen(system, entry.seededUser, target.id, positionVersion);
  }
}

describe("T041 submit (FR-015)", () => {
  it("fr_015 the key's submit cases: an eligible named approver gives in-review; none or an ineligible one gives 409", async () => {
    const cases = inOrder(actionEntries("submitPositionVersion"));
    for (const entry of cases) {
      const reply = await runCase(entry);
      const { status, reason } = entry.action!.expected;
      expect(reply.status, `${entry.caseId} as ${entry.seededUser}`).toBe(status);
      if (reason) expect(reply.body.reason).toBe(reason);
      if (status === 200) {
        expect(reply.body.viewerStatus).toBe("in-review");
        expect(reply.body.openDraft).toMatchObject({ status: "in-review", submissionNumber: expect.any(Number) });
        expect(reply.body.openDraft.submittedBy.id).toBe(entry.seededUser);
        expect(reply.body.openDraft.submittedOn).toEqual(expect.any(String));
      }
    }
    expect(cases.length).toBeGreaterThanOrEqual(2);
  }, 120_000);
});

describe("T041 approve (FR-016, FR-017, FR-022, T-APR-01, T-APR-03)", () => {
  it("fr_016 the key's approve cases: the named approver gets 200; every author, another approver, a non-approver and a stranger are refused", async () => {
    const cases = inOrder(actionEntries("approvePositionVersion"));
    for (const entry of cases) {
      const before = await pageOf(laidPosition(entry.caseId).ownerId, laidPosition(entry.caseId).id);
      const reply = await runCase(entry);
      const { status, reason } = entry.action!.expected;
      expect(reply.status, `${entry.caseId} ${entry.action!.inputRef ?? ""} as ${entry.seededUser}`).toBe(status);
      if (reason) expect(reply.body.reason).toBe(reason);
      if (status === 200) {
        expect(reply.body.openDraft ?? null, "nothing open after approval").toBeNull();
        expect(reply.body.currentApproved).toMatchObject({ approvedBy: { id: entry.seededUser }, current: true });
        expect(reply.body.currentApproved.number, "the next number, no gap").toBe((before.history[0]?.number ?? 0) + 1);
        expect(reply.body.history[1]?.current ?? false, "the previous version stays history").toBe(false);
      } else {
        expect((await pageOf(laidPosition(entry.caseId).ownerId, laidPosition(entry.caseId).id)).history.length, "nothing approved").toBe(before.history.length);
      }
    }
    expect(cases.length).toBeGreaterThanOrEqual(5);
  }, 120_000);

  // ASSUMPTION: the answer key holds no "position-page after approval" case yet (its position-page cases describe the seed), so the
  // expected history is worked out from the layout: the approved versions of the pricing position plus the version In review, newest first.
  // The next review date is checked as a date after the approval day; the exact `review.months.position` cases are left to the key's owner.
  it("fr_022 the pricing position's history after approval is the layout's approved versions plus the approved one, newest first, with a next review date", async () => {
    const entry = actionEntries("approvePositionVersion").find((candidate) => candidate.caseId === "ML-201" && candidate.action!.expected.status === 200)!;
    const target = laidPosition("ML-201");
    const open = target.versions.find((version) => version.status === "in-review")!;
    const approvedBefore = target.versions.filter((version) => version.status === "approved").map((version) => version.number);
    expect((await runCase(entry)).status).toBe(200);
    const page = await pageOf(entry.seededUser, target.id);
    expect(page.history.map((version: { number: number }) => version.number)).toEqual([open.number, ...approvedBefore.sort((a, b) => b - a)]);
    expect(page.nextReviewDate, "the approval date plus the review setting").toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(page.nextReviewDate > new Date().toISOString().slice(0, 10)).toBe(true);
  }, 120_000);

  it("fr_024 an approve sent twice with the same key takes effect once, with one number", async () => {
    // Another position In review, made through the hub: owner submits, the named approver approves twice with one key.
    const owner = ids().owner;
    const made = await positionDoors.create(system, owner, { title: `Retry ${randomUUID().slice(0, 6)}`, positionType: "key-message", wording: "Wording to approve once.", sensitivity: "general", scope: "network" });
    const id = made.body.id as string;
    const draft = made.body.openDraft;
    const named = await positionDoors.nameApprover(system, owner, id, made.body.version, ids().approverNamed);
    expect(named.status, JSON.stringify(named.body)).toBe(200);
    const submitted = await positionDoors.submit(system, owner, id, draft.id, draft.version);
    expect(submitted.status, JSON.stringify(submitted.body)).toBe(200);
    const key = randomUUID();
    const send = () => positionDoors.approve(system, ids().approverNamed, id, draft.id, submitted.body.openDraft.version, submitted.body.openDraft.submissionNumber, key);
    const first = await send();
    expect(first.status, JSON.stringify(first.body)).toBe(200);
    const again = await send();
    expect(again.status).toBe(200);
    expect((await pageOf(owner, id)).history.map((version: { number: number }) => version.number)).toEqual([1]);
  });
});

describe("T041 return (FR-017, T-APR-05)", () => {
  it("fr_017 the key's return cases: no comment is 400 naming comment; with a comment the version goes back to draft; a stranger is 404; no approve right is 403", async () => {
    const cases = inOrder(actionEntries("returnPositionVersion"));
    for (const entry of cases) {
      const reply = await runCase(entry);
      const { status } = entry.action!.expected;
      expect(reply.status, `${entry.caseId} as ${entry.seededUser}`).toBe(status);
      if (entry.action!.expected.field) expect(reply.body.field).toBe(entry.action!.expected.field);
      if (status === 200) {
        const target = laidPosition(entry.caseId);
        const asOwner = await pageOf(target.ownerId, target.id);
        expect(asOwner.openDraft).toMatchObject({ status: "draft", returnComment: "Please say what the price range applies to.", returnKind: "approver-return" });
        expect(asOwner.openDraft.returnedBy.id).toBe(entry.seededUser);
        expect(asOwner.openDraft.returnedOn).toEqual(expect.any(String));
      }
    }
    expect(cases.length).toBeGreaterThanOrEqual(4);
  }, 120_000);
});

describe("T041 the owner's return to draft and discard (FR-038, FR-034)", () => {
  it("fr_038 refused while the named approver is still eligible; allowed once they are not, on a never-approved and an approved position", async () => {
    const cases = inOrder(actionEntries("returnPositionVersionToDraft"));
    for (const entry of cases) {
      const target = laidPosition(entry.caseId);
      if (entry.action!.expected.status === 200 && target.approverId !== null) {
        // The approver stops being eligible: they lose the position's scope (test hook of the records mock).
        system.harness.running.mock.changeUserAccess(system.harness.running.run.runId, target.approverId, { scopes: [] });
      }
      const reply = await runCase(entry);
      const { status, reason } = entry.action!.expected;
      expect(reply.status, `${entry.caseId} ${entry.action!.inputRef ?? ""}`).toBe(status);
      if (reason) expect(reply.body.reason).toBe(reason);
      if (status === 200) expect(reply.body.openDraft).toMatchObject({ status: "draft", returnKind: "owner-return" });
    }
    // ML-302 and ML-303 are made through the hub (below); the layout holds the one case that is refused while the approver is eligible.
    expect(cases.length).toBeGreaterThanOrEqual(1);
  }, 120_000);

  it("fr_034 the key's discard cases: a version In review is 409 version_in_review; a Draft is discarded; the blind discard follows the key", async () => {
    const cases = inOrder([...actionEntries("discardPositionVersion"), ...actionEntries("discardOpenDraftUnseen")]);
    for (const entry of cases) {
      const reply = await runCase(entry);
      const { status, reason } = entry.action!.expected;
      expect(reply.status, `${entry.caseId} ${entry.action!.operationId} as ${entry.seededUser}`).toBe(status);
      if (reason) expect(reply.body.reason).toBe(reason);
    }
    expect(cases.length).toBeGreaterThanOrEqual(5);
  }, 120_000);
});

describe("T041 the generator-input cases ML-301 to ML-304 (FR-016, FR-022, FR-038)", () => {
  const generated = (inputRef: string) => {
    const found = ["approvePositionVersion", "returnPositionVersionToDraft"].flatMap((operation) => actionEntries(operation)).find((entry) => entry.action!.inputRef === inputRef);
    expect(found, inputRef).toBeDefined();
    return found!;
  };
  /** A position In review, set up through the mock's test hook with the content the generator input says; the doors are what is tested. */
  const inReviewWorld = (status: "never-approved" | "approved", approver: string, authors: string[]) =>
    buildWorld(system.harness.running, { positionStatus: status, version: "in-review", approver, authors, owner: ids().owner });
  const pageVersionOf = async (user: string, world: { positionId: string; versionId?: string }) => {
    const reply = await positionDoors.get(system, user, world.positionId);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    return reply.body.openDraft;
  };

  it("fr_016 ML-301: an author who is also the named approver is refused approval, 409 own_draft, whatever else they hold", async () => {
    const entry = generated("in-review-by-its-named-approver");
    const world = inReviewWorld("never-approved", entry.seededUser, [entry.seededUser]);
    const open = await pageVersionOf(entry.seededUser, world);
    const reply = await positionDoors.approve(system, entry.seededUser, world.positionId, world.versionId!, open.version, open.submissionNumber);
    expect(reply.status).toBe(entry.action!.expected.status);
    expect(reply.body.reason).toBe(entry.action!.expected.reason);
    expect((await pageVersionOf(ids().owner, world)).status, "nothing changes").toBe("in-review");
  });

  it("fr_038 ML-302 and ML-303: the owner returns to draft once the named approver is no longer eligible, on a never-approved and on an approved position", async () => {
    const entries = ["named-approver-stops-being-eligible-never-approved", "named-approver-stops-being-eligible-approved"].map(generated);
    for (const entry of entries) {
      const approved = entry.action!.inputRef!.endsWith("-approved");
      const status = approved ? "approved" : "never-approved";
      const eligible = inReviewWorld(status, ids().approverNamed, [ids().author]);
      const eligibleOpen = await pageVersionOf(entry.seededUser, eligible);
      const stillEligible = await positionDoors.returnToDraft(system, entry.seededUser, eligible.positionId, eligible.versionId!, eligibleOpen.version, "Taking it back.");
      expect(stillEligible.body.reason, "refused while the approver can still decide").toBe("approver_still_eligible");
      // A named user who holds no approver role stands for an approver who is no longer eligible (the records mock's own test for it).
      const world = inReviewWorld(status, ids().engagerGeneral, [ids().author]);
      const open = await pageVersionOf(entry.seededUser, world);
      const reply = await positionDoors.returnToDraft(system, entry.seededUser, world.positionId, world.versionId!, open.version, "The approver can no longer decide.");
      expect(reply.status, entry.action!.inputRef).toBe(entry.action!.expected.status);
      expect(reply.body.openDraft).toMatchObject({ status: "draft", returnKind: "owner-return", wording: open.wording });
    }
  });

  it("fr_022 ML-304: content changed behind the routes after submission is 409 content_changed and nothing is approved", async () => {
    const entry = generated("content-differs-from-submitted");
    const world = inReviewWorld("never-approved", entry.seededUser, [ids().author]);
    const open = await pageVersionOf(entry.seededUser, world);
    system.harness.running.mock.changeRow(system.harness.running.run.runId, "srih_positionversions", world.versionId!, { srih_body: "Altered behind the routes." });
    const fresh = await pageVersionOf(entry.seededUser, world);
    const reply = await positionDoors.approve(system, entry.seededUser, world.positionId, world.versionId!, fresh.version, open.submissionNumber);
    expect(reply.status).toBe(entry.action!.expected.status);
    expect(reply.body.reason).toBe(entry.action!.expected.reason);
    expect((await pageVersionOf(ids().owner, world)).status).toBe("in-review");
  });
});

describe("T041 the return comment's audience (FR-017, NFR-SEC-A03)", () => {
  it("nfr_sec_a03 the return comment shows to the owner and authors only, and a resubmit clears it", async () => {
    const owner = ids().owner;
    const made = await positionDoors.create(system, owner, { title: `Return ${randomUUID().slice(0, 6)}`, positionType: "key-message", wording: "Wording that is returned.", sensitivity: "general", scope: "network" });
    const draft = made.body.openDraft;
    await positionDoors.nameApprover(system, owner, made.body.id, made.body.version, ids().approverNamed);
    const submitted = await positionDoors.submit(system, owner, made.body.id, draft.id, draft.version);
    const returned = await positionDoors.returnVersion(system, ids().approverNamed, made.body.id, draft.id, submitted.body.openDraft.version, "Too vague.");
    expect(returned.status, JSON.stringify(returned.body)).toBe(200);
    // The approver of a never-approved position no longer opens it: the reply carries nothing about it.
    // F-032 (CR-F032-04): the reply also carries how many people were not told. Here the owner is the only author, so nobody is left out.
    expect(returned.body).toEqual({ returned: true, notNotifiedCount: 0 });
    expect((await positionDoors.get(system, ids().approverNamed, made.body.id)).status).toBe(404);
    const asOwner = await pageOf(owner, made.body.id);
    expect(asOwner.openDraft.returnComment).toBe("Too vague.");
    const again = await positionDoors.nameApprover(system, owner, made.body.id, asOwner.version, ids().approverNamed);
    expect(again.status).toBe(200);
    const resubmitted = await positionDoors.submit(system, owner, made.body.id, draft.id, asOwner.openDraft.version);
    expect(resubmitted.status, JSON.stringify(resubmitted.body)).toBe(200);
    expect((await pageOf(ids().approverNamed, made.body.id)).openDraft.returnComment ?? null, "the approver never sees it").toBeNull();
    expect(resubmitted.body.openDraft.returnComment ?? null, "a resubmit clears it").toBeNull();
  });
});
