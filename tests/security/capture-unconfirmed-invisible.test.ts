// Until it is confirmed, what an item holds is seen in its owner's inbox and nowhere else (TS-23; FR-018, BRU-02).
// An email is saved under a subject nothing else has, and a seeded note item holds its own text. Then every other way
// of reading the hub is walked, as the owner and as the lead who sees most. The hub has no report door yet.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { askHub } from "../helpers/assistant-ask";
import { callBackend, searchDoor } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf } from "../support/capture-calls";
import { itemsNamed, notes } from "../support/capture-pack-seeds";
import { interactionDoors } from "../support/interaction-doors";

const SUBJECT = `Unconfirmed ${randomUUID().slice(0, 8)} depot letter`;
const NOTE_TEXT = notes().find((entry) => entry.noteId === "CAP-NOTE-FAIR")!.text.slice(0, 40);

let system: StartedSystem;
let people: string[];
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  const { userId, reference } = firstOf("CAP-C01");
  system.changeMailMessage(userId, reference, (message) => { message.subject = SUBJECT; });
  const review = await (await captureUserOn(system, userId)).saveAndOpen(reference);
  expect(review.body.title).toBe(SUBJECT);
  people = review.body.people.flatMap((person: { personId?: string }) => person.personId ?? []);
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Everything outside the capture inbox that could show a subject or a note, as one user. */
async function otherSurfaces(token: string): Promise<Record<string, string>> {
  const get = async (path: string) => (await callBackend(system, token, "GET", path)).text;
  const surfaces: Record<string, string> = {
    "interaction list": await get("/api/v1/records/interaction?fields=subject,notes,summary&pageSize=100&sort=occurredAt&order=desc"),
    "capture item record door": await get("/api/v1/records/capture-item?fields=proposedSummaryAndFields,noteText"),
    "interaction search by subject": (await searchDoor(system, token, "interaction", { keyword: SUBJECT, fields: ["subject"] })).text,
    "interaction search by note": (await searchDoor(system, token, "interaction", { keyword: NOTE_TEXT, fields: ["subject"] })).text,
    "stakeholder search": (await callBackend(system, token, "POST", "/api/v1/register/stakeholders/search", { body: { keyword: SUBJECT } })).text,
    "assistant answer": (await askHub(system, { token, body: { question: `What do we know about ${SUBJECT}?` } })).text,
  };
  for (const personId of people) {
    surfaces[`timeline of ${personId}`] = (await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: personId })).text;
    surfaces[`page of ${personId}`] = await get(`/api/v1/register/people/${personId}`);
  }
  return surfaces;
}

describe("TS-23 an unconfirmed item is seen nowhere else", () => {
  it("fr_018 holds people and a note to look for", () => {
    expect(people.length).toBeGreaterThan(0);
    expect(itemsNamed("CAP-C29")[0].srih_notetext).toContain(NOTE_TEXT);
  });

  it.each([
    ["its owner", firstOf("CAP-C01").userId],
    ["the lead", firstOf("CAP-C35").userId],
    ["the note's owner", String(itemsNamed("CAP-C29")[0]._srih_user_value)],
  ])("bru_02 for %s", async (_who, userId) => {
    const surfaces = await otherSurfaces(await system.tokenFor(userId));
    // The assistant may repeat the question it was asked, so only what it was not told counts there.
    const showing = Object.entries(surfaces)
      .filter(([surface, text]) => (surface !== "assistant answer" && text.includes(SUBJECT)) || text.includes(NOTE_TEXT))
      .map(([surface]) => surface);
    expect(showing).toEqual([]);
  });
});
