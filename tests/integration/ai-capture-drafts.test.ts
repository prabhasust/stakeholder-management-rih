// F-020 T048 (TS T-DRF-01, T-DRF-02, T-CNF-05; FR-019, FR-020, FS-AIC-04, FS-COM-01, SYN-MSY-03, SYN-MSY-13; rule AC-03, AC-04, AC-07):
// the draft commitments of the showcase email CAP-C37 as U1.
//   - a deadline is shown as a draft with each part and the AI mark, and no commitment exists before confirm
//   - the soft draft (a vague date: no due date) can never be `accepted` as drafted: 400 `ai_outcome_mismatch`
//   - `edited` with the due date and an owner supplied -> 201 and one commitment; with a part still missing -> `commitment_incomplete`
//   - an owner who may not own a commitment -> `owner_cannot_own`
// Each refusal saves nothing. Written before the code (T052): it fails until confirm takes `ai.commitments`.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { aiUsers, itemOwnedBy, itemRow, keyCase, prepareAiCapture, startAiCaptureSystem, START_LIMIT, valuesOfField } from "../helpers/ai-capture-door";
import { acceptingEverything, confirmWith, expectNothingSaved, openWithProposal, type OpenedWithProposal } from "../helpers/ai-capture-confirm";
import { commitmentRows, commitmentsOfInteraction, decide, draftsOf, entryOf, withCommitments } from "../helpers/ai-capture-commitments";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U6 } = aiUsers();
const CASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

const MISMATCH = "An AI suggestion changed on this page. Open the item again.";
const INCOMPLETE = "A commitment needs a title, who made it, an owner, a due date and a status before you accept it.";
const CANNOT_OWN = "This person can't own this commitment.";

let opened: OpenedWithProposal;
let before: string;
async function open(): Promise<void> {
  opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
  before = JSON.stringify(itemRow(system, opened.itemId));
}

describe("T-DRF-01 FR-019 a deadline is shown as a draft, and it is no record before confirm", () => {
  it("fr_019 each draft has title, made by, due date where given, date as written, owner where proposed and status Open, all AI suggested", async () => {
    const commitmentsBefore = commitmentRows(system).length;
    await open();
    const truth = keyCase(CASE).groundTruth.commitments;
    const drafts = valuesOfField(opened.proposal, "deadlines");
    expect(drafts, "the key gives one hard and one soft commitment").toHaveLength(truth.length);
    for (const promise of truth) {
      const draft = drafts.find((shown) => shown.value.title === promise.title);
      expect(draft, promise.title).toBeDefined();
      expect(draft!.value).toMatchObject({ title: promise.title, madeBy: promise.madeBy, dueDate: promise.dueDate, status: "open" });
      expect(draft!.value, "the date as the source writes it is a part of the draft").toHaveProperty("dateAsWritten");
      if (promise.ownerPersonId !== null) expect((draft!.value.owner as { personId: string }).personId).toBe(promise.ownerPersonId);
      expect(draft!.aiSuggested, "every proposed part carries the AI mark").toBe(true);
    }
    expect(commitmentRows(system), "no commitment record before confirm").toHaveLength(commitmentsBefore);
  });
});

describe("T-DRF-02, T-CNF-05 FR-020 a vague-date draft can only be edited or rejected", () => {
  it("fr_020 the soft draft has no due date", async () => {
    await open();
    expect(draftsOf(opened).soft.value.dueDate).toBeNull();
  });

  it("fr_020 `accepted` for the soft draft with no commitment sent is a mismatch, and nothing is saved", async () => {
    await open();
    const { body } = acceptingEverything(opened);
    decide(body, draftsOf(opened).soft.valueId, "accepted");
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: MISMATCH });
    expectNothingSaved(system, opened, before);
  });

  it("fr_020 `accepted` for the soft draft with the due date and owner filled in is still a mismatch: accepted means as drafted", async () => {
    await open();
    const { soft } = draftsOf(opened);
    const { body } = acceptingEverything(opened);
    decide(body, soft.valueId, "accepted");
    withCommitments(body, [entryOf(system, soft, { dueDate: "2027-01-29", owner: U1 })]);
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: MISMATCH });
    expectNothingSaved(system, opened, before);
  });

  it("fr_020 `edited` with the due date and the owner supplied is saved: 201 and one commitment from the new interaction", async () => {
    await open();
    const { soft } = draftsOf(opened);
    const { body } = acceptingEverything(opened);
    decide(body, soft.valueId, "edited");
    withCommitments(body, [entryOf(system, soft, { dueDate: "2027-01-29", owner: U1 })]);
    const commitmentsBefore = commitmentRows(system).length;
    const saved = await confirmWith(opened, body);
    expect(saved.status, saved.text).toBe(201);
    expect(commitmentRows(system), "one commitment is made").toHaveLength(commitmentsBefore + 1);
    const [made] = commitmentsOfInteraction(system, String(saved.body.interactionId));
    expect(made).toMatchObject({ srih_title: soft.value.title, srih_duedate: "2027-01-29", srih_status: "open", _srih_responsibleperson_value: U1 });
  });

  it("fr_020 `edited` with the due date still missing is `commitment_incomplete`, and nothing is saved", async () => {
    await open();
    const { soft } = draftsOf(opened);
    const { body } = acceptingEverything(opened);
    decide(body, soft.valueId, "edited");
    withCommitments(body, [entryOf(system, soft, { title: `${String(soft.value.title)} (edited)`, owner: U1, dueDate: null })]);
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: INCOMPLETE });
    expectNothingSaved(system, opened, before);
  });

  it("fr_020 `edited` with the owner still missing is `commitment_incomplete`, and nothing is saved", async () => {
    await open();
    const { soft } = draftsOf(opened);
    const { body } = acceptingEverything(opened);
    decide(body, soft.valueId, "edited");
    withCommitments(body, [entryOf(system, soft, { title: `${String(soft.value.title)} (edited)`, owner: null, dueDate: "2027-01-29" })]);
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: INCOMPLETE });
    expectNothingSaved(system, opened, before);
  });

  it("fr_020 an owner who may not own a commitment is `owner_cannot_own`, and nothing is saved", async () => {
    await open();
    const { soft } = draftsOf(opened);
    const { body } = acceptingEverything(opened);
    decide(body, soft.valueId, "edited");
    // The hub administrator cannot open or change a commitment, so cannot own one (F-021 FR-005).
    withCommitments(body, [entryOf(system, soft, { dueDate: "2027-01-29", owner: U6 })]);
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai" });
    expect(refused.body.detail).toContain(CANNOT_OWN);
    expectNothingSaved(system, opened, before);
  });
});

describe("T-CNF-05 the hard draft has a date but no owner in the pack, so it too can only be edited", () => {
  it("fr_020 `accepted` for the hard draft is a mismatch while no owner is proposed, and nothing is saved", async () => {
    await open();
    const { hard } = draftsOf(opened);
    expect(hard.value.owner, "the key proposes no owner (ownerPersonId null)").toBeNull();
    const { body } = acceptingEverything(opened);
    decide(body, hard.valueId, "accepted");
    withCommitments(body, [entryOf(system, hard, { owner: U1 })]);
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: MISMATCH });
    expectNothingSaved(system, opened, before);
  });
});
