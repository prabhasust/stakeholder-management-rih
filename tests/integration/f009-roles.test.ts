// T028 (FR-006, FS-ACC-01, FS-ACC-02, FS-ACC-04, SYN-PRN-02): role, acting role and clearance follow the directory.
// The pack has no lasting role-group change kind (data-model §2), so ROLE-01 and ROLE-02 use the user of the
// `acting_role_start` / `acting_role_end` records and their two answer-key entries. The role's action is decided by
// F-006's records path on the confirmed groups (tests/support/f009-change-world.ts); an F-006 refusal of a change is
// `not_allowed`, which the backend answers 403. Simulated time.
import { afterEach, describe, expect, it } from "vitest";
import {
  answerKeyEntry, changesOfKind, recordsVisibleTo, startChangeWorld, type ChangeRecord, type ChangeWorld,
} from "../support/f009-change-world";

const ACTING_START = changesOfKind("acting_role_start")[0];
const ACTING_END = changesOfKind("acting_role_end")[0];
const CLEARANCE_LOSS = changesOfKind("clearance_loss")[0];
const CLEARANCE_GAIN = changesOfKind("clearance_gain")[0];

let world: ChangeWorld | undefined;
afterEach(async () => { await world?.close(); world = undefined; });

async function startWith(changes: ChangeRecord[]): Promise<ChangeWorld> {
  world = await startChangeWorld({ changes });
  world.at(0);
  expect((await world.pickup.runNow()).kind).toBe("succeeded");
  return world;
}

/** A synthetic submitter: a Position Version is never approved by the person who submitted it (AM-03). */
const SUBMITTER = "0e5a1000-0000-5000-8000-0000000000aa";

/**
 * Approves a Position Version in review, in the user's scope at general level: the approver role's right
 * (F-006 role-rights, `approve` on `position-version`). The version's position names `approver`.
 * Returns "allowed", or F-006's refusal category.
 */
async function approve(started: ChangeWorld, token: string, scope: string, approver: string): Promise<string> {
  const positionId = started.accessWorld.store.put("position", { scope, sensitivity: "general", status: "approved", approver });
  const versionId = started.accessWorld.store.put("position-version", { scope, sensitivity: "general", status: "in-review", submittedBy: SUBMITTER, position: positionId });
  const asked = await started.recordsFor(token);
  if ("refused" in asked) return `refused ${asked.refused.kind === "refused" ? asked.refused.status : asked.refused.kind}`;
  const result = await asked.records.approve("position-version", versionId, "1");
  return result.status === "success" ? "allowed" : result.error.category;
}

describe("TS-F009-ROLE-01 TS-F009-ROLE-02 FR-006 a role group added, then removed (the acting role)", () => {
  it("TS-F009-ROLE-02 FR-006 approve is refused before, allowed after the start is read (new token), refused after the end is read", async () => {
    const started = await startWith([ACTING_START]);
    const user = ACTING_START.directoryObjectId;
    const startEntry = answerKeyEntry(ACTING_START.changeId);
    const endEntry = answerKeyEntry(ACTING_END.changeId);
    const scope = startEntry.expectedAfterHour!.scopes[0];
    expect(startEntry.expectedBefore.roles).not.toContain("approver");
    expect(startEntry.expectedAfterHour!.roles).toContain("approver");
    expect(endEntry.expectedAfterHour!.roles).not.toContain("approver");

    // DEC-F022-16 and CR-F022-01 B: approving is the named approver's right only, narrowing F-009's role-based approve
    // (access narrows, never widens). A holder of the approver role who is not the named approver cannot approve; the
    // named approver, who holds the role, can. "Someone else" is a synthetic id.
    const someoneElse = "0e5a1000-0000-5000-8000-0000000000bb";
    // This first refusal and the last one below are for lacking the role; only the someoneElse assertion exercises the named-approver rule.
    expect(await approve(started, started.tokenFor(user), scope, user)).toBe("not_allowed");

    started.at(5);
    await started.playThenRead(ACTING_START);
    started.at(16);
    const actingToken = started.tokenFor(user);
    // TS-F009-ROLE-01: the role group added gives the role the answer key names, after the next read and a new token.
    expect(await started.accessSummary(actingToken)).toMatchObject({ roles: [...startEntry.expectedAfterHour!.roles].sort() });
    const me = await started.ask("/api/me", actingToken);
    expect(me.reply.status).toBe(200);
    expect(me.reply.json().roles).toContain("approver");
    expect(await approve(started, actingToken, scope, user)).toBe("allowed");
    // A role holder who is not the named approver cannot approve (DEC-F022-16).
    expect(await approve(started, actingToken, scope, someoneElse)).toBe("not_allowed");

    started.at(30);
    await started.playThenRead(ACTING_END);
    // The same token, still unexpired, holds the approver group; the directory no longer does.
    expect(await started.accessSummary(actingToken)).toMatchObject({ roles: [...endEntry.expectedAfterHour!.roles].sort() });
    expect(await approve(started, actingToken, scope, user)).toBe("not_allowed");
    const after = await started.ask("/api/me", actingToken);
    expect(after.reply.json().roles).not.toContain("approver");
  });
});

describe("TS-F009-ROLE-03 FR-006 clearance follows the directory", () => {
  it("TS-F009-ROLE-03 FS-ACC-04 clearance_loss: 0 records of the lost level by list, search and direct link, old token or new", async () => {
    const started = await startWith([CLEARANCE_LOSS]);
    const user = CLEARANCE_LOSS.directoryObjectId;
    const expected = answerKeyEntry(CLEARANCE_LOSS.changeId);
    const lost = expected.expectedBefore.clearance.filter((level) => !expected.expectedAfterHour!.clearance.includes(level));
    expect(lost).toEqual(["restricted"]);
    const token = started.tokenFor(user);
    const lostIds = started.records.filter((record) => lost.includes(record.sensitivity)).map((record) => record.id);
    expect((await started.reach(token)).opened.filter((id) => lostIds.includes(id)).length).toBeGreaterThan(0);

    started.at(5);
    await started.playThenRead(CLEARANCE_LOSS);
    // The pack's clearance loss steps down a level: the restricted group goes and the sensitive group is added. The
    // old token lacks the added group, so it is refused (refresh once) and reaches nothing.
    const stale = await started.reach(token);
    expect(stale.refused).toMatchObject({ status: 401, reason: "token_predates_change" });
    expect(stale).toMatchObject({ listed: [], found: [], opened: [] });

    started.at(16);
    const after = await started.reach(started.tokenFor(user));
    for (const route of ["listed", "found", "opened"] as const) {
      expect(after[route].filter((id) => lostIds.includes(id)), route).toEqual([]);
    }
    expect(after.opened).toEqual(recordsVisibleTo(started.records, expected.expectedAfterHour!));
    expect(after.opened.length).toBeGreaterThan(0);
  });

  it("TS-F009-ROLE-03 FS-ACC-04 clearance_gain: the new level's records are returned after the refresh", async () => {
    const started = await startWith([CLEARANCE_GAIN]);
    const user = CLEARANCE_GAIN.directoryObjectId;
    const expected = answerKeyEntry(CLEARANCE_GAIN.changeId);
    const gained = expected.expectedAfterHour!.clearance.filter((level) => !expected.expectedBefore.clearance.includes(level));
    const gainedIds = started.records.filter((record) => gained.includes(record.sensitivity) && expected.expectedAfterHour!.scopes.includes(record.scope)).map((record) => record.id);
    expect(gainedIds.length).toBeGreaterThan(0);
    const oldToken = started.tokenFor(user);
    expect((await started.reach(oldToken)).opened.filter((id) => gainedIds.includes(id))).toEqual([]);

    started.at(5);
    await started.playThenRead(CLEARANCE_GAIN);
    started.at(16);
    expect((await started.reach(oldToken)).refused).toMatchObject({ status: 401, reason: "token_predates_change" });
    const after = await started.reach(started.tokenFor(user));
    expect(after.opened).toEqual(recordsVisibleTo(started.records, expected.expectedAfterHour!));
    expect(after.opened).toEqual(expect.arrayContaining(gainedIds));
  });
});
