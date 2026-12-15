// F-024 T033 (TS-32; FR-001, FR-009, FR-018, FR-019, FR-028, SC-010, FS-DOC-02): the answer key is replayed through the doors.
// Every `uploads`, `tabs`, `pages`, `incomingLinks` and `attempts` entry is run as its persona and compared with what the
// key says: allowed or refused, the refusal's status and field, and that a refusal writes nothing. What ran is counted
// for each part and each attempt kind, and a count of 0 fails. A mismatch is a finding to fix in the hub or the key
// builder, never by dropping the case. Fully green at T091.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hubRowId } from "../../data/synthetic/hub-records";
import { problemOfDocumentRefusal, type DocumentRefusal } from "../../services/bff/src/api/document-problems";
import { kindWordOfTable } from "../../services/bff/src/documents/document-kinds";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  addressOfDocument, documentDoors, documentLayout, keyAttempts, keyIncomingLinks, keyPages, keyTabs, keyUploads, requireAddress, storedState,
  uploadBodyOf, userOf, type DocumentAddress, type KeyAttempt, type KeyPage, type KeyTab, type KeyUpload,
} from "../support/document-doors";
import { sweepProfilePath } from "../support/register-doors";

vi.setConfig({ testTimeout: 600_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** What ran, by part and by attempt kind; the last test fails on any 0. */
const ran = { uploads: 0, tabs: 0, pages: 0, incomingLinks: 0, attempts: new Map<string, number>() };

const tokens = new Map<string, string>();
async function tokenOf(persona: string): Promise<string> {
  if (!tokens.has(persona)) tokens.set(persona, await system.tokenFor(userOf(persona)));
  return tokens.get(persona) as string;
}

/** The HTTP status the key's refusal reason is answered with: F-006's own two, and the problem kind of each document reason. */
function statusOfRefusal(refusal: string): number {
  if (refusal === "not_allowed") return 403;
  if (refusal === "not_found") return 404;
  const kind = problemOfDocumentRefusal(refusal as DocumentRefusal).kind;
  return ({ bad_request: 400, not_found: 404, unavailable: 503 } as Record<string, number>)[kind] ?? 0;
}

/** A refusal's status and, when the key names one, its field. */
function expectRefusal(reply: DoorReply, expected: { refusal?: string; field?: string }, label: string): void {
  expect(reply.status, `${label}: ${reply.text.slice(0, 200)}`).toBe(statusOfRefusal(expected.refusal as string));
  if (expected.field !== undefined) expect(reply.body?.field, label).toBe(expected.field);
}

// ---- tabs -----------------------------------------------------------------------------------------------------------

function tabParameters(filter: KeyTab["filter"]): Record<string, string | boolean | number> {
  return { ...filter, pageSize: 100 } as Record<string, string | boolean | number>;
}

async function allTabRows(token: string, entry: KeyTab): Promise<{ first: DoorReply; ids: string[] }> {
  const ids: string[] = [];
  let cursor: string | undefined;
  let first: DoorReply | undefined;
  do {
    const reply = await documentDoors.tab(system, token, entry.record.table, entry.record.recordId, { ...tabParameters(entry.filter), ...(cursor ? { cursor } : {}) });
    first ??= reply;
    if (reply.status !== 200) return { first: reply, ids };
    ids.push(...(reply.body.rows as Array<{ id: string }>).map((row) => row.id));
    cursor = reply.body.nextCursor as string | undefined;
  } while (cursor !== undefined && ids.length < 600);
  return { first: first as DoorReply, ids };
}

describe("TS-32 the key's tabs (FR-013, SC-010)", () => {
  it("sc_010 each tab entry's rows, total, complete and actions equal the key", async () => {
    for (const entry of keyTabs() as KeyTab[]) {
      const label = `${entry.caseId} ${entry.persona}`;
      const { first, ids } = await allTabRows(await tokenOf(entry.persona), entry);
      expect(first.status, `${label}: ${first.text.slice(0, 200)}`).toBe(entry.expected.status);
      if (entry.expected.status === 200) {
        expect(ids, label).toEqual(entry.expected.documentIds);
        expect(first.body.total, label).toBe(entry.expected.total);
        expect(first.body.complete, label).toBe(entry.expected.complete);
        expect(first.body.actions, label).toEqual({ upload: entry.expected.actions?.upload, link: entry.expected.actions?.link });
      }
      ran.tabs += 1;
    }
  });
});

// ---- pages ----------------------------------------------------------------------------------------------------------

const actionsOf = (view: Record<string, boolean>) => Object.keys(view).filter((name) => view[name]).sort();

async function checkPage(entry: KeyPage): Promise<void> {
  const label = `${entry.caseId} ${entry.persona}`;
  const address = requireAddress(system, entry.documentId);
  const token = await tokenOf(entry.persona);
  const page = await documentDoors.get(system, token, address);
  expect(page.status, `${label}: ${page.text.slice(0, 200)}`).toBe(entry.expected.status);
  if (entry.expected.status !== 200) return;
  const view = page.body;
  const expected = entry.expected;
  expect(view.state, label).toBe(expected.state);
  expect(Object.keys(view.highlights), label).toEqual(expected.highlights);
  expect(view.highlights.storedWith !== null, label).toBe(expected.storedWithShown);
  expect(view.labels.labelState, label).toBe(expected.labelState);
  expect(view.labels.sensitivityLabel, label).toBe(expected.sensitivityLabel);
  expect(view.labels.retentionLabel, label).toBe(expected.retentionLabel);
  const linked = (view.linkedRecords as Array<{ isParent: boolean; record: { recordId: string } }>).filter((link) => !link.isParent).map((link) => link.record.recordId);
  expect(new Set(linked), label).toEqual(new Set(expected.linkedRecordIds));
  const people = (view.linkedPeople as Array<{ person: { recordId: string }; role: { id: string; retired: boolean } }>)
    .map((link) => ({ personId: link.person.recordId, roleId: link.role.id, retired: link.role.retired }));
  expect(people.sort((first, second) => first.roleId.localeCompare(second.roleId)), label)
    .toEqual([...(expected.linkedPeople ?? [])].sort((first, second) => first.roleId.localeCompare(second.roleId)));
  expect(actionsOf(view.actions), label).toEqual([...(expected.actions ?? [])].sort());
  expect(view.editAddress !== null, label).toBe(expected.editAddressShown);
  const history = await documentDoors.history(system, token, address, { pageSize: 100 });
  expect(history.status, label).toBe(200);
  expect((history.body.entries as Array<{ action: string }>).map((row) => row.action), label).toEqual(expected.historyActions);
}

describe("TS-32 the key's pages (FR-014, SC-010)", () => {
  it("sc_010 each page entry's state, highlights, labels, links, history, actions and edit address equal the key", async () => {
    for (const entry of keyPages()) {
      await checkPage(entry);
      ran.pages += 1;
    }
  });
});

describe("TS-32 the key's incoming links (FR-017, SC-010)", () => {
  it("sc_010 each incoming link lands on the page, or on the one 404 body when the key says not_found", async () => {
    for (const entry of keyIncomingLinks()) {
      const [, , driveId, itemId] = entry.address.split("/");
      const address: DocumentAddress = { driveId, itemId };
      const token = await tokenOf(entry.persona);
      const requestId = randomUUID();
      const reply = await documentDoors.get(system, token, address, requestId);
      if (entry.result === "page") expect(reply.status, `${entry.caseId} ${entry.persona}`).toBe(200);
      else {
        const missing = await documentDoors.get(system, token, { driveId, itemId: `missing-${randomUUID()}`.slice(0, 40) }, requestId);
        expect([reply.status, missing.status], `${entry.caseId} ${entry.persona}`).toEqual([404, 404]);
        expect(reply.text, `${entry.caseId} ${entry.persona}`).toBe(missing.text);
      }
      ran.incomingLinks += 1;
    }
  });
});

// ---- uploads --------------------------------------------------------------------------------------------------------

/** The settings the store holds for one test configuration, set the way a person would: rows removed, or the admin door. */
let currentConfiguration = "SET-SYNTHETIC";
async function useConfiguration(configurationId: string): Promise<void> {
  system.records.reset();
  currentConfiguration = configurationId;
  const { plan, settingsRows } = documentLayout();
  const configuration = plan.settings.configurations.find((candidate) => candidate.configurationId === configurationId)!;
  if (configurationId === "SET-NONE") {
    for (const row of settingsRows) system.records.removeRow("srih_settings", hubRowId("setting", row.number));
    return;
  }
  if (configurationId === "SET-SYNTHETIC") return; // the seed holds the synthetic settings as they are
  const admin = await tokenOf("admin");
  const current = (await documentDoors.settings(system, admin)).body as Record<"types" | "retentionMapping", { version: string | null }>;
  const types = plan.settings.types.map((type) => ({ ...type, active: type.active && !configuration.retiredTypes.includes(type.code) }));
  const kinds = ["person", "organisation", "interaction", "commitment", "risk", "issue", "position"].filter((kind) => !configuration.unmappedParentKinds.includes(kind as never));
  const changes: Array<[string, unknown, string | null]> = [
    ["documents.types", { types }, current.types.version],
    ["documents.retentionMapping", { mappings: kinds.map((parentTable) => ({ parentTable, retentionLabelName: plan.retentionLabelName })) }, current.retentionMapping.version],
  ];
  for (const [key, value, version] of changes) {
    const reply = await documentDoors.changeSetting(system, admin, key, value, { version: version ?? "new" });
    expect(reply.status, `${configurationId} ${key}: ${reply.text.slice(0, 200)}`).toBe(200);
  }
}

async function checkUpload(entry: KeyUpload): Promise<DoorReply> {
  const label = `${entry.caseId} ${entry.persona} ${entry.configurationId}`;
  const before = system.records.readRows("srih_documents").length;
  const stateBefore = storedState(system);
  const reply = await documentDoors.upload(system, await tokenOf(entry.persona), uploadBodyOf(entry));
  const expected = entry.expected;
  // The file uploads of this request. A 409 is the connector finding the same file already stored under the same id
  // (sent again after the label wait, label-pacing.ts, or the same upload under an earlier configuration): still one
  // file. So the request stored its file when it sent one at all, and it may never make a second new file.
  const uploads = system.documents.requestLog().filter((log) => log.requestId === reply.requestId && log.operation === "uploadSmallFile");
  expect(uploads.filter((log) => log.outcome.startsWith("2")).length, `${label}: new files`).toBeLessThanOrEqual(1);
  const stored = Math.min(uploads.length, 1);
  if (expected.outcome === "refused") {
    expectRefusal(reply, expected, label);
    expect(system.records.readRows("srih_documents").length, `${label}: records saved`).toBe(before);
    expect(storedState(system), `${label}: a refusal writes nothing`).toBe(stateBefore);
    expect(stored, `${label}: files stored`).toBe(0);
    return reply;
  }
  expect(reply.status, `${label}: ${reply.text.slice(0, 200)}`).toBe(201);
  expect(reply.body.outcome, label).toBe(expected.outcome);
  expect(system.records.readRows("srih_documents").length - before, `${label}: records saved`).toBe(expected.recordsSaved);
  expect(stored, `${label}: files stored`).toBe(expected.filesStored);
  expect(reply.body.document.sensitivity, label).toBe(expected.folder?.sensitivity);
  const labels = await system.labels.labelsOf(reply.body.document.driveId, reply.body.document.itemId);
  if (expected.sensitivityLabel) expect(labels, label).toContain(expected.sensitivityLabel);
  // The sensitivity labels and the retention label are two reads of the labels mock.
  if (expected.retentionLabel) expect(await system.labels.retentionLabelOf(reply.body.document.driveId, reply.body.document.itemId), label).toBe(expected.retentionLabel);
  return reply;
}

describe("TS-32 the key's uploads (FR-001, SC-010)", () => {
  it("sc_010 each upload entry gives the key's outcome, files, records and labels, or its refusal with nothing stored", async () => {
    for (const entry of keyUploads()) {
      if (entry.configurationId !== currentConfiguration || entry.expected.outcome !== "refused") await useConfiguration(entry.configurationId);
      await checkUpload(entry);
      ran.uploads += 1;
    }
  });
});

// ---- attempts -------------------------------------------------------------------------------------------------------

/** A body or path for one key attempt, from the key's own resolved input: the contract's names and no others. */
function requestOf(entry: KeyAttempt, versions: { document: string; link: string }): {
  method: "POST" | "PUT" | "PATCH"; tail: string; body: unknown; version?: string;
} {
  const input = entry.input ?? {};
  const { title, documentType, documentDate, topics } = input;
  switch (entry.operation) {
    case "changeDocument": return { method: "PATCH", tail: "", body: { ...(title === undefined ? {} : { title }), ...(documentType === undefined ? {} : { documentType }), ...(documentDate === undefined ? {} : { documentDate }), ...(topics === undefined ? {} : { topics }) }, version: versions.document };
    case "changeDocumentResponsiblePerson": return { method: "PUT", tail: "/responsible-person", body: { responsiblePerson: input.responsiblePerson }, version: versions.document };
    case "addDocumentRecordLink": return { method: "POST", tail: "/record-links", body: { table: kindWordOfTable(input.table as string) ?? input.table, recordId: input.recordId } };
    case "endDocumentRecordLink": return { method: "POST", tail: `/record-links/${input.linkId ?? input.recordId ?? randomUUID()}/end`, body: undefined, version: versions.link };
    case "addDocumentPersonLink": return { method: "POST", tail: "/people", body: { personId: input.personId, roleId: input.roleId } };
    case "endDocumentPersonLink": return { method: "POST", tail: `/people/${input.linkId ?? randomUUID()}/end`, body: undefined, version: versions.link };
    case "removeDocument": return { method: "POST", tail: "/removal", body: { kind: input.kind }, version: versions.document };
    case "retryDocumentLabel": return { method: "POST", tail: "/label-retry", body: undefined, version: versions.document };
    default: throw new Error(`No request is built for ${entry.operation}.`);
  }
}

const LINK_SETS: Record<string, string> = { endDocumentRecordLink: "srih_documentlinks", endDocumentPersonLink: "srih_links" };

async function checkAttempt(entry: KeyAttempt): Promise<void> {
  const label = `${entry.caseId} ${entry.persona} ${entry.operation}`;
  const token = await tokenOf(entry.persona);
  system.records.reset();
  const { expected } = entry;
  if (entry.operation === "changeDocumentSetting") {
    const admin = await tokenOf("admin");
    const slots = (await documentDoors.settings(system, admin)).body as Record<string, { version: string | null }>;
    const slot = { "documents.types": "types", "documents.allowedFileTypes": "allowedFileTypes", "documents.retentionMapping": "retentionMapping" }[entry.input?.key ?? ""] as string;
    const stateBefore = storedState(system);
    const reply = await documentDoors.changeSetting(system, token, entry.input?.key ?? "", entry.input?.value, { version: slots[slot]?.version ?? "new" });
    expectRefusal(reply, expected, label);
    expect(storedState(system), `${label}: a refusal writes nothing`).toBe(stateBefore);
    return;
  }
  // An attempt on no document is made on the file a key upload has just stored (FR-005).
  let address: DocumentAddress;
  let documentId = entry.documentId;
  if (documentId === null) {
    const upload = keyUploads().find((candidate) => candidate.caseId === entry.caseId && candidate.persona === entry.persona && candidate.configurationId === "SET-SYNTHETIC");
    if (!upload) throw new Error(`The key has no upload ${entry.caseId} to make ${entry.operation} on.`);
    const stored = await documentDoors.upload(system, token, uploadBodyOf(upload));
    expect(stored.status, `${label}: ${stored.text.slice(0, 200)}`).toBe(201);
    address = { driveId: stored.body.document.driveId, itemId: stored.body.document.itemId };
    documentId = stored.body.document.id as string;
  } else {
    address = requireAddress(system, documentId);
  }

  if (entry.operation === "openDocumentContent") {
    const reply = await documentDoors.content(system, token, address, "attachment");
    if (expected.result === "allowed") expect(reply.status, `${label}: ${reply.text.slice(0, 200)}`).toBe(200);
    else expectRefusal(reply, expected, label);
    return;
  }
  if (entry.operation === "editInMicrosoft365") {
    // Edit in Microsoft 365 is a navigation: it is offered only when the page gives an address and the action (DEC-F024-08).
    const page = await documentDoors.get(system, token, address);
    const offered = page.status === 200 && page.body.editAddress !== null && page.body.actions.editInMicrosoft365 === true;
    expect(offered, `${label}: ${page.text.slice(0, 200)}`).toBe(expected.result === "allowed");
    if (expected.refusal === "not_found") expect(page.status, label).toBe(404);
    return;
  }

  const link = LINK_SETS[entry.operation];
  const versions = {
    document: system.records.readVersion("srih_documents", documentId) ?? "1",
    link: link === undefined ? "1" : system.records.readVersion(link, String(entry.input?.linkId ?? "")) ?? "1",
  };
  const request = requestOf(entry, versions);
  const stateBefore = storedState(system);
  const reply = await documentDoors.change(system, token, address, request.method, request.tail, request.body, { version: request.version });
  if (expected.result === "allowed") {
    expect(reply.status, `${label}: ${reply.text.slice(0, 200)}`).toBeLessThan(300);
    // A label retry whose labels still did not apply is allowed and writes nothing (T066). In simulation DOCM-001 has no
    // labels-mock row (coordinator decision of 10 Dec 2026), so its retry answers that; the reply must say so.
    const labelsStillMissing = entry.operation === "retryDocumentLabel" && reply.body?.outcome === "label_not_applied";
    if (labelsStillMissing) expect(storedState(system), `${label}: a retry whose labels did not apply writes nothing`).toBe(stateBefore);
    else expect(storedState(system), `${label}: an allowed change is written`).not.toBe(stateBefore);
  } else {
    expectRefusal(reply, expected, label);
    expect(storedState(system), `${label}: a refusal writes nothing`).toBe(stateBefore);
  }
}

describe("TS-32 the key's attempts (FR-009, FR-018, FR-019, FS-DOC-02)", () => {
  it("sc_010 each attempt is allowed or refused as the key says, with the key's status and field, and a refusal writes nothing", async () => {
    for (const entry of keyAttempts()) {
      await checkAttempt(entry);
      ran.attempts.set(entry.operation, (ran.attempts.get(entry.operation) ?? 0) + 1);
    }
  });
});

describe("TS-32 what ran is counted (FR-028)", () => {
  it("sc_010 every part and every attempt kind of the key ran at least once", () => {
    expect(ran.uploads, "uploads").toBeGreaterThan(0);
    expect(ran.tabs, "tabs").toBeGreaterThan(0);
    expect(ran.pages, "pages").toBeGreaterThan(0);
    expect(ran.incomingLinks, "incomingLinks").toBeGreaterThan(0);
    const kinds = ["changeDocument", "changeDocumentResponsiblePerson", "addDocumentRecordLink", "endDocumentRecordLink", "addDocumentPersonLink", "endDocumentPersonLink", "removeDocument", "retryDocumentLabel", "openDocumentContent", "changeDocumentSetting", "editInMicrosoft365"];
    for (const kind of kinds) expect(ran.attempts.get(kind) ?? 0, kind).toBeGreaterThan(0);
  });

  it("sc_010 the key and the store agree on the address of every page's document", () => {
    const missing = keyPages().filter((page) => addressOfDocument(system, page.documentId) === undefined).map((page) => page.caseId);
    expect([...new Set(missing)]).toEqual([]);
  });
});
