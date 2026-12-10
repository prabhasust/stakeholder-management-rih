// F-024: what the document door tests share. It calls the document doors on a started system as a seeded user, checks
// replies against the document contract, and reads the document answer key, so every expected value comes from the pack
// (FR-028, SYN-KEY-01). Test-only: nothing here is loaded by the hub or a mock.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import type { DocumentAnswerKey } from "../../data/synthetic/document-answer-key";
import { hubRowId } from "../../data/synthetic/hub-records";
import { layoutDocuments, type DocumentLayout, type LaidDocument } from "../../data/synthetic/document-layout";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { idColumnOf } from "../../mocks/record-store/columns";
import { kindWordOfTable } from "../../services/bff/src/documents/document-kinds";
import { dereference, followRef, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

export const DOCUMENT_CONTRACT = "specs/024-documents-and-correspondence/contracts/document-bff.openapi.yaml";
export const UPLOAD_FOLDER = "data/synthetic/generated/uploads";

/**
 * The document operations whose doors are still to be built: each answers 501 until its task lands (T043 to T091).
 * F-013's door inventory allows exactly these; the list only shrinks, and is empty when T091 is done.
 */
export const DOCUMENT_DOORS_NOT_BUILT: readonly string[] = [
  "uploadDocument", "changeDocument", "listDocumentHistory", "changeDocumentResponsiblePerson",
  "addDocumentRecordLink", "endDocumentRecordLink", "addDocumentPersonLink", "endDocumentPersonLink", "removeDocument",
  "retryDocumentLabel", "getDocumentSettings", "changeDocumentSetting",
];

// ---- the answer key, typed for what the tests read (the key itself is validated by T016's test) -----------------------

export interface KeyRecordRef { table: string; recordId: string }
export interface KeyUpload {
  caseId: string; persona: string; configurationId: string; parent: KeyRecordRef;
  input: { file: string; fileSize?: number; title: string; documentType: string; documentDate: string; topics?: string[] };
  expected: { outcome: string; refusal?: string; field?: string; folder?: { scope: string; sensitivity: string }; sensitivityLabel?: string | null; retentionLabel?: string | null; recordsSaved?: number; filesStored?: number };
}
export interface KeyTab {
  caseId: string; persona: string; record: KeyRecordRef;
  filter: { type?: string; topic?: string; role?: string; from?: string; to?: string; q?: string; includeRemoved?: boolean };
  expected: { status: number; documentIds?: string[]; total?: number; complete?: boolean; actions?: { upload?: boolean; link?: boolean } };
}
export interface KeyPage {
  caseId: string; persona: string; documentId: string;
  expected: {
    status: number; state?: string; highlights?: string[]; storedWithShown?: boolean; labelState?: string; sensitivityLabel?: string | null;
    retentionLabel?: string | null; linkedRecordIds?: string[]; linkedPeople?: Array<{ personId: string; roleId: string; retired: boolean }>;
    historyActions?: string[]; actions?: string[]; editAddressShown?: boolean;
  };
}
export interface KeyAttempt {
  caseId: string; persona: string; operation: string; documentId: string | null;
  input?: { title?: string; documentType?: string; documentDate?: string; topics?: string[]; responsiblePerson?: string; table?: string; recordId?: string; personId?: string; roleId?: string; linkId?: string; kind?: string; key?: string; value?: unknown };
  expected: { result: "allowed" | "refused"; refusal?: string; field?: string; filesMoved?: 0 };
}
export interface KeyIncomingLink { caseId: string; persona: string; from: string; address: string; result: "page" | "not_found" }

let loadedKey: DocumentAnswerKey | undefined;
export function documentKey(): DocumentAnswerKey {
  loadedKey ??= JSON.parse(readFileSync("data/synthetic/answer-key/document-answer-key.json", "utf8")) as DocumentAnswerKey;
  return loadedKey;
}
export const keyUploads = () => documentKey().uploads as unknown as KeyUpload[];
export const keyTabs = () => documentKey().tabs as unknown as KeyTab[];
export const keyPages = () => documentKey().pages as unknown as KeyPage[];
export const keyAttempts = () => documentKey().attempts as unknown as KeyAttempt[];
export const keyIncomingLinks = () => documentKey().incomingLinks as unknown as KeyIncomingLink[];

let loadedLayout: DocumentLayout | undefined;
/** The pack's document plan resolved to rows (the documents the plan adds; the 16 earlier files are read from the store). */
export function documentLayout(): DocumentLayout {
  loadedLayout ??= layoutDocuments((JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers);
  return loadedLayout;
}
/** The hub user id of each persona of the plan (`lead`, `engagerOwner`, `admin` ...). */
export const personas = (): Record<string, string> => documentLayout().userIds;
export const userOf = (persona: string): string => {
  const id = personas()[persona];
  if (id === undefined) throw new Error(`The document plan has no persona ${persona}.`);
  return id;
};

export function laidDocument(caseId: string): LaidDocument {
  const found = documentLayout().documents.find((candidate) => candidate.caseId === caseId);
  if (!found) throw new Error(`No document ${caseId} in the pack.`);
  return found;
}

/** The plan's title of a document, from the pack's layout, for any document the plan adds. */
export const titleOf = (documentId: string): string | undefined => documentLayout().documents.find((document) => document.id === documentId)?.title;

// ---- where a document is, as the store holds it -------------------------------------------------------------------

export interface DocumentAddress { driveId: string; itemId: string }

/** The drive and item of a document, read from the records mock bypassing access rules (the address the page uses). */
export function addressOfDocument(system: StartedSystem, documentId: string): DocumentAddress | undefined {
  const row = system.records.readRows("srih_documents").find((candidate) => candidate[idColumnOf("srih_documents")] === documentId);
  const driveId = row?.srih_driveid;
  const itemId = row?.srih_driveitemid;
  return typeof driveId === "string" && typeof itemId === "string" ? { driveId, itemId } : undefined;
}

/** A document's title as the store holds it, for any document including the 16 earlier files. */
export function storedTitleOf(system: StartedSystem, documentId: string): string | undefined {
  const row = system.records.readRows("srih_documents").find((candidate) => candidate[idColumnOf("srih_documents")] === documentId);
  return typeof row?.srih_title === "string" ? row.srih_title : undefined;
}

/** The record a document is stored with, as the kind word the doors use and the record's id, read from the store. */
export function parentOfDocument(system: StartedSystem, documentId: string): { kind: string; recordId: string } | undefined {
  const row = system.records.readRows("srih_documents").find((candidate) => candidate[idColumnOf("srih_documents")] === documentId);
  const kind = typeof row?.srih_parenttable === "string" ? kindWordOfTable(row.srih_parenttable) : undefined;
  const recordId = row?.srih_parentrecord;
  return kind !== undefined && typeof recordId === "string" ? { kind, recordId } : undefined;
}

export function requireAddress(system: StartedSystem, documentId: string): DocumentAddress {
  const address = addressOfDocument(system, documentId);
  if (!address) throw new Error(`The records mock has no file address for document ${documentId}.`);
  return address;
}

// ---- the doors ------------------------------------------------------------------------------------------------------

export interface WriteHeaders {
  /** The Idempotency-Key; a new one when not given. `null` sends none. */
  key?: string | null;
  /** The If-Match version. */
  version?: string;
  requestId?: string;
}

function headersOf(options: WriteHeaders): Record<string, string> {
  const headers: Record<string, string> = {};
  if (options.key !== null) headers["idempotency-key"] = options.key ?? randomUUID();
  if (options.version !== undefined) headers["if-match"] = options.version;
  return headers;
}

type Parameters_ = Record<string, string | number | boolean | undefined>;
const queryOf = (parameters: Parameters_) => {
  const query = new URLSearchParams(Object.entries(parameters).flatMap(([name, value]) => (value === undefined ? [] : [[name, String(value)]])));
  return query.size === 0 ? "" : `?${query.toString()}`;
};

const pathOf = (address: DocumentAddress) => `/api/v1/documents/${encodeURIComponent(address.driveId)}/${encodeURIComponent(address.itemId)}`;

export const documentDoors = {
  tab: (system: StartedSystem, token: string, table: string, recordId: string, parameters: Parameters_ = {}, requestId?: string) =>
    callBackend(system, token, "GET", `/api/v1/record-documents/${table}/${recordId}${queryOf(parameters)}`, { requestId }),
  get: (system: StartedSystem, token: string, address: DocumentAddress, requestId?: string) => callBackend(system, token, "GET", pathOf(address), { requestId }),
  history: (system: StartedSystem, token: string, address: DocumentAddress, parameters: Parameters_ = {}) =>
    callBackend(system, token, "GET", `${pathOf(address)}/history${queryOf(parameters)}`),
  content: (system: StartedSystem, token: string, address: DocumentAddress, disposition?: "inline" | "attachment", requestId?: string) =>
    callBackend(system, token, "GET", `${pathOf(address)}/content${queryOf({ disposition })}`, { requestId }),
  settings: (system: StartedSystem, token: string) => callBackend(system, token, "GET", "/api/v1/document-settings"),
  upload: (system: StartedSystem, token: string, body: unknown, options: WriteHeaders = {}) =>
    callBackend(system, token, "POST", "/api/v1/documents", { body, headers: headersOf(options), requestId: options.requestId }),
  /** Any changing door on one document: the method, the path below the document's own and, where the contract has one, the body. */
  change: (system: StartedSystem, token: string, address: DocumentAddress, method: "POST" | "PUT" | "PATCH", tail: string, body: unknown, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, method, `${pathOf(address)}${tail}`, { body, headers: headersOf(options), requestId: options.requestId }),
  changeSetting: (system: StartedSystem, token: string, key: string, value: unknown, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "PUT", `/api/v1/document-settings/${key}`, { body: { value }, headers: headersOf(options), requestId: options.requestId }),
};

/** The body of an upload for one pack upload case: the generated file's bytes, base64, and the case's own words. */
export function uploadBodyOf(upload: KeyUpload, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const laid = documentLayout().uploads.find((candidate) => candidate.caseId === upload.caseId.replace(/^UPL-TYPE-RETIRED$/, "UPL-TXT-OK"));
  return {
    parentTable: upload.parent.table, parentId: upload.parent.recordId,
    title: upload.input.title, documentType: upload.input.documentType, documentDate: upload.input.documentDate,
    ...(upload.input.topics ? { topics: upload.input.topics } : {}),
    fileName: laid?.submittedFileName ?? upload.input.file,
    content: readFileSync(`${UPLOAD_FOLDER}/${upload.input.file}`).toString("base64"),
    ...overrides,
  };
}

/** The upload case of the key for a persona, configuration and case id; fails when the key has none, so no test checks nothing. */
export function uploadCase(caseId: string, persona = "lead", configurationId = "SET-SYNTHETIC"): KeyUpload {
  const found = keyUploads().find((entry) => entry.caseId === caseId && entry.persona === persona && entry.configurationId === configurationId);
  if (!found) throw new Error(`The document answer key has no upload ${caseId} for ${persona} under ${configurationId}.`);
  return found;
}

/**
 * Sets the document settings of one key configuration, the way a person would: `SET-NONE` takes the three rows away;
 * the others are written by the hub administrator through the settings door (T079). `SET-SYNTHETIC` is the seed as it is.
 * The records mock is reset first, so each configuration starts from the seed.
 */
export async function useDocumentConfiguration(system: StartedSystem, configurationId: string): Promise<void> {
  system.records.reset();
  const { plan, settingsRows } = documentLayout();
  const configuration = plan.settings.configurations.find((candidate) => candidate.configurationId === configurationId);
  if (!configuration) throw new Error(`The document plan has no configuration ${configurationId}.`);
  if (configurationId === "SET-SYNTHETIC") return;
  if (configurationId === "SET-NONE") {
    for (const row of settingsRows) system.records.removeRow("srih_settings", hubRowId("setting", row.number));
    return;
  }
  const admin = await system.tokenFor(userOf("admin"));
  const current = (await documentDoors.settings(system, admin)).body as Record<"types" | "retentionMapping", { version: string | null }>;
  const types = plan.settings.types.map((type) => ({ ...type, active: type.active && !configuration.retiredTypes.includes(type.code) }));
  const kinds = ["person", "organisation", "interaction", "commitment", "risk", "issue", "position"].filter((kind) => !configuration.unmappedParentKinds.includes(kind as never));
  const changes: Array<[string, unknown, string | null]> = [
    ["documents.types", { types }, current.types.version],
    ["documents.retentionMapping", { mappings: kinds.map((parentTable) => ({ parentTable, retentionLabelName: plan.retentionLabelName })) }, current.retentionMapping.version],
  ];
  for (const [key, value, version] of changes) {
    const reply = await documentDoors.changeSetting(system, admin, key, value, { version: version ?? "new" });
    if (reply.status !== 200) throw new Error(`${configurationId}: the settings door answered ${reply.status} for ${key}.`);
  }
}

// ---- stored state -------------------------------------------------------------------------------------------------

/** The stored rows that say what a document write did: if none of these differ, nothing was written. */
export function storedState(system: StartedSystem): string {
  const sets = ["srih_documents", "srih_documentlinks", "srih_documenthistories", "srih_links", "srih_settings"];
  return JSON.stringify(sets.map((entitySet) => system.records.readRows(entitySet)));
}

// ---- ready-made calls shared by the fault, store-call and observability tests ---------------------------------------

/** The parent of the document used as the subject of the shared calls: a general Network interaction. */
const SUBJECT_CASE = "DOC-TYPE-BRIEFING-NOTE";
const PEOPLE_CASE = "DOC-PERSON-ROLES";
const MULTI_CASE = "DOC-MULTI";
const LABEL_CASE = "DOC-LABEL-MISSING";

export interface ReadCase { door: string; user: () => string; call: (system: StartedSystem, token: string) => Promise<DoorReply> }

const subjectAddress = (system: StartedSystem, caseId = SUBJECT_CASE) => requireAddress(system, laidDocument(caseId).id);

export const READ_CASES: readonly ReadCase[] = [
  {
    door: "listRecordDocuments", user: () => userOf("lead"),
    call: (system, token) => documentDoors.tab(system, token, "interaction", laidDocument(SUBJECT_CASE).parent.id, { includeRemoved: true, pageSize: 100 }),
  },
  { door: "getDocument", user: () => userOf("lead"), call: (system, token) => documentDoors.get(system, token, subjectAddress(system)) },
  { door: "listDocumentHistory", user: () => userOf("lead"), call: (system, token) => documentDoors.history(system, token, subjectAddress(system, PEOPLE_CASE)) },
  { door: "openDocumentContent", user: () => userOf("lead"), call: (system, token) => documentDoors.content(system, token, subjectAddress(system, "DOC-LETTER-NETWORK-1")) },
  { door: "getDocumentSettings", user: () => userOf("admin"), call: (system, token) => documentDoors.settings(system, token) },
];

export interface WriteCase {
  door: string;
  /** The status the door gives when the write succeeds. */
  success: 200 | 201;
  user: () => string;
  /** Reads what the write needs (versions, link ids) while the stores are well, and returns the write itself. */
  prepare: (system: StartedSystem, token: string) => Promise<() => Promise<DoorReply>>;
}

const versionOf = (system: StartedSystem, entitySet: string, id: string): string => {
  const version = system.records.readVersion(entitySet, id);
  if (version === undefined) throw new Error(`The records mock has no ${entitySet} row ${id}.`);
  return version;
};

const send = (system: StartedSystem, token: string, address: DocumentAddress, method: "POST" | "PUT" | "PATCH", tail: string, body: unknown, options: WriteHeaders = {}) => () =>
  documentDoors.change(system, token, address, method, tail, body, options);

export const WRITE_CASES: readonly WriteCase[] = [
  {
    door: "uploadDocument", success: 201, user: () => userOf("lead"),
    prepare: async (system, token) => () => documentDoors.upload(system, token, uploadBodyOf(uploadCase("UPL-TXT-OK"))),
  },
  {
    door: "changeDocument", success: 200, user: () => userOf("lead"),
    prepare: async (system, token) => {
      const document = laidDocument(SUBJECT_CASE);
      return send(system, token, requireAddress(system, document.id), "PATCH", "", { title: "Sample of a briefing note, revised" }, { version: versionOf(system, "srih_documents", document.id) });
    },
  },
  {
    door: "changeDocumentResponsiblePerson", success: 200, user: () => userOf("lead"),
    prepare: async (system, token) => {
      const document = laidDocument(SUBJECT_CASE);
      return send(system, token, requireAddress(system, document.id), "PUT", "/responsible-person", { responsiblePerson: userOf("lead") }, { version: versionOf(system, "srih_documents", document.id) });
    },
  },
  {
    door: "addDocumentRecordLink", success: 201, user: () => userOf("lead"),
    prepare: async (system, token) => {
      const document = laidDocument(SUBJECT_CASE);
      const target = documentLayout().recordAt({ kind: "risk", scope: "network", level: "general" });
      return send(system, token, requireAddress(system, document.id), "POST", "/record-links", { table: "risk", recordId: target.id });
    },
  },
  {
    door: "endDocumentRecordLink", success: 200, user: () => userOf("lead"),
    prepare: async (system, token) => {
      const document = laidDocument(MULTI_CASE);
      const linkId = document.recordLinks[0].id;
      return send(system, token, requireAddress(system, document.id), "POST", `/record-links/${linkId}/end`, undefined, { version: versionOf(system, "srih_documentlinks", linkId) });
    },
  },
  {
    door: "addDocumentPersonLink", success: 201, user: () => userOf("lead"),
    prepare: async (system, token) => {
      const document = laidDocument(PEOPLE_CASE);
      return send(system, token, requireAddress(system, document.id), "POST", "/people", { personId: documentLayout().personId("network"), roleId: documentLayout().roleIdOf("Owner") });
    },
  },
  {
    door: "endDocumentPersonLink", success: 200, user: () => userOf("lead"),
    prepare: async (system, token) => {
      const document = laidDocument(PEOPLE_CASE);
      const linkId = document.personLinks[0].id;
      return send(system, token, requireAddress(system, document.id), "POST", `/people/${linkId}/end`, undefined, { version: versionOf(system, "srih_links", linkId) });
    },
  },
  {
    door: "removeDocument", success: 200, user: () => userOf("lead"),
    prepare: async (system, token) => {
      const document = laidDocument("DOC-TYPE-TALKING-POINTS");
      return send(system, token, requireAddress(system, document.id), "POST", "/removal", { kind: "soft-deleted" }, { version: versionOf(system, "srih_documents", document.id) });
    },
  },
  {
    door: "retryDocumentLabel", success: 200, user: () => userOf("lead"),
    prepare: async (system, token) => {
      const document = laidDocument(LABEL_CASE);
      return send(system, token, requireAddress(system, document.id), "POST", "/label-retry", undefined, { version: versionOf(system, "srih_documents", document.id) });
    },
  },
  {
    door: "changeDocumentSetting", success: 200, user: () => userOf("admin"),
    prepare: async (system, token) => {
      const current = (await documentDoors.settings(system, token)).body as { types: { value: unknown; version: string | null } };
      return () => documentDoors.changeSetting(system, token, "documents.types", current.types.value, { version: current.types.version ?? "new" });
    },
  },
];

// ---- contract validation --------------------------------------------------------------------------------------------

const validators = new Map<string, (value: unknown) => string[]>();

/** The errors of a body against one named schema of the document contract (cross-file references followed). */
export function documentContractErrors(schemaName: string, body: unknown): string[] {
  let validate = validators.get(schemaName);
  if (!validate) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const compiled = ajv.compile(dereference(DOCUMENT_CONTRACT, followRef(DOCUMENT_CONTRACT, `#/components/schemas/${schemaName}`).node) as Json);
    validate = (value: unknown) => (compiled(value) ? [] : (compiled.errors ?? []).map((error) => `${error.instancePath} ${error.message}`));
    validators.set(schemaName, validate);
  }
  return validate(body);
}
