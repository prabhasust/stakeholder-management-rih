// F-020 T048 (TS T-DRF-03; FR-020, FS-COM-01; rule AC-07, E-03 of the threat model): who may not make a commitment from a draft.
//   - a user whose role may not create commitments is offered no draft (`mayCreateCommitments` false). U5 (an approver) is such a
//     user, but cannot use capture either (confirming creates an interaction), so U5 never reaches a confirm: the door answers
//     403 before anything is read. The offer rule is checked on its own; the confirm is checked through the user it can reach
//   - an engager may create only a commitment they own (F-006): a draft given to a colleague is refused 403
//     `commitments_not_allowed` and logged. That is a unit test (tests/unit/commitment-not-allowed.test.ts): no user of the AI cases
//     holds only the engager role
//   - a commitment sent for a value that was never shown is `ai_value_unknown`, and a draft sent for `rejected` is a mismatch
// Written before the code (T052): it fails until confirm checks `ai.commitments`.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { UserAccess } from "../../packages/access-model";
import { mayCreateCommitments } from "../../services/bff/src/capture/ai/proposal-checks";
import { aiUsers, itemOwnedBy, itemRow, prepareAiCapture, startAiCaptureSystem, START_LIMIT } from "../helpers/ai-capture-door";
import { acceptingEverything, confirmWith, expectNothingSaved, openWithProposal, type OpenedWithProposal } from "../helpers/ai-capture-confirm";
import { commitmentRows, decide, draftsOf, entryOf, withCommitments } from "../helpers/ai-capture-commitments";
import type { StartedSystem } from "../helpers/started-system";
import { captureUserOn } from "../support/capture-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U5 } = aiUsers();
const CASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

/** A user holding one role in the network scope, cleared to restricted, so only the role decides. */
const holding = (role: "approver" | "engager"): UserAccess => ({
  hubUserId: "00000000-0000-4000-8000-00000000f060", roles: [role], scopes: ["network"], clearance: { network: "restricted", "retail-facing": "restricted" },
  holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
});

describe("T-DRF-03 FR-020 who is offered a draft, and who may confirm one", () => {
  it("fr_020 an approver holds no right to create a commitment, so no draft is offered; an engager does", () => {
    expect(mayCreateCommitments(holding("approver"))).toBe(false);
    expect(mayCreateCommitments(holding("engager"))).toBe(true);
  });

  it("fr_020 U5 cannot use capture: the door refuses 403 before any item or proposal is read, and no commitment is made", async () => {
    const commitmentsBefore = commitmentRows(system).length;
    const refused = await (await captureUserOn(system, U5)).open(itemOwnedBy(CASE, U1));
    expect([refused.status, refused.body?.field]).toEqual([403, "capture"]);
    expect(commitmentRows(system)).toHaveLength(commitmentsBefore);
  });
});

describe("T-DRF-03 FR-020 a commitment that does not match its draft is refused", () => {
  let opened: OpenedWithProposal;
  let before: string;
  async function open(): Promise<void> {
    opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    before = JSON.stringify(itemRow(system, opened.itemId));
  }

  // `commitments_not_allowed` for a draft given to a colleague is tested in tests/unit/commitment-not-allowed.test.ts: no user of the
  // AI cases holds only the engager role, so the door cannot be made to refuse it with the pack's users.
  it("fr_020 a commitment sent for a draft that was rejected, or for a value never shown, is refused and nothing is saved", async () => {
    await open();
    const { soft } = draftsOf(opened);
    const { body } = acceptingEverything(opened);
    // The soft draft is rejected in the outcomes, yet a commitment is sent for it.
    withCommitments(body, [entryOf(system, soft, { dueDate: "2027-01-29", owner: U1 })]);
    const mismatch = await confirmWith(opened, body);
    expect(mismatch.status, mismatch.text).toBe(400);
    expect(mismatch.body).toMatchObject({ field: "ai" });

    withCommitments(body, [entryOf(system, soft, { valueId: "5eed0000-0000-4000-8000-00000000f061", dueDate: "2027-01-29", owner: U1 })]);
    const unknown = await confirmWith(opened, body);
    expect(unknown.status, unknown.text).toBe(400);
    expect(unknown.body).toMatchObject({ field: "ai" });
    expectNothingSaved(system, opened, before);
  });
});
