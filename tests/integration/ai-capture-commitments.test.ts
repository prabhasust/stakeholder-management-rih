// F-020 T049 (TS T-DRF-04, T-DRF-05; FR-021, FR-016, FS-AIC-04, FS-INT-03, NFR-INT-03): the commitments a confirm makes, and what
// happens when the second phase does not finish. U1 on the showcase email CAP-C37; its two drafts have no proposed owner, so the
// hard one is `edited` (U1 is named its owner) and the soft one is rejected.
//   T-DRF-04 exactly one commitment, made from the new interaction, linking the interaction's people with their roles
//   T-DRF-05 a second phase that has not run leaves the confirm 201 and the item `confirming` with no commitment; a run that
//            fails changes nothing; two runs after it give exactly one commitment (fixed id), each row recorded once, and the
//            item's `aiProposal` empty; the same run on a state put back to `confirming` doubles nothing
//   a dismissed item and a confirm that was refused make no commitment
// How the second phase is held back: the user's follow-up run is held (the capture locks are in this process), so the confirm's
// own straight-after run does not start, as when another run is going. A store failure is the records mock's `down` fault.
// Written before the code (T052): it fails until the second phase exists.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsers, itemOwnedBy, itemRow, keyCase, logRowsOf, logRowsOfProposal, prepareAiCapture, proposalStateOf, startAiCaptureSystem, START_LIMIT, storeAs,
} from "../helpers/ai-capture-door";
import { acceptingEverything, confirmWith, linksOf, openWithProposal, type OpenedWithProposal } from "../helpers/ai-capture-confirm";
import { commitmentRows, commitmentsOfInteraction, decide, draftsOf, entryOf, runFollowUps, withCommitments } from "../helpers/ai-capture-commitments";
import { canberraDateOf } from "../../packages/commitment-rules";
import type { PendingCommitment } from "../../services/bff/src/capture/ai/proposal-types";
import * as locks from "../../services/bff/src/capture/capture-locks";
import { firstHistory, historyWrite } from "../../services/bff/src/commitments/commitment-status";
import type { StartedSystem } from "../helpers/started-system";
import { captureUserOn, storedItem } from "../support/capture-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const CASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); system.records.setFault("none"); }, 120_000);

type Request = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a request is edited freely by each test

/** The request that makes the hard draft a commitment (U1 owns it) and rejects the soft one. */
function oneCommitment(opened: OpenedWithProposal): Request {
  const { hard, soft } = draftsOf(opened);
  const { body } = acceptingEverything(opened);
  decide(body, hard.valueId, "edited");
  decide(body, soft.valueId, "rejected");
  withCommitments(body, [entryOf(system, hard, { owner: U1 })]);
  return body;
}

const pendingCommitments = (itemId: string): unknown[] => ((proposalStateOf(system, itemId) as { commitments?: unknown[] } | null)?.commitments ?? []);

/**
 * Makes the pending commitment as phase 2a would have, under its fixed id, as U1: the commitment and its three history rows. Used to
 * show a phase 2 that stopped after 2a. (An item cannot be put back to `confirming`: the store does not change a confirmed item.)
 */
async function makeEarlier(pending: PendingCommitment, interactionId: string): Promise<void> {
  const { connector, context } = storeAs(system, U1);
  const now = new Date();
  const history = firstHistory({ dueDate: pending.dueDate, owner: pending.owner, status: pending.status }, U1, now).map((change) => historyWrite(randomUUID(), pending.commitment, change));
  const { title, madeBy, dueDate, status, owner } = pending;
  const read = await connector.readRecord(context, "interaction", interactionId, ["scope", "sensitivity"]);
  if (read.status !== "success") throw new Error("The interaction could not be read.");
  const interaction = read.value;
  const made =await connector.applyChangeSet(context, [
    {
      action: "create", table: "commitment", id: pending.commitment,
      fields: { title, madeBy, dueDate, status, responsiblePerson: owner, scope: interaction.scope, sensitivity: interaction.sensitivity, dueDateSetOn: canberraDateOf(now), sourceInteraction: interactionId },
    },
    ...history,
  ]);
  expect(made.status, JSON.stringify(made)).toBe("success");
}

/** Confirms while U1's follow-up run is held, so the second phase has not run when the confirm answers. */
async function confirmWithSecondPhaseNotRun(opened: OpenedWithProposal, body: Request) {
  return locks.withFollowUpLock(U1, () => confirmWith(opened, body));
}

describe("T-DRF-04 FR-021 an accepted draft becomes exactly one commitment", () => {
  it("fr_021 one commitment from the new interaction, as the key's hard commitment, linking the interaction's people with their roles", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const before = commitmentRows(system).length;
    const saved = await confirmWith(opened, oneCommitment(opened));
    expect(saved.status, saved.text).toBe(201);
    const interactionId = String(saved.body.interactionId);

    expect(commitmentRows(system), "exactly one commitment").toHaveLength(before + 1);
    const [made] = commitmentsOfInteraction(system, interactionId);
    const [hard] = keyCase(CASE).groundTruth.commitments.filter((promise) => promise.strength === "hard");
    expect(made).toMatchObject({ srih_title: hard.title, srih_madeby: hard.madeBy, srih_duedate: hard.dueDate, srih_status: "open", _srih_responsibleperson_value: U1 });

    const linked = (rows: Array<Record<string, unknown>>) => rows.map((link) => `${String(link._srih_person_value)}|${String(link._srih_role_value)}`).sort();
    const ofCommitment = system.records.readRows("srih_links").filter((link) => String(link._srih_artefact_value ?? "").toLowerCase() === String(made.srih_commitmentid).toLowerCase());
    expect(linked(ofCommitment), "the commitment links the interaction's people with their roles").toEqual(linked(linksOf(system, interactionId)));
    expect(proposalStateOf(system, opened.itemId), "the second phase is done").toBeNull();
  });
});

describe("T-DRF-05 NFR-INT-03 a second phase that does not finish is finished later, once", () => {
  it("fr_021 held back: the confirm is 201, the item is `confirming`, and there is no commitment and no outcome yet", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const before = commitmentRows(system).length;
    const saved = await confirmWithSecondPhaseNotRun(opened, oneCommitment(opened));
    expect(saved.status, saved.text).toBe(201);
    expect(proposalStateOf(system, opened.itemId)).toMatchObject({ state: "confirming", interactionId: saved.body.interactionId });
    expect(pendingCommitments(opened.itemId), "the accepted commitment waits on the item").toHaveLength(1);
    expect(commitmentRows(system)).toHaveLength(before);
    expect(logRowsOf(system, opened.itemId).every((row) => row.srih_action === undefined || row.srih_action === null), "no outcome yet").toBe(true);
  });

  it("fr_021 a run while the store is down finishes nothing; two runs after it give one commitment, each row recorded once, and `aiProposal` null", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const before = commitmentRows(system).length;
    const saved = await confirmWithSecondPhaseNotRun(opened, oneCommitment(opened));
    const interactionId = String(saved.body.interactionId);

    system.records.setFault("down");
    const failed = await runFollowUps(system, U1);
    system.records.setFault("none");
    expect(failed.status, failed.text).not.toBe(200);
    expect(commitmentRows(system), "a failed run made nothing").toHaveLength(before);
    expect(proposalStateOf(system, opened.itemId)?.state).toBe("confirming");

    const first = await runFollowUps(system, U1);
    expect(first.status, first.text).toBe(200);
    expect(first.body).toMatchObject({ state: "ran", finished: 1, stillWaiting: 0, refused: 0 });
    const versions = logRowsOfProposal(system, opened.proposal).map((row) => `${String(row.srih_aisuggestionid)}|${String(row.srih_action)}|${String(system.records.readVersion("srih_aisuggestions", String(row.srih_aisuggestionid)))}`).sort();
    const second = await runFollowUps(system, U1);
    expect(second.body).toMatchObject({ state: "ran", finished: 0, stillWaiting: 0, refused: 0 });

    expect(commitmentsOfInteraction(system, interactionId), "exactly one commitment").toHaveLength(1);
    expect(commitmentRows(system)).toHaveLength(before + 1);
    expect(proposalStateOf(system, opened.itemId)).toBeNull();
    const rows = logRowsOfProposal(system, opened.proposal);
    expect(rows.every((row) => ["accepted", "edited", "rejected"].includes(String(row.srih_action))), "every row has an outcome").toBe(true);
    expect(rows.map((row) => `${String(row.srih_aisuggestionid)}|${String(row.srih_action)}|${String(system.records.readVersion("srih_aisuggestions", String(row.srih_aisuggestionid)))}`).sort(), "the second run wrote nothing").toEqual(versions);
  });

  it("fr_021 a commitment made earlier under its fixed id (the rest of the second phase lost) is not made again", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const saved = await confirmWithSecondPhaseNotRun(opened, oneCommitment(opened));
    const interactionId = String(saved.body.interactionId);
    const [pending] = pendingCommitments(opened.itemId) as PendingCommitment[];
    await makeEarlier(pending, interactionId);
    expect(commitmentsOfInteraction(system, interactionId)).toHaveLength(1);

    const run = await runFollowUps(system, U1);
    expect(run.body, run.text).toMatchObject({ state: "ran", finished: 1, stillWaiting: 0, refused: 0 });
    expect(commitmentsOfInteraction(system, interactionId), "still one commitment").toHaveLength(1);
    expect(proposalStateOf(system, opened.itemId)).toBeNull();
    expect(logRowsOfProposal(system, opened.proposal).every((row) => row.srih_action !== undefined && row.srih_action !== null), "every row has an outcome").toBe(true);
  });
});

describe("T-DRF-05 a dismissed item and a failed first phase make no commitment", () => {
  it("fr_021 a dismissed item makes none, and a run touches nothing of it", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const before = commitmentRows(system).length;
    const user = await captureUserOn(system, U1);
    const dismissed = await user.dismiss(opened.itemId, String(opened.review.body.version));
    expect(dismissed.status, dismissed.text).toBe(200);
    const run = await runFollowUps(system, U1);
    expect(run.body).toMatchObject({ state: "ran", finished: 0 });
    expect(commitmentRows(system)).toHaveLength(before);
  });

  it("fr_021 a confirm refused in the first phase makes none, leaves the proposal stored, and a run finishes nothing", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const before = commitmentRows(system).length;
    const body = oneCommitment(opened);
    // The hard draft says `edited` but the request carries a commitment for a value that was never shown.
    body.ai.commitments = [{ ...body.ai.commitments[0], valueId: randomUUID() }];
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    const run = await runFollowUps(system, U1);
    expect(run.body).toMatchObject({ state: "ran", finished: 0, stillWaiting: 0 });
    expect(commitmentRows(system)).toHaveLength(before);
    expect(proposalStateOf(system, opened.itemId)?.state).toBe("stored");
    expect(storedItem(system, opened.itemId).srih_status).toBe("new");
    expect(itemRow(system, opened.itemId)).toBeDefined();
  });
});
