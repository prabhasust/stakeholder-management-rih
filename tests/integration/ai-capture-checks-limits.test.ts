// F-020 T030 (TS T-CHK-06 to T-CHK-08, T-MATCH-01; PC-06, PC-07, PC-08; FR-005, FR-006, FR-022, FR-025, NFR-PRV-04, DEC-F020-09,
// DEC-F020-14): the limits on what is shown, and the fields the administrator has switched off.
//   PC-06 a draft commitment with no title, a title of 201 characters, an impossible date or an owner who is not an internal
//         person among the source people is dropped; a well formed draft beside them is shown
//   PC-07 a summary of 4,001 characters is dropped with no row; one of 4,000 is shown whole
//   PC-08 a field switched Off after storing is not shown at the next view, and is recorded `rejected` at close
//   T-MATCH-01 a sender matched by work email is shown as matched, without the AI label, and writes no `people` row
// The assistant's reply is scripted with the assistant mock's test-only override. Written before the checks (T034): it fails
// until the door is built; the `rejected` at close is built with the writer's close (T047).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MOST_SUMMARY } from "../../services/bff/src/capture/ai/proposal-limits";
import {
  aiUsers, captureCalls, expectedFor, itemOwnedBy, keyCase, keyForms, logRowsOf, openAndRequest, openItem, prepareAiCapture, scriptReply,
  setFieldMode, shownForms, startAiCaptureSystem, START_LIMIT, valuesOf, valuesOfField,
} from "../helpers/ai-capture-door";
import type { StartedSystem } from "../helpers/started-system";
import { captureUserOn } from "../support/capture-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const SHOWCASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

const rowsOfField = (itemId: string, field: string) => logRowsOf(system, itemId).filter((row) => row.srih_field === field);
const GOOD_DRAFT = { title: "Send the signed receipt", madeBy: "client", dueDate: "2026-12-30", dateAsWritten: "30 December", ownerPersonId: null };

describe("T-CHK-06 PC-06 a draft commitment that is not well formed is dropped", () => {
  it("fr_005 no title, 201 characters, 30 February, an owner who is not an internal person: none is shown or stored; the good one is", async () => {
    const [official] = keyCase(SHOWCASE).groundTruth.people;
    // The official is an external person, so naming them as an owner breaks PC-06's "internal person among the source people".
    const dropped = [
      { ...GOOD_DRAFT, title: "   " },
      { ...GOOD_DRAFT, title: "t".repeat(201) },
      { ...GOOD_DRAFT, title: "Impossible date", dueDate: "2027-02-30" },
      { ...GOOD_DRAFT, title: "Owner outside the client", ownerPersonId: official },
    ];
    scriptReply(system, SHOWCASE, (reply) => ({ ...reply, deadlines: [...dropped, GOOD_DRAFT] }));

    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(valuesOfField(reply, "deadlines").map((shown) => shown.value.title)).toEqual([GOOD_DRAFT.title]);
    expect(rowsOfField(itemId, "deadlines")).toHaveLength(1);
    // The log holds only the good draft: none of the dropped titles is in it.
    for (const draft of dropped.filter((candidate) => candidate.title.trim() !== "")) expect(JSON.stringify(logRowsOf(system, itemId)), draft.title).not.toContain(draft.title);
  });

  it("fr_005 a title of exactly 200 characters is shown whole, never cut", async () => {
    const title = "t".repeat(200);
    scriptReply(system, SHOWCASE, (reply) => ({ ...reply, deadlines: [{ ...GOOD_DRAFT, title }] }));
    const reply = await openAndRequest(system, U1, itemOwnedBy(SHOWCASE, U1));
    expect(reply.status, reply.text).toBe(200);
    expect(valuesOfField(reply, "deadlines").map((shown) => shown.value.title)).toEqual([title]);
  });
});

describe("T-CHK-07 PC-07, DEC-F020-14 the summary must fit", () => {
  const withSummary = (length: number) => scriptReply(system, SHOWCASE, (reply) => ({ ...reply, summary: { text: "s".repeat(length), spans: [] } }));

  it("fr_005 a summary of 4,001 characters is dropped: no summary is shown and no row is stored", async () => {
    withSummary(MOST_SUMMARY + 1);
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(valuesOfField(reply, "summary")).toEqual([]);
    expect(rowsOfField(itemId, "summary")).toEqual([]);
    expect(valuesOf(reply).length, "the other values are shown").toBeGreaterThan(0);
  });

  it("fr_005 a summary of 4,000 characters is shown whole", async () => {
    withSummary(MOST_SUMMARY);
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(valuesOfField(reply, "summary").map((shown) => String(shown.value.text).length)).toEqual([MOST_SUMMARY]);
    expect(rowsOfField(itemId, "summary")).toHaveLength(1);
  });
});

describe("T-CHK-08 PC-08, FR-025 a field switched Off after storing", () => {
  it("fr_025 is not shown at the next view, the assistant is not asked again, and nothing else changes", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const first = await openAndRequest(system, U1, itemId);
    expect(first.status, first.text).toBe(200);
    expect(valuesOfField(first, "topics").length, "topics were proposed").toBeGreaterThan(0);

    expect((await setFieldMode(system, "topics", "off")).status).toBe(200);
    const next = await openAndRequest(system, U1, itemId);
    expect(next.status, next.text).toBe(200);
    expect(valuesOfField(next, "topics")).toEqual([]);
    const expected = keyForms(expectedFor(SHOWCASE, U1)).filter((form) => !form.startsWith("topics|"));
    expect(shownForms(next)).toEqual(expected);
    expect(captureCalls(system)).toHaveLength(1);
  });

  it("fr_025 and is recorded `rejected` when the item is closed (green with the writer's close, T047)", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const first = await openAndRequest(system, U1, itemId);
    expect(first.status, first.text).toBe(200);
    expect((await setFieldMode(system, "topics", "off")).status).toBe(200);
    const owner = await captureUserOn(system, U1);
    const review = await owner.open(itemId);
    const dismissed = await owner.dismiss(review.body.id, review.body.version);
    expect(dismissed.status, dismissed.text).toBe(200);
    const topics = rowsOfField(itemId, "topics");
    expect(topics.length, "the topic rows are still in the log").toBeGreaterThan(0);
    for (const row of topics) expect(row.srih_action).toBe("rejected");
  });
});

describe("T-MATCH-01 P-01, FR-006 a sender matched by work email", () => {
  it("fr_006 is shown as matched without the AI label; the AI's same person writes no `people` row; only the role carries the label", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const [official] = keyCase(SHOWCASE).groundTruth.people;
    const review = await openItem(system, await system.tokenFor(U1), itemId);
    const matched = (review.body.people as Array<Record<string, unknown>>).find((person) => person.personId === official);
    expect(matched, "F-018 matched the sender by work email").toMatchObject({ match: "known_stakeholder" });
    expect(Object.keys(matched!)).not.toContain("aiSuggested");

    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(valuesOfField(reply, "people")).toEqual([]);
    expect(rowsOfField(itemId, "people")).toEqual([]);
    const roles = valuesOfField(reply, "roles");
    expect(roles.length, "the roles of the matched person are proposed").toBeGreaterThan(0);
    for (const role of roles) expect([role.value.personId, role.aiSuggested]).toEqual([official, true]);
    expect(rowsOfField(itemId, "roles")).toHaveLength(roles.length);
  });
});
