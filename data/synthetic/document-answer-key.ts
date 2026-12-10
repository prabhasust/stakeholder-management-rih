// F-024 T018 (FR-028; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the document answer key. For each FR-027 case and each seeded user
// who tests it: each record's Documents tab, each document page, each write, open and Edit attempt, each upload, each incoming
// link, and the backends and connector results of each item. Worked out from the document plan (document-layout.ts) under
// the key's own reading of F-006's rule (access-answer-key.ts), never from the hub's code. Written before the items.
// Test-only: never loaded by the hub or a mock. Each attempt is judged against the pack as seeded, not after an earlier attempt.
import { SENSITIVITY_LABEL_IDS } from "./audit-items";
import { userMayAct, userSeesRecord } from "./access-answer-key";
import {
  ENTITY_SET_OF_KIND, type DocumentLayout, type LaidDocument, type LaidExisting, type LaidUpload, type PlacedRecord, type RecordKind, type RecordSpec, type Removal,
} from "./document-layout";
import { hubRowId } from "./hub-records";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

type Refusal = string;
interface Expected { result: "allowed" | "refused"; refusal?: Refusal; field?: string; filesMoved?: 0 }
type Json = Record<string, unknown>;

export interface DocumentAnswerKey {
  packVersion: string;
  settingsConfigurations: Array<{ configurationId: string; unmappedParentKinds: RecordKind[]; retiredTypes: string[] }>;
  uploads: Json[]; tabs: Json[]; pages: Json[]; attempts: Json[]; incomingLinks: Json[]; seededBackends: Json[];
}

export interface DocumentAnswerKeyInputs {
  packVersion: string;
  layout: DocumentLayout;
  users: readonly SeededHubUserEntry[];
  /** The byte length of each generated upload file, by file name. */
  uploadSizes: ReadonlyMap<string, number>;
}

/** What the key knows of any document, new or one earlier features seeded. */
interface KeyDocument {
  caseId: string; id: string; driveId: string | null; driveItemId: string | null; scope: string; sensitivity: Sensitivity; parent: PlacedRecord;
  ownerId: string; documentType: string; title: string; date: string; topicIds: string[]; recordLinks: LaidDocument["recordLinks"]; personLinks: LaidDocument["personLinks"];
  history: LaidDocument["history"]; removal: Removal | null; labelState: "applied" | "not_applied"; hasFile: boolean; extension: string; url: string;
}

const MAX_BYTES = 4_194_304;
const TAB_LIMIT = 500;
const OFFICE_EXTENSIONS = ["docx", "xlsx", "pptx"];
/**
 * The edit address must be on a SharePoint host (the contract's `editAddress` pattern). The simulated store's host
 * (`sharePoint.host` of the plan, `simulated.invalid`) is not one, and simulated mode configures no tenant host, so no
 * document has an edit address in the started system (coordinator decision of 10 Dec 2026, T083 and T084).
 */
const SHAREPOINT_HOST = /^[A-Za-z0-9.-]+\.sharepoint\.com$/;
const ALL_KINDS: readonly RecordKind[] = ["person", "organisation", "interaction", "commitment", "risk", "issue", "position"];
const CLIENT_SIDE_ROLES = ["Distributor"];
/** F-006's legacy Document row (a person link to person 1): earlier features' tests still list it. */
const LEGACY = { number: 1, daysBeforeT: 3, title: "Synthetic briefing document NET-G" };
const ILLEGAL_FILE_NAME = /[\\/:*?"<>|]/;

const byDateThenTitleThenId = (first: KeyDocument, second: KeyDocument) =>
  second.date.localeCompare(first.date) || first.title.localeCompare(second.title) || first.id.localeCompare(second.id);

export function createDocumentAnswerKey(inputs: DocumentAnswerKeyInputs): DocumentAnswerKey {
  const { layout, users, packVersion } = inputs;
  const { plan } = layout;
  const userOf = (persona: string) => users.find((user) => user.hubUserId === layout.userIds[persona]) as SeededHubUserEntry;
  const mayOpen = (persona: string, entitySet: string, scope: string, level: Sensitivity) => userSeesRecord(userOf(persona), entitySet, scope, level);
  const mayEdit = (persona: string, document: KeyDocument) => userMayAct(userOf(persona), "edit", "srih_documents", document.ownerId === layout.userIds[persona]);

  const earlier = layout.existing.map(keyDocumentOfExisting);
  const own: KeyDocument[] = layout.documents;
  const legacy: KeyDocument = {
    caseId: "DOC-LEGACY", id: hubRowId("document", LEGACY.number), driveId: null, driveItemId: null, scope: "network", sensitivity: "general",
    parent: layout.recordAt({ kind: "person", scope: "network", level: "general" }), ownerId: layout.userIds[plan.ownerOfScope.network], documentType: "briefing",
    title: LEGACY.title, date: new Date(Date.UTC(2026, 11, 1 - LEGACY.daysBeforeT)).toISOString().slice(0, 10), topicIds: [], recordLinks: [], personLinks: [], history: [],
    removal: null, labelState: "applied", hasFile: false, extension: "", url: "",
  };
  const everyDocument = [...own, ...earlier, legacy];
  const byCase = new Map([...own, ...earlier].map((document) => [document.caseId, document]));
  const documentOf = (caseId: string) => byCase.get(caseId) as KeyDocument;

  // ---- tabs -------------------------------------------------------------------------------------------------------
  const partOfTab = (document: KeyDocument, record: PlacedRecord): boolean =>
    document.parent.id === record.id
    || document.recordLinks.some((link) => link.recordId === record.id)
    || (record.kind === "person" && (document.personLinks.some((link) => link.personId === record.id) || (document === legacy && record.id === legacy.parent.id)))
    // The organisation's tab also lists the documents of its people (hub-records.ts: person n belongs to organisation n).
    || (record.kind === "organisation" && document.personLinks.some((link) => [1, 2, 3, 4, 5, 6].some((number) => link.personId === hubRowId("person", number) && hubRowId("organisation", number) === record.id)));

  function tabCase(caseId: string, persona: string, record: PlacedRecord, filter: Json): Json {
    if (!mayOpen(persona, ENTITY_SET_OF_KIND[record.kind], record.scope, record.sensitivity)) {
      return { caseId, persona, record: { table: record.kind, recordId: record.id }, filter, expected: { status: 404 } };
    }
    const user = userOf(persona);
    const members = everyDocument
      .filter((document) => partOfTab(document, record))
      .filter((document) => filter.includeRemoved === true || document.removal === null)
      .filter((document) => filter.type === undefined || document.documentType === filter.type)
      .filter((document) => filter.topic === undefined || document.topicIds.includes(filter.topic as string))
      .filter((document) => filter.role === undefined || document.personLinks.some((link) => link.personId === record.id && link.roleId === filter.role))
      .filter((document) => mayOpen(persona, "srih_documents", document.scope, document.sensitivity))
      .sort(byDateThenTitleThenId);
    // A tab shows at most 500 documents and counts only those (the contract's maximum); `complete` says whether more exist.
    const shown = members.slice(0, TAB_LIMIT);
    return {
      caseId, persona, record: { table: record.kind, recordId: record.id }, filter,
      expected: {
        status: 200, documentIds: shown.map((document) => document.id), total: shown.length, complete: members.length <= TAB_LIMIT,
        actions: { upload: userMayAct(user, "create", "srih_documents", true), link: userMayAct(user, "edit", "srih_documents", true) },
      },
    };
  }

  const tabs: Json[] = [];
  const addTabs = (caseId: string, personas: readonly string[], record: PlacedRecord, filter: Json = {}) => {
    for (const persona of personas) tabs.push(tabCase(caseId, persona, record, filter));
  };
  const resolveTabFilter = (filter: { role?: string; type?: string; topic?: string; includeRemoved?: boolean }): Json => ({
    ...(filter.role ? { role: layout.roleIdOf(filter.role) } : {}),
    ...(filter.type ? { type: filter.type } : {}),
    ...(filter.topic ? { topic: layout.topicIdOf(filter.topic) } : {}),
    ...(filter.includeRemoved ? { includeRemoved: true } : {}),
  });
  for (const planned of plan.documents) {
    const document = documentOf(planned.caseId);
    const specs = planned.tabs ?? [{ record: "parent" as const, filter: {} }];
    for (const spec of specs) addTabs(planned.caseId, plan.personas, spec.record === "parent" ? document.parent : layout.recordAt(spec.record as RecordSpec), resolveTabFilter(spec.filter));
    for (const link of document.recordLinks) addTabs(planned.caseId, plan.personas, layout.recordAt({ kind: link.kind, scope: document.scope as never, level: document.sensitivity }));
  }
  for (const [caseId, target] of Object.entries(layout.linkTargets)) {
    addTabs(caseId, plan.personas, target.record, target.operation === "addDocumentPersonLink" ? { role: target.roleId as string } : {});
  }
  addTabs(plan.cap.caseId, plan.cap.personas, layout.recordAt(plan.cap.parent));
  for (const document of earlier) addTabs(document.caseId, plan.personas, document.parent);

  // ---- pages ------------------------------------------------------------------------------------------------------
  const isEditableAddress = (document: KeyDocument) => {
    if (!OFFICE_EXTENSIONS.includes(document.extension) || !document.hasFile) return false;
    try {
      const address = new URL(document.url);
      return address.protocol === "https:" && address.hostname === plan.sharePoint.host && SHAREPOINT_HOST.test(address.hostname);
    } catch {
      return false;
    }
  };
  const roleIsRetired = (roleId: string) => roleId === layout.roleIdOf("retired");

  function pageCase(caseId: string, persona: string, document: KeyDocument): Json {
    const base = { caseId, persona, documentId: document.id };
    if (!mayOpen(persona, "srih_documents", document.scope, document.sensitivity)) return { ...base, expected: { status: 404 } };
    const removed = document.removal !== null;
    const user = userOf(persona);
    const mayChange = !removed && mayEdit(persona, document);
    // FR-016: only a user who may update the document is offered "Edit in Microsoft 365".
    const editable = mayChange && isEditableAddress(document);
    const mayDelete = !removed && userMayAct(user, "delete", "srih_documents", document.ownerId === user.hubUserId);
    const actions = [
      ...(document.hasFile ? ["open", "download"] : []),
      ...(editable ? ["editInMicrosoft365"] : []),
      ...(mayChange ? ["change", "link", "handOver"] : []),
      ...(mayDelete && user.roles.includes("se_lead") ? ["softDelete"] : []),
      ...(mayDelete && user.roles.includes("data_steward") ? ["archive"] : []),
      ...(mayChange && document.labelState === "not_applied" ? ["retryLabel"] : []),
    ];
    return {
      ...base,
      expected: {
        status: 200, state: document.removal ?? "active", highlights: ["documentType", "documentDate", "storedWith", "responsiblePerson"], storedWithShown: true,
        labelState: document.labelState,
        sensitivityLabel: document.labelState === "applied" ? SENSITIVITY_LABEL_IDS[document.sensitivity] : null,
        retentionLabel: document.labelState === "applied" ? plan.retentionLabelName : null,
        linkedRecordIds: document.recordLinks.map((link) => link.recordId),
        linkedPeople: document.personLinks.map((link) => ({ personId: link.personId, roleId: link.roleId, retired: roleIsRetired(link.roleId) })),
        historyActions: [...document.history].reverse().map((entry) => entry.action),
        actions, editAddressShown: editable,
      },
    };
  }

  const pages: Json[] = [];
  for (const document of [...own, ...earlier]) {
    // The 501 documents of the cap case are records only, with no file and so no page address: none of them has a page.
    if (document.caseId === plan.cap.caseId || document.caseId.startsWith(`${plan.cap.caseId}-`)) continue;
    for (const persona of plan.personas) pages.push(pageCase(document.caseId, persona, document));
  }
  for (const [caseId, target] of Object.entries(layout.linkTargets)) {
    for (const persona of plan.personas) pages.push(pageCase(caseId, persona, documentOf(target.subject)));
  }

  // ---- attempts ---------------------------------------------------------------------------------------------------
  const unknownPerson = (name: string) => name.endsWith("Internal");
  const personOf = (name: string): PlacedRecord => {
    const scope = name === "retailInternal" ? "retail-facing" : "network";
    return { ...layout.recordAt({ kind: "person", scope, level: "general" }), id: layout.personId(name) };
  };

  function decide(document: KeyDocument, persona: string, operation: string, input: Json): { expected: Expected; resolved: Json } {
    const refuse = (refusal: Refusal, field?: string, resolved: Json = {}): { expected: Expected; resolved: Json } =>
      ({ expected: { result: "refused", refusal, ...(field ? { field } : {}), filesMoved: 0 }, resolved });
    const allow = (resolved: Json = {}): { expected: Expected; resolved: Json } => ({ expected: { result: "allowed", filesMoved: 0 }, resolved });
    const user = userOf(persona);
    if (!mayOpen(persona, "srih_documents", document.scope, document.sensitivity)) return refuse("not_found");
    if (operation === "openDocumentContent") return document.hasFile ? allow() : refuse("file_missing");
    if (operation === "editInMicrosoft365") {
      if (!mayEdit(persona, document)) return refuse("not_allowed");
      return isEditableAddress(document) ? allow() : refuse("not_allowed", OFFICE_EXTENSIONS.includes(document.extension) ? "url" : "fileName");
    }
    // A refusal keeps the attempt's input too, so a replay sends the same request and only the answer differs.
    if (operation === "removeDocument") {
      const kind = input.kind as Removal;
      if (document.removal) return refuse("document_removed", "state", { kind });
      const may = userMayAct(user, "delete", "srih_documents", document.ownerId === user.hubUserId);
      const role = kind === "soft-deleted" ? "se_lead" : "data_steward";
      return may && user.roles.includes(role) ? allow({ kind }) : refuse("not_allowed", undefined, { kind });
    }
    if (document.removal) return refuse("document_removed", "state", operation === "changeDocument" ? decideChange(document, input, refuse, allow).resolved : {});
    if (!mayEdit(persona, document)) return refuse("not_allowed");
    switch (operation) {
      case "retryDocumentLabel": return document.labelState === "applied" ? refuse("label_already_applied", "labelState") : allow();
      case "changeDocumentResponsiblePerson": {
        const candidate = input.responsiblePerson as string;
        const holds = mayOpen(candidate, "srih_documents", document.scope, document.sensitivity) && userMayAct(userOf(candidate), "edit", "srih_documents", true);
        return holds ? allow({ responsiblePerson: layout.userIds[candidate] }) : refuse("responsible_cannot_hold", "responsiblePerson", { responsiblePerson: layout.userIds[candidate] });
      }
      case "changeDocument": return decideChange(document, input, refuse, allow);
      case "addDocumentRecordLink": {
        const spec = input.record as RecordSpec;
        const target = layout.recordAt(spec);
        const resolved = { table: TABLE_OF(target.kind), recordId: target.id };
        if (!mayOpen(persona, ENTITY_SET_OF_KIND[target.kind], target.scope, target.sensitivity)) return refuse("record_not_found", "recordId", resolved);
        if (target.scope !== document.scope || target.sensitivity !== document.sensitivity) return refuse("different_access_level", "recordId", resolved);
        return document.recordLinks.some((link) => link.recordId === target.id) ? refuse("already_linked", "recordId", resolved) : allow(resolved);
      }
      case "endDocumentRecordLink": {
        if (input.parentLink === true) return refuse("parent_link_cannot_end", "linkId", { recordId: document.parent.id });
        const link = document.recordLinks.find((candidate) => candidate.kind === input.link);
        return link ? allow({ linkId: link.id }) : refuse("not_on_this_document", "linkId");
      }
      case "addDocumentPersonLink": return decidePersonLink(document, persona, input, refuse, allow);
      case "endDocumentPersonLink": {
        const wanted = input.link as { person: string; role: string };
        const link = document.personLinks.find((candidate) => candidate.personId === layout.personId(wanted.person) && candidate.role === wanted.role);
        return link ? allow({ linkId: link.id }) : refuse("not_on_this_document", "linkId");
      }
      default: return refuse("not_allowed");
    }
  }

  const TABLE_OF = (kind: RecordKind) => ({ person: "contact", organisation: "account", interaction: "srih_interaction", commitment: "srih_commitment", risk: "srih_risk", issue: "srih_issue", position: "srih_position" })[kind];

  function decideChange(document: KeyDocument, input: Json, refuse: (reason: Refusal, field?: string, resolved?: Json) => { expected: Expected; resolved: Json }, allow: (resolved?: Json) => { expected: Expected; resolved: Json }) {
    const resolved: Json = {};
    if (typeof input.title === "string") resolved.title = input.title;
    if (typeof input.documentType === "string") {
      const type = plan.settings.types.find((candidate) => candidate.code === input.documentType);
      resolved.documentType = input.documentType;
      if (!type) return refuse("not_on_list", "documentType", resolved);
      if (!type.active && type.code !== document.documentType) return refuse("retired_value", "documentType", resolved);
    }
    if (Array.isArray(input.topics)) {
      const keys = input.topics as string[];
      resolved.topics = keys.map(layout.topicIdOf);
      for (const key of keys) {
        const state = layout.topicStateOf(key);
        if (state === "unknown") return refuse("not_on_list", "topics", resolved);
        if (state === "retired" && !document.topicIds.includes(layout.topicIdOf(key))) return refuse("retired_value", "topics", resolved);
      }
    }
    return allow(resolved);
  }

  function decidePersonLink(document: KeyDocument, persona: string, input: Json, refuse: (reason: Refusal, field?: string, resolved?: Json) => { expected: Expected; resolved: Json }, allow: (resolved?: Json) => { expected: Expected; resolved: Json }) {
    const person = typeof input.person === "string" ? personOf(input.person) : { ...layout.linkTargets[input.target as string].record };
    const role = input.role as string;
    const resolved = { personId: person.id, roleId: layout.roleIdOf(role) };
    if (!mayOpen(persona, "contacts", person.scope, person.sensitivity)) return refuse("record_not_found", "personId", resolved);
    if (person.scope !== document.scope || person.sensitivity !== document.sensitivity) return refuse("different_access_level", "personId", resolved);
    const internal = typeof input.person === "string" && unknownPerson(input.person);
    if (role === "retired") return refuse("retired_value", "roleId", resolved);
    if (CLIENT_SIDE_ROLES.includes(role) !== internal) return refuse("wrong_side_role", "roleId", resolved);
    return document.personLinks.some((link) => link.personId === person.id && link.role === role) ? refuse("already_linked", "personId", resolved) : allow(resolved);
  }

  const attempts: Json[] = [];
  const addAttempt = (caseId: string, document: KeyDocument | null, persona: string, operation: string, input: Json) => {
    const decided = document ? decide(document, persona, operation, input) : decideWithoutDocument(persona, operation, input);
    attempts.push({
      caseId, persona, operation, documentId: document ? document.id : null,
      ...(Object.keys(decided.resolved).length > 0 ? { input: decided.resolved } : {}),
      expected: decided.expected,
    });
  };
  /** An attempt on no document: a setting change, or the open of a file an upload has just stored. */
  function decideWithoutDocument(persona: string, operation: string, input: Json): { expected: Expected; resolved: Json } {
    if (operation === "changeDocumentSetting") {
      return userMayAct(userOf(persona), "edit", "srih_settings", false)
        ? { expected: { result: "refused", refusal: "setting_invalid", field: "value", filesMoved: 0 }, resolved: { key: input.key, value: input.value } }
        : { expected: { result: "refused", refusal: "not_allowed", filesMoved: 0 }, resolved: {} };
    }
    return { expected: { result: "allowed", filesMoved: 0 }, resolved: {} };
  }
  for (const planned of plan.documents) {
    const document = documentOf(planned.caseId);
    for (const attempt of planned.attempts ?? []) addAttempt(planned.caseId, document, attempt.actor, attempt.operation, attempt.input);
    if (planned.url) addAttempt(planned.caseId, document, "lead", "editInMicrosoft365", {});
    if (planned.caseId.startsWith("DOC-TYPE-") && planned.caseId !== "DOC-TYPE-RETIRED") {
      addAttempt(planned.caseId, document, "lead", "changeDocument", { documentType: plan.settings.types.find((type) => !type.active)?.code });
    }
  }
  addAttempt("DOC-TYPE-RETIRED", documentOf("DOC-TYPE-RETIRED"), "lead", "retryDocumentLabel", {});
  for (const [caseId, target] of Object.entries(layout.linkTargets)) {
    const subject = documentOf(target.subject);
    if (target.operation === "addDocumentRecordLink") addAttempt(caseId, subject, target.actor, target.operation, { record: { kind: target.record.kind, scope: target.scope, level: target.sensitivity } });
    else addAttempt(caseId, subject, target.actor, target.operation, { target: caseId, role: plan.linkTargets.find((planned) => planned.caseId === caseId)?.role });
  }
  addAttempt("SET-SYNTHETIC", null, "admin", "changeDocumentSetting", { key: "documents.allowedFileTypes", value: { fileTypes: [{ extension: "html", name: "Web page", active: true, editInMicrosoft365: false }] } });

  // ---- uploads ----------------------------------------------------------------------------------------------------
  const uploadParent = layout.recordAt(plan.uploadParent);
  const uploadParentRisk = layout.recordAt(plan.uploadParentRisk);
  const typeIsOnList = (code: string) => plan.settings.types.some((type) => type.code === code);

  function uploadCase(upload: LaidUpload, persona: string, configurationId: string, parent: PlacedRecord): Json {
    const configuration = plan.settings.configurations.find((candidate) => candidate.configurationId === configurationId)!;
    const size = inputs.uploadSizes.get(upload.file) ?? 0;
    const extension = upload.submittedFileName.includes(".") ? upload.submittedFileName.split(".").pop()!.toLowerCase() : "";
    const refused = (refusal: Refusal, field?: string) => ({ outcome: "refused", refusal, ...(field ? { field } : {}), recordsSaved: 0, filesStored: 0 });
    const decide = (): Json => {
      if (size === 0) return refused("file_empty", "content");
      if (size > MAX_BYTES) return refused("file_too_large", "content");
      if (ILLEGAL_FILE_NAME.test(upload.submittedFileName)) return refused("file_name_refused", "fileName");
      if (upload.title === "") return refused("required_missing", "title");
      if (upload.documentType === "") return refused("required_missing", "documentType");
      if (upload.documentDate === "") return refused("required_missing", "documentDate");
      if (configuration.configurationId === "SET-NONE") return refused("no_document_settings");
      const fileType = plan.settings.fileTypes.find((candidate) => candidate.extension === extension);
      if (!fileType?.active) return refused("file_type_not_allowed", "fileName");
      if (!typeIsOnList(upload.documentType)) return refused("not_on_list", "documentType");
      const listed = plan.settings.types.find((type) => type.code === upload.documentType)!;
      if (!listed.active || configuration.retiredTypes.includes(upload.documentType)) return refused("retired_value", "documentType");
      if (!mayOpen(persona, ENTITY_SET_OF_KIND[parent.kind], parent.scope, parent.sensitivity)) return refused("not_found");
      if (!userMayAct(userOf(persona), "create", "srih_documents", true)) return refused("not_allowed");
      if (configuration.unmappedParentKinds.includes(parent.kind)) return refused("no_retention_label", "parentTable");
      return {
        outcome: "stored", folder: { scope: parent.scope, sensitivity: parent.sensitivity }, sensitivityLabel: SENSITIVITY_LABEL_IDS[parent.sensitivity],
        retentionLabel: plan.retentionLabelName, recordsSaved: 1, filesStored: 1,
      };
    };
    return {
      caseId: upload.caseId, persona, configurationId, parent: { table: parent.kind, recordId: parent.id },
      input: { file: upload.file, fileSize: size, title: upload.title, documentType: upload.documentType, documentDate: upload.documentDate }, expected: decide(),
    };
  }
  const uploads: Json[] = [];
  const fileNamed = (caseId: string) => layout.uploads.find((upload) => upload.caseId === caseId) as LaidUpload;
  for (const configurationId of ["SET-SYNTHETIC", "SET-NONE"]) {
    for (const upload of layout.uploads) uploads.push(uploadCase(upload, "lead", configurationId, uploadParent));
  }
  uploads.push(uploadCase(fileNamed("UPL-DOCX-OK"), "execFull", "SET-SYNTHETIC", uploadParent));
  uploads.push(uploadCase(fileNamed("UPL-DOCX-OK"), "lead", "SET-NO-RETENTION-RISK", uploadParentRisk));
  uploads.push(uploadCase(fileNamed("UPL-DOCX-OK"), "lead", "SET-NO-RETENTION-RISK", uploadParent));
  uploads.push(uploadCase(fileNamed("UPL-DOCX-OK"), "lead", "SET-TYPE-RETIRED", uploadParent));
  const retiredType = plan.settings.configurations.find((configuration) => configuration.configurationId === "SET-TYPE-RETIRED")!.retiredTypes.at(-1) as string;
  uploads.push(uploadCase({ ...fileNamed("UPL-TXT-OK"), caseId: "UPL-TYPE-RETIRED", documentType: retiredType }, "lead", "SET-TYPE-RETIRED", uploadParent));

  // After a stored upload the user may open the file (FR-005). An Office file would also be offered for editing on a
  // tenant's SharePoint host; the simulated store's address is not on one, so in simulated mode it is refused on `url`
  // (SHAREPOINT_HOST above), and on `fileName` for any other type.
  for (const caseId of ["UPL-DOCX-OK", "UPL-XLSX-OK", "UPL-PPTX-OK", "UPL-PDF-OK", "UPL-TXT-OK", "UPL-EXACT-4MB"]) {
    attempts.push({ caseId, persona: "lead", operation: "openDocumentContent", documentId: null, expected: { result: "allowed", filesMoved: 0 } });
    const officeFile = OFFICE_EXTENSIONS.includes(fileNamed(caseId).file.split(".").pop()!);
    attempts.push({
      caseId, persona: "lead", operation: "editInMicrosoft365", documentId: null,
      expected: { result: "refused", refusal: "not_allowed", field: officeFile ? "url" : "fileName", filesMoved: 0 },
    });
  }

  // ---- incoming links ---------------------------------------------------------------------------------------------
  const incomingLinks: Json[] = [];
  for (const link of plan.incomingLinks) {
    const document = documentOf(link.document);
    for (const persona of plan.personas) {
      incomingLinks.push({
        caseId: link.caseId, persona, from: link.from, address: `/documents/${document.driveId}/${document.driveItemId}`,
        result: mayOpen(persona, "srih_documents", document.scope, document.sensitivity) ? "page" : "not_found",
      });
    }
  }

  // ---- backends and connector results -----------------------------------------------------------------------------
  const seededBackends: Json[] = [];
  for (const document of [...own, ...earlier]) {
    if (document.caseId.startsWith(`${plan.cap.caseId}-`)) continue;
    const labelled = document.labelState === "applied";
    seededBackends.push({
      caseId: document.caseId,
      backends: document.hasFile ? ["SYS-004", "SYS-006", ...(labelled ? ["SYS-010"] : [])] : ["SYS-006"],
      expectedConnectorResults: [
        { connector: "CON-08", operation: "readRecord", result: "ok" },
        ...(document.hasFile ? [{ connector: "CON-05", operation: "readFile", result: "ok" }] : [{ connector: "CON-05", operation: "readFile", result: "not_found" }]),
        ...(labelled && document.hasFile ? [{ connector: "CON-12", operation: "readLabels", result: "labelled" }] : [{ connector: "CON-12", operation: "readLabels", result: "label_not_applied" }]),
      ],
    });
  }
  for (const caseId of ["UPL-DOCX-OK", "UPL-XLSX-OK", "UPL-PPTX-OK", "UPL-PDF-OK", "UPL-TXT-OK", "UPL-EXACT-4MB"]) {
    seededBackends.push({
      caseId, backends: ["SYS-004", "SYS-006", "SYS-010"],
      expectedConnectorResults: [
        { connector: "CON-05", operation: "storeDocument", result: "stored" },
        { connector: "CON-08", operation: "createRecord", result: "ok" },
        { connector: "CON-12", operation: "applyLabels", result: "labelled" },
      ],
    });
  }

  return {
    packVersion,
    settingsConfigurations: plan.settings.configurations.map(({ configurationId, unmappedParentKinds, retiredTypes }) => ({ configurationId, unmappedParentKinds, retiredTypes })),
    uploads, tabs, pages, attempts, incomingLinks, seededBackends,
  };
}

function keyDocumentOfExisting(existing: LaidExisting): KeyDocument {
  const { file } = existing;
  return {
    caseId: existing.caseId, id: existing.id, driveId: file.driveId, driveItemId: file.graphItemId, scope: file.scope, sensitivity: file.sensitivity,
    parent: existing.parent, ownerId: existing.ownerId, documentType: file.documentType, title: file.title, date: existing.date, topicIds: [], recordLinks: [], personLinks: [],
    history: [], removal: null, labelState: "applied", hasFile: true, extension: file.fileName.split(".").pop() ?? "", url: existing.url,
  };
}
