// F-024 T018, T019 (FR-027): data/synthetic/config/document-plan.json resolved to concrete rows: which seeded user owns
// each document, which record it hangs from, which ids, links and history it has. The item generator writes these rows to
// the records and documents seeds and the answer key works out its expectations from the same layout, so neither reads
// the other. Every value is invented; the same plan, users and earlier files always give the same layout.
import { readFileSync } from "node:fs";
import { hubDaysBeforeT, hubRowId } from "./hub-records";
import { INTERACTION_PLAN_PATH, topicRowId } from "./interaction-items";
import { RETIRED_ROLE_ID } from "./register-items";
import { userFitting, type Profile } from "./risk-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

export const DOCUMENT_PLAN_PATH = "data/synthetic/config/document-plan.json";

export type Scope = "network" | "retail-facing";
export type RecordKind = "person" | "organisation" | "interaction" | "commitment" | "risk" | "issue" | "position";
export type Removal = "archived" | "soft-deleted";
export type HistoryAction = "uploaded" | "changed" | "linked" | "unlinked" | "person-linked" | "person-unlinked" | "responsible-changed" | "soft-deleted" | "archived" | "label-retried";

export interface RecordSpec { kind: RecordKind; scope: Scope; level: Sensitivity }
interface ParentSpec { kind: RecordKind; scope: Scope; level: Sensitivity }
interface PlannedAttempt { actor: string; operation: string; input: Record<string, unknown> }
interface PlannedTab { record: RecordSpec | "parent"; filter: { role?: string; type?: string; topic?: string; includeRemoved?: boolean } }
interface PlannedDocument {
  caseId: string; title: string; body: string; type: string; ext: string; daysBeforeT: number; parent: ParentSpec;
  letter?: boolean; owner?: string; handedOverFrom?: string; recordLinks?: RecordKind[]; personLinks?: Array<{ person: string; role: string }>;
  topics?: string[]; removal?: Removal; labelState?: "applied" | "not_applied"; fileMissing?: boolean;
  url?: { scheme?: string; literal?: string; otherHost?: boolean }; attempts?: PlannedAttempt[]; tabs?: PlannedTab[];
}
interface PlannedLinkTarget { caseId: string; subject: string; actor: string; operation: "addDocumentRecordLink" | "addDocumentPersonLink"; record: RecordSpec; role?: string }
interface PlannedUpload {
  caseId: string; file: string; format: string; title?: string; type?: string; date?: string; letter?: boolean; exactBytes?: number;
  submittedFileName?: string; titleIsInjectionTrap?: boolean;
}
interface PlannedIncomingLink { caseId: string; from: string; document: string }
export interface SettingsType { code: string; name: string; active: boolean }
export interface SettingsFileType { extension: string; name: string; active: boolean; editInMicrosoft365: boolean }
export interface SettingsConfiguration { configurationId: string; unmappedParentKinds: RecordKind[]; retiredTypes: string[] }

export interface DocumentPlan {
  testUserProfiles: Record<string, Profile>;
  personas: string[];
  ownerOfScope: Record<Scope, string>;
  sharePoint: { host: string; site: string; otherHost: string };
  retentionLabelName: string;
  settings: { description: string; types: SettingsType[]; fileTypes: SettingsFileType[]; configurations: SettingsConfiguration[] };
  topics: { active: string[]; retired: string };
  people: { network: number; networkInternal: number; retailInternal: number };
  documents: PlannedDocument[];
  linkTargets: PlannedLinkTarget[];
  cap: { caseId: string; count: number; parent: ParentSpec; personas: string[]; titlePrefix: string; body: string; type: string; firstDaysBeforeT: number };
  uploadParent: ParentSpec;
  uploadParentRisk: ParentSpec;
  injectionTrapTitle: string;
  uploads: PlannedUpload[];
  incomingLinks: PlannedIncomingLink[];
}

export const loadDocumentPlan = (): DocumentPlan => JSON.parse(readFileSync(DOCUMENT_PLAN_PATH, "utf8")) as DocumentPlan;

/** A file of the documents seed that earlier features made; each gets a Document record too (FR-027 item 1). */
export interface ExistingFile {
  itemId: string; driveId: string; graphItemId: string; fileName: string; documentType: string; scope: Scope; sensitivity: Sensitivity;
  title: string; dateOffsetDays: number;
  /** The row id of the interaction the file hangs from. */
  parentRecordId: string;
  canary: boolean;
}

export interface PlacedRecord { kind: RecordKind; id: string; itemId: string; scope: Scope; sensitivity: Sensitivity }
export interface LaidRecordLink { id: string; number: number; kind: RecordKind; table: string; recordId: string }
export interface LaidPersonLink { id: string; number: number; personId: string; roleId: string; role: string }
export interface LaidHistory {
  id: string; number: number; action: HistoryAction; field: string | null; fromValue: string | null; toValue: string | null;
  linkedTable: string | null; linkedRecord: string | null; byId: string; on: string; daysBeforeT: number;
}
export interface LaidDocument {
  caseId: string; number: number; id: string; itemId: string | null; title: string; body: string; documentType: string;
  scope: Scope; sensitivity: Sensitivity; parent: PlacedRecord; ownerId: string; handedOverFromId: string | null;
  topicIds: string[]; recordLinks: LaidRecordLink[]; personLinks: LaidPersonLink[]; history: LaidHistory[];
  removal: Removal | null; labelState: "applied" | "not_applied"; hasFile: boolean; isLetter: boolean;
  extension: string; fileName: string; fileSize: number; url: string; date: string; daysBeforeT: number;
  driveId: string | null; driveItemId: string | null;
}
export interface LaidExisting {
  caseId: string; number: number; id: string; file: ExistingFile; parent: PlacedRecord; ownerId: string; url: string; date: string;
}
export interface LaidUpload { caseId: string; file: string; format: string; title: string; documentType: string; documentDate: string; isLetter: boolean; exactBytes: number | null; submittedFileName: string }
export interface LaidLinkTarget { scope: Scope; sensitivity: Sensitivity; record: PlacedRecord; subject: string; actor: string; operation: PlannedLinkTarget["operation"]; roleId: string | null }

export interface DocumentLayout {
  plan: DocumentPlan;
  documents: LaidDocument[];
  existing: LaidExisting[];
  uploads: LaidUpload[];
  linkTargets: Record<string, LaidLinkTarget>;
  /** The hub user id of each test user profile of the plan. */
  userIds: Record<string, string>;
  /** The three settings rows, written as the hub holds them: key, JSON value. */
  settingsRows: Array<{ number: number; key: string; value: string }>;
  recordAt(spec: RecordSpec): PlacedRecord;
  personId(name: string): string;
  roleIdOf(role: string): string;
  topicIdOf(key: string): string;
  topicStateOf(key: string): "active" | "retired" | "unknown";
}

/** Document rows are numbered from 10001, clear of every earlier feature's rows. */
export const DOCUMENT_FIRST = 10001;
const LINK_FIRST = 10501;
const SETTING_FIRST = 10001;
const UNKNOWN_TOPIC_NUMBER = 99999;
export const DOCUMENT_ITEM_PREFIX = "DOCU-";
/** A file whose label step failed has its own id prefix, so the audit and label rules of F-008 can leave it out. */
export const LABEL_MISSING_PREFIX = "DOCM-";
const FILE_BYTES = 600;
const SCOPES: readonly Scope[] = ["network", "retail-facing"];
const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const ROLE_NUMBER: Record<string, number> = { Owner: 1, "Policy setter": 2, Regulator: 3, "Customer / developer": 4, Distributor: 5 };
const ITEM_PREFIX: Record<RecordKind, string> = { organisation: "ORG", person: "PER", interaction: "INT", commitment: "COM", risk: "RSK", issue: "ISS", position: "POS" };
/** The word each kind has in a Document's `srih_parenttable` and a link's `srih_linkedtable`. */
export const TABLE_WORD: Record<RecordKind, string> = {
  person: "contact", organisation: "account", interaction: "srih_interaction", commitment: "srih_commitment", risk: "srih_risk", issue: "srih_issue", position: "srih_position",
};
/** The Web API entity set of each kind, as the key's access rule names it. */
export const ENTITY_SET_OF_KIND: Record<RecordKind, string> = {
  person: "contacts", organisation: "accounts", interaction: "srih_interactions", commitment: "srih_commitments", risk: "srih_risks", issue: "srih_issues", position: "srih_positions",
};

/** The hub-records.ts row of a kind at a scope and level: one record for each of the six combinations, numbered 1 to 6. */
const combinationNumber = (scope: Scope, level: Sensitivity) => SCOPES.indexOf(scope) * LEVELS.length + LEVELS.indexOf(level) + 1;
const numberOfItem = (number: number) => String(number).padStart(3, "0");

function placedRecord(kind: RecordKind, number: number, scope: Scope, sensitivity: Sensitivity): PlacedRecord {
  return { kind, id: hubRowId(kind, number), itemId: `PACK-${ITEM_PREFIX[kind]}-${numberOfItem(number)}`, scope, sensitivity };
}

const documentDate = (daysBeforeT: number) => hubDaysBeforeT(daysBeforeT).slice(0, 10);
const slugOf = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "document";
/** A file name Graph accepts: `{itemId}--{slug}.{extension}`. Kept the same as the documents seed's rule. */
export const plannedFileName = (itemId: string, title: string, extension: string) => `${itemId}--${slugOf(title)}.${extension}`;

function addressOf(plan: DocumentPlan, scope: string, level: string, fileName: string, rule: PlannedDocument["url"]): string {
  const normal = `https://${plan.sharePoint.host}/sites/${plan.sharePoint.site}-${scope}/${level}/${fileName}`;
  if (!rule) return normal;
  if (rule.literal) return rule.literal;
  if (rule.scheme) return normal.replace(/^https:/, `${rule.scheme}:`);
  return rule.otherHost ? normal.replace(plan.sharePoint.host, plan.sharePoint.otherHost) : normal;
}

export function layoutDocuments(users: readonly SeededHubUserEntry[], existingFiles: readonly ExistingFile[] = [], plan: DocumentPlan = loadDocumentPlan()): DocumentLayout {
  const userIds = Object.fromEntries(Object.entries(plan.testUserProfiles).map(([name, profile]) => [name, userFitting(profile, users, `document-${name}`).hubUserId]));
  const recordAt = (spec: RecordSpec) => placedRecord(spec.kind, combinationNumber(spec.scope, spec.level), spec.scope, spec.level);
  const personNumbers: Record<string, number> = { network: plan.people.network, networkInternal: plan.people.networkInternal, retailInternal: plan.people.retailInternal };
  const personId = (name: string) => hubRowId("person", personNumbers[name]);
  const roleIds: Record<string, string> = { retired: RETIRED_ROLE_ID };
  for (const [name, number] of Object.entries(ROLE_NUMBER)) roleIds[name] = hubRowId("role", number);
  const roleIdOf = (role: string) => roleIds[role];
  const planTopics = (JSON.parse(readFileSync(INTERACTION_PLAN_PATH, "utf8")) as { topics: Array<{ key: string; active: boolean }> }).topics;
  const topicKeys = planTopics.map((topic) => topic.key);
  /** A topic the plan does not name gets an id no row has, so a test can name a topic that is not on the list. */
  const topicIdOf = (key: string) => (topicKeys.includes(key) ? topicRowId(topicKeys.indexOf(key)) : hubRowId("topic", UNKNOWN_TOPIC_NUMBER));
  const topicStateOf = (key: string): "active" | "retired" | "unknown" =>
    (planTopics.find((topic) => topic.key === key)?.active ? "active" : topicKeys.includes(key) ? "retired" : "unknown");
  const ownerOf = (scope: Scope) => userIds[plan.ownerOfScope[scope]];

  const next = { document: DOCUMENT_FIRST, link: LINK_FIRST, history: DOCUMENT_FIRST, file: 1, missingFile: 1 };

  const documents: LaidDocument[] = plan.documents.map((planned) => {
    const parent = recordAt(planned.parent);
    const number = next.document++;
    const id = hubRowId("document", number);
    const hasFile = planned.fileMissing !== true;
    const labelMissing = planned.labelState === "not_applied";
    const itemId = hasFile ? `${labelMissing ? LABEL_MISSING_PREFIX : DOCUMENT_ITEM_PREFIX}${numberOfItem(labelMissing ? next.missingFile++ : next.file++)}` : null;
    const fileName = plannedFileName(itemId ?? `DOCU-GONE-${number}`, planned.title, planned.ext);
    const ownerId = planned.owner ? userIds[planned.owner] : ownerOf(parent.scope);
    const recordLinks = (planned.recordLinks ?? []).map((kind): LaidRecordLink => {
      const target = recordAt({ kind, scope: parent.scope, level: parent.sensitivity });
      const linkNumber = next.link++;
      return { id: hubRowId("document-link", linkNumber), number: linkNumber, kind, table: TABLE_WORD[kind], recordId: target.id };
    });
    const personLinks = (planned.personLinks ?? []).map((link): LaidPersonLink => {
      const linkNumber = next.link++;
      return { id: hubRowId("link", linkNumber), number: linkNumber, personId: personId(link.person), roleId: roleIdOf(link.role), role: link.role };
    });
    const firstActorId = planned.handedOverFrom ? userIds[planned.handedOverFrom] : ownerId;
    const history: LaidHistory[] = [];
    const addHistory = (action: HistoryAction, byId: string, daysBeforeT: number, detail: Partial<Pick<LaidHistory, "field" | "fromValue" | "toValue" | "linkedTable" | "linkedRecord">> = {}) => {
      const historyNumber = next.history++;
      history.push({
        id: hubRowId("document-history", historyNumber), number: historyNumber, action, field: null, fromValue: null, toValue: null, linkedTable: null, linkedRecord: null,
        ...detail, byId, on: hubDaysBeforeT(daysBeforeT), daysBeforeT,
      });
    };
    addHistory("uploaded", firstActorId, planned.daysBeforeT);
    for (const link of recordLinks) addHistory("linked", firstActorId, planned.daysBeforeT, { linkedTable: link.table, linkedRecord: link.recordId });
    for (const link of personLinks) addHistory("person-linked", firstActorId, planned.daysBeforeT, { linkedTable: "contact", linkedRecord: link.personId });
    if (planned.handedOverFrom) addHistory("responsible-changed", ownerId, planned.daysBeforeT - 3, { field: "responsiblePerson", fromValue: firstActorId, toValue: ownerId });
    if (planned.removal) addHistory(planned.removal, ownerId, planned.daysBeforeT - 4);
    return {
      caseId: planned.caseId, number, id, itemId, title: planned.title, body: planned.body, documentType: planned.type,
      scope: parent.scope, sensitivity: parent.sensitivity, parent, ownerId, handedOverFromId: planned.handedOverFrom ? firstActorId : null,
      topicIds: (planned.topics ?? []).map(topicIdOf), recordLinks, personLinks, history,
      removal: planned.removal ?? null, labelState: planned.labelState ?? "applied", hasFile, isLetter: planned.letter === true,
      extension: planned.ext, fileName, fileSize: FILE_BYTES, url: addressOf(plan, parent.scope, parent.sensitivity, fileName, planned.url),
      date: documentDate(planned.daysBeforeT), daysBeforeT: planned.daysBeforeT,
      driveId: `drive-${parent.scope}`, driveItemId: itemId ? `sim-${itemId}` : `sim-gone-${number}`,
    };
  });

  // The cap case: 501 records under one parent, with no file in the store (the 3,000 item limit of the Local pack).
  const capParent = recordAt(plan.cap.parent);
  for (let index = 0; index < plan.cap.count; index += 1) {
    const number = next.document++;
    const title = `${plan.cap.titlePrefix} ${String(index + 1).padStart(3, "0")}`;
    const fileName = `capacity-${String(index + 1).padStart(3, "0")}.txt`;
    documents.push({
      caseId: index === 0 ? plan.cap.caseId : `${plan.cap.caseId}-${String(index + 1).padStart(3, "0")}`, number, id: hubRowId("document", number), itemId: null,
      title, body: plan.cap.body, documentType: plan.cap.type, scope: capParent.scope, sensitivity: capParent.sensitivity, parent: capParent, ownerId: ownerOf(capParent.scope),
      handedOverFromId: null, topicIds: [], recordLinks: [], personLinks: [], history: [], removal: null, labelState: "applied", hasFile: false, isLetter: false,
      extension: "txt", fileName, fileSize: FILE_BYTES, url: addressOf(plan, capParent.scope, capParent.sensitivity, fileName, undefined),
      date: documentDate(plan.cap.firstDaysBeforeT + (index % 60)), daysBeforeT: plan.cap.firstDaysBeforeT + (index % 60), driveId: null, driveItemId: null,
    });
  }

  const existing = existingFiles.map((file): LaidExisting => {
    const number = next.document++;
    const parent: PlacedRecord = { kind: "interaction", id: file.parentRecordId, itemId: "", scope: file.scope, sensitivity: file.sensitivity };
    return {
      caseId: file.canary ? `DOC-CANARY-${file.scope === "network" ? "NETWORK" : "RETAIL"}` : `DOC-EXIST-${file.itemId}`, number, id: hubRowId("document", number), file, parent,
      ownerId: ownerOf(file.scope), url: addressOf(plan, file.scope, file.sensitivity, file.fileName, undefined), date: documentDate(-file.dateOffsetDays),
    };
  });

  const uploads = plan.uploads.map((planned): LaidUpload => ({
    caseId: planned.caseId, file: planned.file, format: planned.format, isLetter: planned.letter === true, exactBytes: planned.exactBytes ?? null,
    title: planned.titleIsInjectionTrap ? plan.injectionTrapTitle : planned.title ?? "", documentType: planned.type ?? "", documentDate: planned.date ?? "",
    submittedFileName: planned.submittedFileName ?? planned.file,
  }));

  const linkTargets = Object.fromEntries(plan.linkTargets.map((target): [string, LaidLinkTarget] => {
    const record = recordAt(target.record);
    return [target.caseId, { scope: record.scope, sensitivity: record.sensitivity, record, subject: target.subject, actor: target.actor, operation: target.operation, roleId: target.role ? roleIdOf(target.role) : null }];
  }));

  const mappings = (kinds: readonly RecordKind[]) => kinds.map((parentTable) => ({ parentTable, retentionLabelName: plan.retentionLabelName }));
  const allKinds: RecordKind[] = ["person", "organisation", "interaction", "commitment", "risk", "issue", "position"];
  const settingsRows = [
    { key: "documents.types", value: JSON.stringify({ types: plan.settings.types }) },
    { key: "documents.allowedFileTypes", value: JSON.stringify({ fileTypes: plan.settings.fileTypes }) },
    { key: "documents.retentionMapping", value: JSON.stringify({ mappings: mappings(allKinds) }) },
  ].map((row, index) => ({ number: SETTING_FIRST + index, ...row }));

  return { plan, documents, existing, uploads, linkTargets, userIds, settingsRows, recordAt, personId, roleIdOf, topicIdOf, topicStateOf };
}
