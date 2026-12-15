// F-020 T042 (TS T-LEAK-01; FR-012, BRU-02, FS-CAP-04, FS-AIG-02, BI-16, BI-19; Story 2 sc. 5): until U1 confirms, the AI values
// proposed for U1's item are seen in U1's review and nowhere else. U2 (the lead who sees most) and U3 (another engager) read
// every surface of the probe and the `srih_aisuggestion` rows of U1's item: 0 rows and 0 values.
// The surfaces are the ones F-018's `capture-unconfirmed-invisible` walks, plus the log itself. The hub has no report door yet.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { askHub } from "../helpers/assistant-ask";
import {
  aiUsers, itemOwnedBy, logRowsOf, openAndRequest, prepareAiCapture, startAiCaptureSystem, START_LIMIT, storeAs, valuesOf, valuesOfField,
  type ShownValue,
} from "../helpers/ai-capture-door";
import { callBackend, searchDoor } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { interactionDoors } from "../support/interaction-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U2, U3 } = aiUsers();
const CASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

/** The texts that would give an AI value away: the summary and the draft commitment titles. */
function valueTexts(shown: ShownValue[]): string[] {
  const summary = shown.filter((value) => value.field === "summary").map((value) => String(value.value.text));
  const titles = shown.filter((value) => value.field === "deadlines").map((value) => String(value.value.title));
  return [...summary, ...titles];
}

/** Everything outside U1's review that could show a value, as one user. */
async function otherSurfaces(token: string, summary: string, peopleIds: string[]): Promise<Record<string, string>> {
  const get = async (path: string) => (await callBackend(system, token, "GET", path)).text;
  const surfaces: Record<string, string> = {
    "interaction list": await get("/api/v1/records/interaction?fields=subject,notes,summary&pageSize=100&sort=occurredAt&order=desc"),
    "capture item record door": await get("/api/v1/records/capture-item?fields=proposedSummaryAndFields,aiProposal"),
    "AI suggestion record door": await get("/api/v1/records/ai-suggestion?fields=field,suggestedValue,targetRecord,sources&pageSize=100"),
    "interaction search by summary": (await searchDoor(system, token, "interaction", { keyword: summary.slice(0, 40), fields: ["subject", "summary"] })).text,
    "stakeholder search": (await callBackend(system, token, "POST", "/api/v1/register/stakeholders/search", { body: { keyword: summary.slice(0, 40) } })).text,
    "assistant answer": (await askHub(system, { token, body: { question: "What do we know about the latest email from the planning office?" } })).text,
  };
  for (const personId of peopleIds) {
    surfaces[`timeline of ${personId}`] = (await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: personId })).text;
    surfaces[`page of ${personId}`] = await get(`/api/v1/register/people/${personId}`);
  }
  return surfaces;
}

describe("T-LEAK-01 FS-CAP-04 before confirm, U1's AI values are U1's alone", () => {
  it("fr_012 U1's item has a proposal with values to look for, held as log rows", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const proposal = await openAndRequest(system, U1, itemId);
    expect(proposal.status, proposal.text).toBe(200);
    expect(valueTexts(valuesOf(proposal)).length).toBeGreaterThan(0);
    expect(logRowsOf(system, itemId)).toHaveLength(valuesOf(proposal).length);
  });

  it.each([
    ["U2, the lead", U2],
    ["U3, another engager", U3],
  ])("bru_02 %s reads 0 log rows of U1's item through the store", async (_who, userId) => {
    const itemId = itemOwnedBy(CASE, U1);
    const proposal = await openAndRequest(system, U1, itemId);
    expect(valuesOf(proposal).length).toBeGreaterThan(0);
    const { connector, context } = storeAs(system, userId);
    const listed = await connector.listRecords(context, "ai-suggestion", { fields: ["field", "suggestedValue", "targetRecord", "sources"], pageSize: 100 });
    expect(listed.status).toBe("success");
    if (listed.status !== "success") return;
    expect(listed.value.records.filter((row) => String(row.targetRecord) === `capture-item:${itemId}`), "no row of U1's item").toHaveLength(0);
    const text = JSON.stringify(listed.value.records);
    for (const value of valueTexts(valuesOf(proposal))) expect(text, "no value").not.toContain(value);
  });

  it("bru_02 U1 reads the same rows: the control that the rows exist and the probe can see them", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const proposal = await openAndRequest(system, U1, itemId);
    const { connector, context } = storeAs(system, U1);
    const listed = await connector.listRecords(context, "ai-suggestion", { fields: ["field", "targetRecord"], pageSize: 100 });
    expect(listed.status).toBe("success");
    if (listed.status !== "success") return;
    expect(listed.value.records.filter((row) => String(row.targetRecord) === `capture-item:${itemId}`)).toHaveLength(valuesOf(proposal).length);
  });

  it.each([
    ["U2, the lead", U2],
    ["U3, another engager", U3],
  ])("fs_aig_02 %s finds no AI value on any other surface", async (_who, userId) => {
    const itemId = itemOwnedBy(CASE, U1);
    const proposal = await openAndRequest(system, U1, itemId);
    const [summary] = valuesOfField(proposal, "summary");
    const people = [...new Set(valuesOfField(proposal, "roles").map((value) => String(value.value.personId)))];
    const surfaces = await otherSurfaces(await system.tokenFor(userId), String(summary.value.text), people);
    const texts = valueTexts(valuesOf(proposal));
    const showing = Object.entries(surfaces)
      // The assistant may repeat the question it was asked; its question holds none of the values.
      .filter(([, text]) => texts.some((value) => text.includes(value)))
      .map(([surface]) => surface);
    expect(showing, `surfaces that show a value to ${userId}`).toEqual([]);
  });
});
