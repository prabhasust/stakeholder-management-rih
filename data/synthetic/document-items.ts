// F-024 T019 (FR-027, FR-029): the document cases' pack items. A document that has a file is a pack document routed to the
// documents seed (SYS-004, rule R4); every Document record, link and history row and the three settings rows are hub
// records routed to the records seed (SYS-006, rule R10). Every value is invented; the same layout always gives the same items.
import { SENSITIVITY_LABEL_IDS } from "./audit-items";
import {
  LABEL_MISSING_PREFIX, TABLE_WORD, type DocumentLayout, type ExistingFile, type LaidDocument, type LaidExisting, type PlacedRecord,
} from "./document-layout";
import { DOCUMENT_TYPES, type DocumentType, type PlannedFile } from "./documents-seed";
import { addSimulatedMarking } from "./simulated-markings";
import { hubDaysBeforeT, makeHubRecordItem, referenceRowPlacement, type Placement, type RecordPerson } from "./hub-records";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem, Sensitivity } from "./types";

/** The `statecode` of an archived or soft deleted record (the mock store's archived state). */
const REMOVED_STATE = 1;

const placementOf = (scope: string, sensitivity: Sensitivity, responsiblePersonId: string, daysBeforeT: number): Placement =>
  ({ scope, sensitivity, responsiblePersonId, dateOffset: -daysBeforeT });

/** The pack document for a file: the form the documents seed turns into the stored file (title, body, footer, and for a letter the watermark). */
function fileItem(document: LaidDocument): PackItem {
  const marked = addSimulatedMarking("document", { title: document.title, body: document.body });
  const form = document.isLetter ? addSimulatedMarking("letter", marked) : marked;
  return {
    itemId: document.itemId as string,
    kind: "document",
    scope: document.scope,
    sensitivity: document.sensitivity,
    dataClass: document.sensitivity,
    dateOffsetDays: -document.daysBeforeT,
    realInterfaceForm: form,
    mockSeedForm: { ...form },
    simulatedMarking: true,
    rebasingRuleId: "rebasing-t",
    sentiment: null,
    permittedViewers: ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"],
    seedTargets: [],
  };
}

/** The columns every Document row has, whether the document is new or one of the files earlier features seeded. */
function documentColumns(args: {
  title: string; url: string; documentType: string; date: string; parent: PlacedRecord | { table: string; id: string }; ownerId: string;
  fileName: string; fileSize: number; driveId: string | null; driveItemId: string | null; labelled: boolean; sensitivity: Sensitivity;
  retentionLabelName: string; removal: string | null;
}): Record<string, unknown> {
  const parentWord = "kind" in args.parent ? TABLE_WORD[args.parent.kind] : args.parent.table;
  return {
    srih_title: args.title, srih_url: args.url,
    ...(args.driveId ? { srih_driveid: args.driveId, srih_driveitemid: args.driveItemId } : {}),
    srih_documenttype: args.documentType, srih_documentdate: args.date, srih_parenttable: parentWord, srih_parentrecord: args.parent.id,
    srih_labelstate: args.labelled ? "applied" : "not_applied",
    ...(args.labelled ? { srih_sensitivitylabel: SENSITIVITY_LABEL_IDS[args.sensitivity], srih_retentionlabel: args.retentionLabelName } : {}),
    srih_filename: args.fileName, srih_filesize: args.fileSize,
    ...(args.removal ? { srih_removal: args.removal } : {}),
    _srih_responsibleperson_value: args.ownerId,
  };
}

function documentRecordItem(layout: DocumentLayout, document: LaidDocument): PackItem {
  const item = makeHubRecordItem("document", document.number, {
    ...documentColumns({
      title: document.title, url: document.url, documentType: document.documentType, date: document.date, parent: document.parent, ownerId: document.ownerId,
      fileName: document.fileName, fileSize: document.fileSize, driveId: document.driveId, driveItemId: document.driveItemId,
      labelled: document.labelState === "applied", sensitivity: document.sensitivity, retentionLabelName: layout.plan.retentionLabelName, removal: document.removal,
    }),
    ...(document.topicIds.length > 0 ? { "@srih.topics": document.topicIds } : {}),
  }, placementOf(document.scope, document.sensitivity, document.ownerId, document.daysBeforeT), "general");
  if (document.removal) {
    item.mockSeedForm.statecode = REMOVED_STATE;
    item.realInterfaceForm.statecode = REMOVED_STATE;
  }
  return item;
}

function existingRecordItem(layout: DocumentLayout, existing: LaidExisting): PackItem {
  const file: ExistingFile = existing.file;
  return makeHubRecordItem("document", existing.number, documentColumns({
    title: file.title, url: existing.url, documentType: file.documentType, date: existing.date, parent: { table: "srih_interaction", id: file.parentRecordId },
    ownerId: existing.ownerId, fileName: file.fileName, fileSize: 600, driveId: file.driveId, driveItemId: file.graphItemId, labelled: true,
    sensitivity: file.sensitivity, retentionLabelName: layout.plan.retentionLabelName, removal: null,
  }), placementOf(file.scope, file.sensitivity, existing.ownerId, -file.dateOffsetDays), "general");
}

/** The rows that hang from one document: its links to further records, its links to people, and its history. */
function childItems(document: LaidDocument): PackItem[] {
  const asTheDocument = (daysBeforeT: number) => placementOf(document.scope, document.sensitivity, document.ownerId, daysBeforeT);
  const recordLinks = document.recordLinks.map((link) => makeHubRecordItem("document-link", link.number, {
    _srih_document_value: document.id, srih_linkedtable: link.table, srih_linkedrecord: link.recordId,
  }, asTheDocument(document.daysBeforeT), "general"));
  const personLinks = document.personLinks.map((link) => makeHubRecordItem("link", link.number, {
    _srih_person_value: link.personId, _srih_artefact_value: document.id, srih_linktype: "mentioned", _srih_role_value: link.roleId,
    srih_rolesource: "user", srih_linkdate: hubDaysBeforeT(document.daysBeforeT).slice(0, 10),
  }, asTheDocument(document.daysBeforeT), "general"));
  const history = document.history.map((entry) => makeHubRecordItem("document-history", entry.number, {
    _srih_document_value: document.id, srih_action: entry.action, srih_field: entry.field, srih_fromvalue: entry.fromValue, srih_tovalue: entry.toValue,
    srih_linkedtable: entry.linkedTable, srih_linkedrecord: entry.linkedRecord, _srih_actedby_value: entry.byId, srih_actedon: entry.on,
  }, asTheDocument(entry.daysBeforeT), "general"));
  return [...recordLinks, ...personLinks, ...history];
}

/** The three settings rows, as the synthetic lists, each described as test data (FR-027 item 13). */
function settingsItems(layout: DocumentLayout, people: readonly RecordPerson[]): PackItem[] {
  // The placement number only sets the row's small date offset, so it is the row's place in this list, not its large row number.
  return layout.settingsRows.map((row, index) => makeHubRecordItem("setting", row.number, {
    srih_key: row.key, srih_value: row.value, srih_description: layout.plan.settings.description,
  }, referenceRowPlacement(people, index + 30), "general"));
}

export interface DocumentItems {
  /** The pack documents (files) in order, for the documents seed and for the labels and audit events of F-008. */
  files: PackItem[];
  /** Every hub record: settings, Document records, links and history. */
  records: PackItem[];
}

/** Every document case's items, in a fixed order: the files first, then the hub records. */
export function documentItemsOf(layout: DocumentLayout, users: readonly SeededHubUserEntry[]): DocumentItems {
  const files = layout.documents.filter((document) => document.itemId !== null).map(fileItem);
  const records = [
    ...settingsItems(layout, users),
    ...layout.documents.map((document) => documentRecordItem(layout, document)),
    ...layout.existing.map((existing) => existingRecordItem(layout, existing)),
    ...layout.documents.flatMap(childItems),
  ];
  return { files, records };
}

/**
 * The place each new file has in the documents seed. That seed's schema lists only the seven original types, so a file whose
 * record holds a retired type is stored under the nearest listed one (the type of the Document record is the plan's).
 */
export function plannedFilesOf(layout: DocumentLayout): Map<string, PlannedFile> {
  const listed: readonly string[] = DOCUMENT_TYPES;
  return new Map(layout.documents.filter((document) => document.itemId !== null).map((document): [string, PlannedFile] => [document.itemId as string, {
    parentTable: document.parent.kind,
    parentRecordId: document.parent.itemId,
    documentType: (listed.includes(document.documentType) ? document.documentType : "briefing-note") as DocumentType,
    fileName: document.fileName,
  }]));
}

/** A pack document of the files whose label step failed: F-008 labels and audits every other routed document, not these. */
export const hasNoLabel = (item: Pick<PackItem, "itemId">): boolean => item.itemId.startsWith(LABEL_MISSING_PREFIX);
