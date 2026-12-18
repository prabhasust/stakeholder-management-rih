// F-020 T040 (TS T-CNF-01, T-CNF-03, T-CNF-04; FR-011, FR-013, FS-AIC-02, FS-ROL-02, BI-18, BRU-02, DC-12; rules AC-01 to AC-05):
// every refusal of a confirm that carries an `ai` part, as U1 on the showcase email CAP-C37. Each refusal saves nothing: the
// item, the records mock and the log rows are as they were.
//   T-CNF-01 a value left without an outcome -> 400 `ai_values_unresolved`, naming each (a role is named as a missing role)
//   T-CNF-03 `accepted` with a changed value, `edited` with an unchanged one -> `ai_outcome_mismatch`; a `valueId` that is not
//            shown, or a request id that is not the stored one -> `ai_value_unknown`; a role source from the browser -> 400
//   T-CNF-04 two entries for one `valueId`, identical or not -> `ai_outcome_mismatch`, no outcome recorded
// Written before the code (T044): it fails until `confirm-ai-part.ts` is called by the confirm door.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { aiUsers, itemOwnedBy, itemRow, prepareAiCapture, startAiCaptureSystem, START_LIMIT, valuesOfField, valuesOf } from "../helpers/ai-capture-door";
import { acceptingEverything, confirmWith, expectNothingSaved, openWithProposal, type OpenedWithProposal } from "../helpers/ai-capture-confirm";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const CASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

const UNRESOLVED = "Decide on each AI suggestion before saving";
const MISMATCH = "An AI suggestion changed on this page. Open the item again.";
const UNKNOWN = "An AI suggestion on this page is no longer available. Open the item again.";

let opened: OpenedWithProposal;
let before: string;
async function open(): Promise<void> {
  opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
  before = JSON.stringify(itemRow(system, opened.itemId));
}

describe("T-CNF-01 FR-011, BI-18 a value without an outcome stops the confirm", () => {
  it("fr_011 a summary left without an outcome is named, and nothing is saved", async () => {
    await open();
    const { body, outcomes } = acceptingEverything(opened);
    const summaryId = valuesOfField(opened.proposal, "summary")[0].valueId;
    body.ai.outcomes = outcomes.filter((outcome) => outcome.valueId !== summaryId);
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai" });
    expect(refused.body.detail).toContain(UNRESOLVED);
    expect(refused.body.detail).toContain("summary");
    expectNothingSaved(system, opened, before);
  });

  it("bi_18 a role left without an outcome is named as a missing role, with every other value left out named too", async () => {
    await open();
    const { body, outcomes } = acceptingEverything(opened);
    const [role] = valuesOfField(opened.proposal, "roles");
    const topic = valuesOfField(opened.proposal, "topics")[0];
    body.ai.outcomes = outcomes.filter((outcome) => outcome.valueId !== role.valueId && outcome.valueId !== topic.valueId);
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body.field).toBe("ai");
    expect(refused.body.detail).toContain(`${String(role.value.roleName)} (missing role)`);
    expect(refused.body.detail).toContain(String(topic.value.name));
    expectNothingSaved(system, opened, before);
  });

  it("fs_aic_02 no `ai` part at all, with values shown, is the same refusal", async () => {
    await open();
    const { body } = acceptingEverything(opened);
    delete body.ai;
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai" });
    expect(refused.body.detail).toContain(UNRESOLVED);
    expectNothingSaved(system, opened, before);
  });
});

describe("T-CNF-03 FR-013 what `accepted` and `edited` mean (AC-03, AC-04)", () => {
  it("fr_013 `accepted` for a summary the request changed is a mismatch", async () => {
    await open();
    const { body } = acceptingEverything(opened);
    body.fields = { summary: `${String(body.fields.summary)} (changed)` };
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: MISMATCH });
    expectNothingSaved(system, opened, before);
  });

  it("fr_013 `accepted` for a topic the request leaves out is a mismatch", async () => {
    await open();
    const { body } = acceptingEverything(opened);
    body.topics = [];
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: MISMATCH });
    expectNothingSaved(system, opened, before);
  });

  it("fr_013 `edited` for a summary the request did not change is a mismatch", async () => {
    await open();
    const { body } = acceptingEverything(opened);
    const [summary] = valuesOfField(opened.proposal, "summary");
    body.ai.outcomes = body.ai.outcomes.map((outcome: { valueId: string }) => (outcome.valueId === summary.valueId ? { ...outcome, valueState: "edited" } : outcome));
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: MISMATCH });
    expectNothingSaved(system, opened, before);
  });

  it("fr_013 `accepted` for a role the request gives another role is a mismatch", async () => {
    await open();
    const { body } = acceptingEverything(opened);
    const [role] = valuesOfField(opened.proposal, "roles");
    body.people = body.people.map((entry: { person: string; role: string }) => (entry.person === role.value.personId ? { ...entry, role: randomUUID() } : entry));
    const refused = await confirmWith(opened, body);
    // The outcomes are checked before F-016's check of the roles, so the refusal is the AI part's.
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: MISMATCH });
    expectNothingSaved(system, opened, before);
  });

  it("fs_rol_03 a role source sent by the browser is not a field of the request: 400, nothing saved", async () => {
    await open();
    const { body } = acceptingEverything(opened);
    body.people = body.people.map((entry: object, position: number) => (position === 0 ? { ...entry, roleSource: "ai-confirmed" } : entry));
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body.field).toBe("people");
    expectNothingSaved(system, opened, before);
  });
});

describe("T-CNF-03 AC-01, AC-02 a value that is not shown", () => {
  it("fs_acc_09 an outcome for a `valueId` that is not a shown value is `ai_value_unknown`", async () => {
    await open();
    const { body } = acceptingEverything(opened);
    body.ai.outcomes = [...body.ai.outcomes, { valueId: randomUUID(), valueState: "rejected" }];
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: UNKNOWN });
    expectNothingSaved(system, opened, before);
  });

  it("fs_acc_09 a request id that is not the stored proposal's is `ai_value_unknown`", async () => {
    await open();
    const { body } = acceptingEverything(opened);
    body.ai.requestId = randomUUID();
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: UNKNOWN });
    expectNothingSaved(system, opened, before);
  });
});

describe("T-CNF-04 FR-011 two outcomes for one value", () => {
  it.each([
    ["identical", "accepted"],
    ["different", "rejected"],
  ])("fr_011 two %s entries for one `valueId` are a mismatch, and no outcome is recorded", async (_kind, second) => {
    await open();
    const { body } = acceptingEverything(opened);
    const [first] = body.ai.outcomes as Array<{ valueId: string; valueState: string }>;
    body.ai.outcomes = [...body.ai.outcomes, { valueId: first.valueId, valueState: second === "accepted" ? first.valueState : second }];
    expect(valuesOf(opened.proposal).length).toBeGreaterThan(0);
    const refused = await confirmWith(opened, body);
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: MISMATCH });
    expectNothingSaved(system, opened, before);
  });
});
