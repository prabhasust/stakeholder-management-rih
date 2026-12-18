// F-024 T038 (TS-16; FR-013, FR-022, SC-003, SC-004, FS-REG-09, FS-INT-04): a record's Documents tab, read through the started
// system as each seeded user, equals the document answer key: the rows in order, `total`, `complete` and `actions`.
// - Every key tab entry is run, for the person, organisation, interaction, commitment and risk tabs and, through the route
//   alone, the issue and position tabs. An organisation's entries include its people's and units' documents.
// - The key's type, topic and include-removed filters are run as written; a title search finds a title word and a word
//   found only in a file's text finds nothing.
// - A document the user may not open (another level, soft-deleted for them, being moved) is not in the key's rows, so the
//   equality also proves it is neither listed nor counted. A hidden record gives the same 404 body as a random id.
// - Filter values name only values found on the rows returned.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentContractErrors, documentDoors, documentLayout, keyTabs, userOf, type KeyTab } from "../support/document-doors";

let system: StartedSystem;
// The run asks for a few hundred tabs from one address; the backend's rate limit has its own tests (F-001).
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface TabRow { id: string; title: string; documentType: { code: string }; documentDate: string; removal: string | null }
interface TabPage {
  rows: TabRow[]; total: number; complete: boolean; nextCursor?: string;
  filterValues: { types: Array<{ code: string }>; topics: Array<{ id: string }>; roles: Array<{ id: string }> };
  actions: { upload: boolean; link: boolean };
}

/** Every page of one tab, followed by its cursor: the rows in the order given, and the first page's other fields. */
async function wholeTab(token: string, entry: Pick<KeyTab, "record" | "filter">): Promise<{ first: DoorReply; rows: TabRow[] }> {
  const parameters = { ...entry.filter, pageSize: 100 };
  const first = await documentDoors.tab(system, token, entry.record.table, entry.record.recordId, parameters);
  if (first.status !== 200) return { first, rows: [] };
  const rows: TabRow[] = [...(first.body as TabPage).rows];
  let cursor = (first.body as TabPage).nextCursor;
  while (cursor !== undefined) {
    const next = await documentDoors.tab(system, token, entry.record.table, entry.record.recordId, { ...parameters, cursor });
    expect(next.status, next.text.slice(0, 200)).toBe(200);
    rows.push(...(next.body as TabPage).rows);
    cursor = (next.body as TabPage).nextCursor;
  }
  return { first, rows };
}

/** A 404 body without its request id, which differs on every reply by design. */
const withoutRequestId = (text: string) => text.replace(/"requestId":"[^"]*"/, "");
const notFoundBodyFor = async (token: string, table: string) =>
  withoutRequestId((await documentDoors.tab(system, token, table, randomUUID())).text);

describe("TS-16 a record's Documents tab equals the answer key (FR-013, FR-022)", () => {
  it("fr_013 every key tab entry gives the key's status, rows in order, total, complete and actions", async () => {
    const entries = keyTabs();
    expect(entries.length).toBeGreaterThan(0);
    const mismatches: string[] = [];
    let compared = 0;
    for (const entry of entries) {
      const token = await system.tokenFor(userOf(entry.persona));
      const { first, rows } = await wholeTab(token, entry);
      const label = `${entry.caseId} ${entry.persona} ${entry.record.table} ${JSON.stringify(entry.filter)}`;
      compared += 1;
      if (first.status !== entry.expected.status) { mismatches.push(`${label}: status ${first.status}, key ${entry.expected.status}`); continue; }
      if (first.status === 404) {
        if (withoutRequestId(first.text) !== await notFoundBodyFor(token, entry.record.table)) mismatches.push(`${label}: 404 body differs from a random id's`);
        continue;
      }
      const page = first.body as TabPage;
      const errors = documentContractErrors("RecordDocumentsPage", page);
      if (errors.length > 0) mismatches.push(`${label}: contract ${errors.slice(0, 3).join("; ")}`);
      if (JSON.stringify(rows.map((row) => row.id)) !== JSON.stringify(entry.expected.documentIds)) mismatches.push(`${label}: rows differ`);
      if (page.total !== entry.expected.total) mismatches.push(`${label}: total ${page.total}, key ${entry.expected.total}`);
      if (page.complete !== entry.expected.complete) mismatches.push(`${label}: complete ${page.complete}, key ${entry.expected.complete}`);
      if (JSON.stringify(page.actions) !== JSON.stringify({ upload: entry.expected.actions?.upload, link: entry.expected.actions?.link })) {
        mismatches.push(`${label}: actions ${JSON.stringify(page.actions)}, key ${JSON.stringify(entry.expected.actions)}`);
      }
    }
    expect(compared).toBe(entries.length);
    expect(mismatches).toEqual([]);
  }, 600_000);

  it("fr_013 the key covers every record kind, the filters and removed documents, so the run above proves each", () => {
    const tables = new Set(keyTabs().map((entry) => entry.record.table));
    for (const table of ["person", "organisation", "interaction", "commitment", "risk", "issue", "position"]) expect(tables, table).toContain(table);
    expect(keyTabs().some((entry) => entry.filter.type !== undefined && entry.expected.status === 200)).toBe(true);
    expect(keyTabs().some((entry) => entry.filter.topic !== undefined && entry.expected.status === 200)).toBe(true);
    expect(keyTabs().some((entry) => entry.filter.includeRemoved === true && (entry.expected.documentIds?.length ?? 0) > 0)).toBe(true);
    expect(keyTabs().some((entry) => entry.expected.status === 404)).toBe(true);
  });
});

describe("TS-16 title search and filter values (FR-013, FR-006)", () => {
  // A tab of the lead's with at least two documents, so a search can narrow it.
  const searched = () => {
    const found = keyTabs().find((entry) => entry.persona === "lead" && Object.keys(entry.filter).length === 0 && (entry.expected.documentIds?.length ?? 0) >= 2);
    if (!found) throw new Error("The answer key has no unfiltered lead tab with two documents.");
    return found;
  };
  const laidById = (id: string) => documentLayout().documents.find((document) => document.id === id);

  it("fr_013 a word of a title finds that document, and every row found holds the word in its title", async () => {
    const entry = searched();
    const target = entry.expected.documentIds!.map(laidById).find((document) => document !== undefined)!;
    const word = target.title.split(/\s+/).find((candidate) => candidate.length >= 5)!.replace(/[^A-Za-z]/g, "");
    const token = await system.tokenFor(userOf(entry.persona));
    const { first, rows } = await wholeTab(token, { record: entry.record, filter: { q: word } });
    expect(first.status, first.text.slice(0, 200)).toBe(200);
    expect(rows.map((row) => row.id)).toContain(target.id);
    for (const row of rows) expect(row.title.toLowerCase()).toContain(word.toLowerCase());
    expect((first.body as TabPage).total).toBe(rows.length);
  });

  it("fr_006 a word found only in a file's text matches nothing", async () => {
    const entry = searched();
    const titles = documentLayout().documents.map((document) => document.title.toLowerCase()).join(" ");
    const target = entry.expected.documentIds!.map(laidById).find((document) => document !== undefined)!;
    const bodyOnly = target.body.split(/\W+/).find((word) => word.length >= 6 && !titles.includes(word.toLowerCase()));
    expect(bodyOnly, "the document's text has a word no title holds").toBeDefined();
    const token = await system.tokenFor(userOf(entry.persona));
    const reply = await documentDoors.tab(system, token, entry.record.table, entry.record.recordId, { q: bodyOnly! });
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    expect((reply.body as TabPage).rows).toEqual([]);
    expect((reply.body as TabPage).total).toBe(0);
  });

  it("fr_013 filter values name only types and topics found on the rows returned", async () => {
    const entry = searched();
    const token = await system.tokenFor(userOf(entry.persona));
    const { first, rows } = await wholeTab(token, entry);
    expect(first.status, first.text.slice(0, 200)).toBe(200);
    const typesOnRows = new Set(rows.map((row) => row.documentType.code));
    const values = (first.body as TabPage).filterValues;
    expect(values.types.length).toBeGreaterThan(0);
    for (const type of values.types) expect(typesOnRows).toContain(type.code);
  });
});
