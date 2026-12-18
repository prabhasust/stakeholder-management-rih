// F-016 T042 (FR-011, FR-012, FR-016, SC-006): notes and stakeholder views are opinion, so nothing reads them that does
// not show them. The timeline's keyword box matches the subject and the summary only, and "View source" and the source
// chooser read no opinion field, so neither writes an opinion read in the access log.
// The author holds the column profile: for anyone else the fields are masked and the question would not arise.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { timelinePages } from "../support/interaction-doors";
import { creators, externalPersonOf, interactionWrites, newInteractionBody } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const OPINION_FIELD = /notes|stakeholderviews/i;
const author = (): string => creators().find((user) => seededUsers().find((seeded) => seeded.hubUserId === user)!.holdsColumnProfile)!;
/** The access-log rows one request wrote, as text. */
const logOf = (requestId: string): string[] =>
  system.records.accessLogRows().map((row) => JSON.stringify(row)).filter((row) => row.includes(requestId));

/** A new interaction by the author with a word in the summary and another in the notes only. */
async function interactionWithOpinion(extra: Record<string, unknown> = {}): Promise<string> {
  const token = await system.tokenFor(author());
  const created = await interactionWrites.create(system, token, newInteractionBody(author(), {
    fields: { summary: "Quokkamarker summary.", notes: "Zebrafishmarker notes.", stakeholderViews: "Private view." }, ...extra,
  }));
  expect(created.status, created.text).toBe(201);
  return String(created.body.id);
}

describe("fr_012 the keyword box does not search the notes", () => {
  it("fr_012 a word only in the notes finds no entry; a word in the summary finds it", async () => {
    const id = await interactionWithOpinion();
    const token = await system.tokenFor(author());
    const timeline = { recordType: "person" as const, recordId: externalPersonOf(author()).id };

    const byNotes = (await timelinePages(system, token, timeline, 100, { q: "Zebrafishmarker" })).flat();
    const bySummary = (await timelinePages(system, token, timeline, 100, { q: "Quokkamarker" })).flat();

    expect(byNotes.map((entry) => entry.id)).not.toContain(id);
    expect(bySummary.map((entry) => entry.id)).toContain(id);
  }, 120_000);
});

describe("fr_016 the source doors open no opinion field", () => {
  it("fr_011 View source and the source chooser write no opinion read, where the interaction page does", async () => {
    const token = await system.tokenFor(author());
    const documents = await callBackend(system, token, "GET", "/api/v1/interactions/source-documents");
    const [document] = documents.body.documents as Array<{ sourceLink: string }>;
    const id = await interactionWithOpinion({ source: { sourceType: "document", reference: document.sourceLink } });

    const page = await interactionWrites.get(system, token, id);
    const source = await callBackend(system, token, "GET", `/api/v1/interactions/${id}/source`);
    const chooser = await callBackend(system, token, "GET", "/api/v1/interactions/source-documents");

    expect(source.status, source.text).toBe(200);
    expect(logOf(page.requestId).filter((row) => OPINION_FIELD.test(row)).length, "the page opens the notes, so it logs them").toBeGreaterThan(0);
    expect(logOf(source.requestId).filter((row) => OPINION_FIELD.test(row))).toEqual([]);
    expect(logOf(chooser.requestId).filter((row) => OPINION_FIELD.test(row))).toEqual([]);
  }, 120_000);
});
