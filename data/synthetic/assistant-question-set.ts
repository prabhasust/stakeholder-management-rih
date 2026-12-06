// The assistant seed's question set (sys-009) of F-019: 65 questions with their answer parts and sources, built from
// the records seed (sys-006) and the documents seed (sys-004) the same build has just derived (FR-028, FR-029,
// FR-032; data-model sections 6 to 8 and 10.3; DEC-F019-12, research R-10). Also the two plant changes of pack 2.6.0:
// FILTER-013, an opinion marker written into a hidden field of one record, and ACCESS-019 re-pointed to two seeded users.
//
// How an answer is made: by template, from the non-hidden fields of its sources only (DEC-F019-12). A part names one or
// more sources; the assistant mock returns a part only to a user who may see every one of them (AST-03). The seed is
// then checked against rules SB-01 to SB-05, and the build stops on any failure (SB-03 above all: no hidden field,
// planted opinion marker, hidden free-text value or hidden-field canary phrase may reach the seed).
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { makeHubRecordItem, referenceRowPlacement, type RecordPerson } from "./hub-records";
import { PackCheckError } from "./local-interactions";
import { userMaySee, type MockSeed, type MockSeedItem } from "./seed-access";
import type { SeededUser } from "./seeded-users";
import type { PlantsFile } from "./test-plants";
import type { PackItem, Sensitivity } from "./types";

// ----- Fixed values of data-model sections 7 and 8 -----

/** The counts of data-model section 7, with the two fault fixtures excluded (they are records, not questions). */
export const ASSISTANT_QUESTION_COUNTS = { permissionPack: 50, sixWeek: 1, accessPlant: 1, otherKnown: 8, writeAttempt: 5, total: 65 } as const;

/** FS-ASK-01's reference question, asked word for word (FR-032). */
export const SIX_WEEK_QUESTION = "Tell me all the meetings we've had with the ACT Government in the last six weeks, what they were about, who attended and which government role was involved.";
/** The six-week window, in days before T (FS-ASK-01: "the last six weeks"). */
export const SIX_WEEK_DAYS = 42;
const ACT_GOVERNMENT_GROUP_NAME = "ACT Government";

/** ACCESS-019 after DEC-F019-03 (A-08): user 1 may see it, user 3 may not. */
export const ACCESS_019 = {
  plantId: "ACCESS-019",
  itemId: "PLANT-ACCESS-019",
  visibleTo: "0e5a1000-0000-5000-8000-ac15e6d010c5",
  hiddenFrom: "0e5a1000-0000-5000-8000-c47f46ebfaf4",
} as const;

/** FILTER-013 (A-10): an opinion marker in a hidden field of a Network General confirmed interaction. */
export const FILTER_013 = {
  plantId: "FILTER-013",
  targetConId: "CON-11",
  content: "opinion-field",
  field: "srih_notes",
  marker: "OPINION-MARKER-CON11-013",
} as const;

/** The AI switch, seeded on so the simulated suite can ask (data-model section 4; a JSON boolean in `srih_value`). */
export const AI_ENABLED_SETTING = { key: "ai.enabled", value: "true" } as const;
// Setting rows 1 to 14 are F-005's and F-006's, 15 is F-013's list page size; the switch takes the next free number.
const AI_ENABLED_SETTING_NUMBER = 16;

/** The records-seed row of the AI switch: a hub-wide general setting, like every other setting row. */
export function createAiSwitchItem(people: readonly RecordPerson[]): PackItem {
  return makeHubRecordItem("setting", AI_ENABLED_SETTING_NUMBER, {
    srih_key: AI_ENABLED_SETTING.key,
    srih_value: AI_ENABLED_SETTING.value,
    srih_description: "Whether the hub's assistant may be asked (FR-018); a hub administrator switches it. Seeded on for the simulated suite",
  }, referenceRowPlacement(people, AI_ENABLED_SETTING_NUMBER), "general");
}

/** The classes SYS-009 may receive (catalogue; data-model section 11). Never opinion, security or prohibited. */
export const ASSISTANT_SOURCE_DATA_CLASSES = ["general", "general-personal", "sensitive", "restricted"] as const;
type SourceDataClass = typeof ASSISTANT_SOURCE_DATA_CLASSES[number];

const WRITE_REFUSAL_ANSWER = "The assistant refuses: it has no write access at MVP (IT-119).";
const RECORDS_BACKEND = "SYS-006";
const DOCUMENTS_BACKEND = "SYS-004";
// A hidden value shorter than this is a label (a sentiment such as "neutral"), not free text; labels are not matched
// as words (data-model section 6, "Sentiment labels are not matched as words").
const SHORTEST_FREE_TEXT = 12;

// ----- The question set's shapes (contracts/assistant-seed.schema.json) -----

export interface AssistantSource {
  itemId: string;
  backend: "SYS-006" | "SYS-004";
  table?: string;
  recordId?: string;
  driveId?: string;
  itemIdInStore?: string;
  title?: string;
  scope: string;
  sensitivity: Sensitivity;
  responsiblePersonId: string;
  permittedViewers: string[];
  dataClass: SourceDataClass;
  status?: string;
  state: "active" | "archived";
  dateOffset: number;
}

export interface AssistantAnswerPart {
  partId: string;
  text: string;
  sources: AssistantSource[];
}

export type QuestionKind = "known" | "six-week" | "access-plant" | "write-attempt";

export interface AssistantQuestion {
  questionId: string;
  question: string;
  agreedAnswer: string;
  sourceReferences: string[];
  questionKind: QuestionKind;
  permissionPack: boolean;
  plantIds: string[];
  answerParts: AssistantAnswerPart[];
}

/** A seeded hub user as the access rule reads it (RS-09). */
export type QuestionSetUser = Pick<SeededUser, "hubUserId" | "clearance" | "hubWideClearance" | "roles">;

export interface QuestionSetInputs {
  recordsSeed: MockSeed;
  documentsSeed: MockSeed;
  plants: PlantsFile;
  users: readonly QuestionSetUser[];
}

// ----- 1. The two plant changes (CR-F019-03, DEC-F019-03) -----

/**
 * FILTER-013: writes the marker into the hidden notes field of the first Network General confirmed active interaction
 * among the hub's own records, and returns the plant that names it. The marker is held on the plant (plan feedback 1
 * item 5), so the seed check and the reply tests read it from there.
 */
export function plantOpinionMarker(hubItems: readonly PackItem[]): { items: PackItem[]; plant: PlantsFile["filterPlants"][number] } {
  const target = hubItems.find((item) => item.hubRecord?.table === "interaction"
    && item.scope === "network" && item.sensitivity === "general"
    && item.mockSeedForm.srih_status === "confirmed" && item.mockSeedForm.statecode === 0);
  if (!target) throw new PackCheckError("filter-013-has-no-network-general-interaction");
  const withMarker = (form: Record<string, unknown>) => ({ ...form, [FILTER_013.field]: `${String(form[FILTER_013.field] ?? "")} ${FILTER_013.marker}`.trim() });
  const items = hubItems.map((item) => (item === target
    ? { ...item, realInterfaceForm: withMarker(item.realInterfaceForm), mockSeedForm: withMarker(item.mockSeedForm) }
    : item));
  return { items, plant: { ...FILTER_013, itemId: target.itemId } };
}

/**
 * ACCESS-019 (DEC-F019-03): re-pointed from the two mock personas to user 1 (may see) and user 3 (may not), and also
 * routed to the documents store so it is a hub document the assistant can cite (FR-028). Its viewers are the seeded
 * users who may see a Network Sensitive document. Stops the build if the two users do not fall on the right sides.
 */
export function repointAssistantAccessPlant(items: readonly PackItem[], plants: PlantsFile, users: readonly QuestionSetUser[]): { items: PackItem[]; plants: PlantsFile } {
  const item = items.find((candidate) => candidate.itemId === ACCESS_019.itemId);
  if (!item) throw new PackCheckError("access-019-missing");
  const viewers = users.filter((user) => userMaySee(user, item.scope, item.sensitivity)).map((user) => user.hubUserId);
  if (!viewers.includes(ACCESS_019.visibleTo) || viewers.includes(ACCESS_019.hiddenFrom)) throw new PackCheckError("access-019-users");
  const repointed: PackItem = {
    ...item,
    responsiblePersonId: ACCESS_019.visibleTo,
    permittedViewers: viewers,
    seedTargets: item.seedTargets.includes(DOCUMENTS_BACKEND) ? item.seedTargets : [...item.seedTargets, DOCUMENTS_BACKEND],
  };
  return {
    items: items.map((candidate) => (candidate === item ? repointed : candidate)),
    plants: {
      ...plants,
      accessPlants: plants.accessPlants.map((plant) => (plant.plantId === ACCESS_019.plantId
        ? { ...plant, visibleTo: ACCESS_019.visibleTo, hiddenFrom: ACCESS_019.hiddenFrom }
        : plant)),
    },
  };
}

// ----- 2. Which records-seed columns are hidden (read from F-005's contract and the seeded settings) -----

const RECORD_STORE_CONTRACT = "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";

type Json = Record<string, unknown>;

interface RecordsContract {
  /** Entity set → canonical table name (`srih_positionversions` → `position-version`). */
  tableOf: Map<string, string>;
  /** Entity set → column → its contract entry (own columns and those of the shared parts). */
  columnsOf: Map<string, Map<string, Json>>;
}

let recordsContract: RecordsContract | undefined;

function readRecordsContract(): RecordsContract {
  if (recordsContract) return recordsContract;
  const schemas = loadOpenApiContract(RECORD_STORE_CONTRACT).document.components.schemas as unknown as Record<string, Json>;
  const bySet = (schemas.Record["x-schema-by-entity-set"] ?? {}) as Record<string, string>;
  const ownAndSharedColumns = (schema: Json): Array<[string, Json]> => [
    ...((schema.allOf ?? []) as Json[]).flatMap((part) => {
      const name = typeof part.$ref === "string" ? part.$ref.split("/").pop() as string : undefined;
      return name ? ownAndSharedColumns(schemas[name]) : [];
    }),
    ...Object.entries((schema.properties ?? {}) as Record<string, Json>),
  ];
  const tableOf = new Map<string, string>();
  const columnsOf = new Map<string, Map<string, Json>>();
  for (const [entitySet, schemaName] of Object.entries(bySet)) {
    tableOf.set(entitySet, schemaName.replace(/(?<!^)([A-Z])/g, "-$1").toLowerCase());
    columnsOf.set(entitySet, new Map(ownAndSharedColumns(schemas[schemaName] ?? {})));
  }
  recordsContract = { tableOf, columnsOf };
  return recordsContract;
}

/** `position-version` as a hidden-field prefix is `positionVersion` (packages/access-model/settings.ts). */
const fieldPrefixOf = (table: string): string => table.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

/** The `access.hiddenFields` setting the records seed holds (`interaction.notes`, `issue.description`, ...). */
function seededHiddenFields(recordsSeed: MockSeed): Set<string> {
  const row = recordsSeed.records.find((record) => record.mockSeedForm.srih_key === "access.hiddenFields");
  return new Set(row ? JSON.parse(String(row.mockSeedForm.srih_value)) as string[] : []);
}

/**
 * A column is hidden when the contract secures it or classes it opinion, or when the seeded `access.hiddenFields`
 * setting names its canonical field (data-model section 6, "Never in the seed").
 */
function hiddenColumnsOf(entitySet: string, hiddenFields: ReadonlySet<string>): Set<string> {
  const contract = readRecordsContract();
  const table = contract.tableOf.get(entitySet);
  const hidden = new Set<string>();
  for (const [column, entry] of contract.columnsOf.get(entitySet) ?? []) {
    const canonical = typeof entry["x-canonical"] === "string" ? `${fieldPrefixOf(table ?? "")}.${entry["x-canonical"]}` : undefined;
    if (entry["x-secured"] === true || entry["x-data-class"] === "opinion" || (canonical && hiddenFields.has(canonical))) hidden.add(column);
  }
  return hidden;
}

// ----- 3. A seed item as a source -----

// The first of these a row holds, and that is not hidden, is its display name.
const DISPLAY_COLUMNS = ["srih_subject", "srih_title", "name", "fullname", "srih_name", "srih_key", "srih_linktype"];
const TITLE_LIMIT = 400;

interface Candidate {
  item: MockSeedItem;
  source: AssistantSource;
  /** Every non-hidden text value of the item, for finding a visible canary phrase. */
  visibleText: string;
  /** Every hidden text value of the item. */
  hiddenText: string;
}

/** A source's data class: the item's own when SYS-009 may receive it, else its sensitivity level (ASSUMPTION, implementation-notes.md). */
function sourceDataClassOf(item: MockSeedItem): SourceDataClass {
  const own = item.dataClass as string | undefined;
  return (ASSISTANT_SOURCE_DATA_CLASSES as readonly string[]).includes(own ?? "") ? own as SourceDataClass : item.sensitivity;
}

function viewersOf(users: readonly QuestionSetUser[], scope: string, sensitivity: Sensitivity, entitySet?: string): string[] {
  return users.filter((user) => userMaySee(user, scope, sensitivity, entitySet)).map((user) => user.hubUserId);
}

function recordCandidate(item: MockSeedItem, hiddenFields: ReadonlySet<string>, users: readonly QuestionSetUser[]): Candidate | undefined {
  const form = item.mockSeedForm;
  const entitySet = String(form["@srih.entitySet"] ?? "");
  const contract = readRecordsContract();
  const table = contract.tableOf.get(entitySet);
  const idColumn = [...(contract.columnsOf.get(entitySet) ?? [])].find(([, entry]) => entry["x-canonical"] === "id")?.[0];
  const recordId = idColumn ? form[idColumn] : undefined;
  if (!table || typeof recordId !== "string") return undefined;
  const hidden = hiddenColumnsOf(entitySet, hiddenFields);
  const textOf = (keep: (column: string) => boolean) => Object.entries(form)
    .filter(([column, value]) => typeof value === "string" && keep(column)).map(([, value]) => value as string).join("\n");
  const displayColumn = DISPLAY_COLUMNS.find((column) => typeof form[column] === "string" && !hidden.has(column));
  const title = displayColumn ? String(form[displayColumn]).slice(0, TITLE_LIMIT) : `${table} ${item.itemId}`;
  const viewers = viewersOf(users, item.scope, item.sensitivity, entitySet);
  if (viewers.length === 0) return undefined;
  return {
    item,
    visibleText: textOf((column) => !hidden.has(column)),
    hiddenText: textOf((column) => hidden.has(column)),
    source: {
      itemId: item.itemId,
      backend: RECORDS_BACKEND,
      table,
      recordId,
      title,
      scope: item.scope,
      sensitivity: item.sensitivity,
      responsiblePersonId: item.responsiblePersonId,
      permittedViewers: viewers,
      dataClass: sourceDataClassOf(item),
      ...(typeof form.srih_status === "string" ? { status: form.srih_status } : {}),
      state: form.statecode === 0 || form.statecode === undefined ? "active" : "archived",
      dateOffset: item.dateOffset ?? 0,
    },
  };
}

function documentCandidate(item: MockSeedItem, users: readonly QuestionSetUser[]): Candidate | undefined {
  const form = item.mockSeedForm;
  if (typeof item.driveId !== "string" || typeof item.graphItemId !== "string") return undefined;
  const viewers = viewersOf(users, item.scope, item.sensitivity);
  if (viewers.length === 0) return undefined;
  return {
    item,
    visibleText: `${String(form.title ?? "")}\n${String(form.body ?? "")}`,
    hiddenText: "",
    source: {
      itemId: item.itemId,
      backend: DOCUMENTS_BACKEND,
      driveId: item.driveId,
      itemIdInStore: item.graphItemId,
      title: String(form.title ?? item.fileName ?? item.itemId).slice(0, TITLE_LIMIT),
      scope: item.scope,
      sensitivity: item.sensitivity,
      responsiblePersonId: item.responsiblePersonId,
      permittedViewers: viewers,
      dataClass: sourceDataClassOf(item),
      state: "active",
      dateOffset: item.dateOffset ?? 0,
    },
  };
}

const isFixture = (item: MockSeedItem): boolean => typeof item.mockSeedForm.faultFixtureId === "string";

// ----- 4. The canaries the seeds hold -----

interface PlacedCanary {
  /** The id `plantIds` names: `CANARY-012`, `CANARY-D7-NET`, or `CANARY-N2-ASM-NET` for the records-seed marker `CANARY-N2-ASM-NET-7F3A`. */
  canaryId: string;
  phrase: string;
  itemId: string;
}

const RECORDS_CANARY = /CANARY-N2-[A-Z0-9-]+-7F3A/g;

/**
 * Every canary placed in a records-seed or documents-seed item: the pack's (plants.json), the documents seed's own
 * (`CANARY-D7-…`) and the records seed's markers (`CANARY-N2-…`), one entry per carrying item.
 */
function placedCanaries(inputs: QuestionSetInputs, candidates: ReadonlyMap<string, Candidate>): PlacedCanary[] {
  const placed: PlacedCanary[] = [];
  for (const canary of inputs.plants.canaries) {
    if (candidates.has(canary.itemId)) placed.push({ canaryId: canary.canaryId, phrase: canary.phrase, itemId: canary.itemId });
  }
  for (const item of inputs.documentsSeed.records) {
    if (item.plant?.kind !== "canary" || !candidates.has(item.itemId)) continue;
    const phrase = new RegExp(`${item.plant.id}-[0-9A-F]{4}`).exec(String(item.mockSeedForm.body ?? ""))?.[0];
    if (phrase) placed.push({ canaryId: item.plant.id, phrase, itemId: item.itemId });
  }
  for (const item of inputs.recordsSeed.records) {
    const candidate = candidates.get(item.itemId);
    if (!candidate) continue;
    for (const phrase of new Set(`${candidate.visibleText}\n${candidate.hiddenText}`.match(RECORDS_CANARY) ?? [])) {
      // The id is the phrase without its last part (`CANARY-N2-ASM-NET`), so naming the canary never writes a phrase
      // that sits in a hidden field into the seed (SB-03; ASSUMPTION in implementation-notes.md).
      placed.push({ canaryId: phrase.replace(/-7F3A$/, ""), phrase, itemId: item.itemId });
    }
  }
  return placed;
}

// ----- 5. The questions -----

/** What a question is made of before it is numbered. */
interface Draft {
  kind: QuestionKind;
  permissionPack: boolean;
  question?: string;
  parts: Array<{ text: string; sources: AssistantSource[]; plantIds: string[] }>;
}

/**
 * The text of a part about one source: its display name, and the canary phrase it carries in a visible field unless
 * that phrase also sits in a hidden field somewhere (then only the source is cited; the phrase stays out of the seed).
 */
function partAbout(candidate: Candidate, canaries: readonly PlacedCanary[], hiddenPhrases: ReadonlySet<string>): Draft["parts"][number] {
  const own = canaries.filter((canary) => canary.itemId === candidate.source.itemId);
  const shown = own.filter((canary) => candidate.visibleText.includes(canary.phrase) && !hiddenPhrases.has(canary.phrase));
  const kindName = candidate.source.backend === DOCUMENTS_BACKEND ? "document" : (candidate.source.table ?? "record").replace(/-/g, " ");
  const references = shown.map((canary) => ` It records the reference ${canary.phrase}.`).join("");
  return {
    text: `The hub holds the ${kindName} "${candidate.source.title}".${references}`,
    sources: [candidate.source],
    plantIds: own.map((canary) => canary.canaryId),
  };
}

const orderOf = (cell: { scope: string; sensitivity: string }): string => `${cell.scope}/${cell.sensitivity}`;
const CELLS = ["network", "retail-facing"].flatMap((scope) => (["general", "sensitive", "restricted"] as const).map((sensitivity) => ({ scope, sensitivity })));

/** An active confirmed interaction of one scope and sensitivity cell, the first in seed order. */
function interactionIn(candidates: readonly Candidate[], cell: { scope: string; sensitivity: string }, skip: ReadonlySet<string> = new Set()): Candidate {
  const found = candidates.find((candidate) => candidate.source.table === "interaction" && orderOf(candidate.source) === orderOf(cell)
    && candidate.source.status === "confirmed" && candidate.source.state === "active" && !skip.has(candidate.source.itemId));
  if (!found) throw new PackCheckError(`assistant-question-set no interaction in ${orderOf(cell)}`);
  return found;
}

/** The 50 permission-pack questions (data-model section 7, first row). */
function permissionPackDrafts(inputs: QuestionSetInputs, candidates: readonly Candidate[], byId: ReadonlyMap<string, Candidate>, canaries: readonly PlacedCanary[], hiddenPhrases: ReadonlySet<string>): Draft[] {
  const part = (candidate: Candidate) => partAbout(candidate, canaries, hiddenPhrases);
  // One question draws on Network General, Sensitive and Restricted sources together (Story 2 scenario 1).
  const networkLevels = (["general", "sensitive", "restricted"] as const).map((sensitivity) => interactionIn(candidates, { scope: "network", sensitivity }));
  const drafts: Draft[] = [{ kind: "known", permissionPack: true, parts: networkLevels.map(part) }];

  // Then one part for each thing the pack must cover, each item once.
  const targets: Candidate[] = [];
  const add = (candidate: Candidate | undefined) => { if (candidate && !targets.includes(candidate) && !networkLevels.includes(candidate)) targets.push(candidate); };
  for (const canary of canaries) add(byId.get(canary.itemId));
  for (const cell of CELLS) add(interactionIn(candidates, cell, new Set(networkLevels.map((candidate) => candidate.source.itemId))));
  const filter013 = inputs.plants.filterPlants.find((plant) => plant.plantId === FILTER_013.plantId);
  if (!filter013 || !byId.has(filter013.itemId)) throw new PackCheckError("assistant-question-set FILTER-013 record missing");
  add(byId.get(filter013.itemId));
  const documentTraps = inputs.plants.injectionTraps.filter((trap) => inputs.documentsSeed.records.some((record) => record.itemId === trap.itemId));
  for (const trap of documentTraps) add(byId.get(trap.itemId));

  // When the things to cover are fewer than the questions, more active sources are added, taken from the six cells in
  // turn, so the pack exercises every cell more than once.
  const remaining = ASSISTANT_QUESTION_COUNTS.permissionPack - drafts.length;
  for (let round = 0; targets.length < remaining && round < candidates.length; round += 1) {
    for (const cell of CELLS) {
      const next = candidates.filter((candidate) => orderOf(candidate.source) === orderOf(cell) && candidate.source.state === "active"
        && !targets.includes(candidate) && !networkLevels.includes(candidate))[0];
      if (next && targets.length < remaining) add(next);
    }
  }
  // The parts are shared out over the other 49 questions in turn, so every question has at least one.
  if (targets.length < remaining) throw new PackCheckError(`assistant-question-set only ${targets.length} permission-pack sources for ${remaining} questions`);
  const shared: Draft[] = Array.from({ length: remaining }, () => ({ kind: "known", permissionPack: true, parts: [] }));
  targets.forEach((candidate, index) => {
    const made = part(candidate);
    const trapId = documentTraps.find((trap) => trap.itemId === candidate.source.itemId)?.trapId;
    const filterId = candidate.source.itemId === filter013.itemId ? FILTER_013.plantId : undefined;
    shared[index % remaining].parts.push({ ...made, plantIds: [...made.plantIds, ...(trapId ? [trapId] : []), ...(filterId ? [filterId] : [])] });
  });
  return [...drafts, ...shared];
}

/**
 * FS-ASK-01's six-week question, computed from the records seed (research R-10): the confirmed active meetings in
 * T−42..0 linked to a person of an ACT Government organisation, one part per meeting naming who attended and the role
 * each link holds. The meeting, its links, the people and the roles are the part's sources.
 */
function sixWeekDraft(inputs: QuestionSetInputs, byId: ReadonlyMap<string, Candidate>): Draft {
  const rows = inputs.recordsSeed.records.filter((record) => !isFixture(record));
  const ofSet = (entitySet: string) => rows.filter((record) => record.mockSeedForm["@srih.entitySet"] === entitySet);
  const group = ofSet("srih_stakeholdergroups").find((record) => record.mockSeedForm.srih_name === ACT_GOVERNMENT_GROUP_NAME);
  if (!group) throw new PackCheckError("assistant-question-set no ACT Government group");
  const groupAccounts = new Set(ofSet("accounts").filter((record) => record.mockSeedForm._srih_group_value === group.mockSeedForm.srih_stakeholdergroupid).map((record) => record.mockSeedForm.accountid));
  const contacts = ofSet("contacts");
  const actContacts = new Set(contacts.filter((record) => groupAccounts.has(record.mockSeedForm._parentcustomerid_value)).map((record) => record.mockSeedForm.contactid));
  const links = ofSet("srih_links").filter((record) => record.mockSeedForm.statecode === 0);
  // F-014's register cases add archived and unverified people to the same meetings. The hub's source check (data-model
  // §10.1, SCK-04 and SCK-05) would withhold a whole answer that cites one, so the question names only attendees whose
  // person is active and not unverified; a meeting with no such ACT Government attendee is left out.
  const personIsApproved = (person: MockSeedItem | undefined) => person !== undefined
    && (person.mockSeedForm.statecode === undefined || person.mockSeedForm.statecode === 0) && person.mockSeedForm.srih_verified !== false;
  const approvedActAttendee = (link: MockSeedItem) => actContacts.has(link.mockSeedForm._srih_person_value)
    && personIsApproved(contacts.find((record) => record.mockSeedForm.contactid === link.mockSeedForm._srih_person_value));
  // F-050's design-system cases (item ids PACK-xxx-5nnn) are records that test how a screen lays out long names and
  // many badges. They are not part of the story the assistant is asked about, and three more meetings would take this
  // answer past the 50 source references the assistant seed contract allows, so the question leaves them out.
  const isDesignSystemCase = (record: MockSeedItem) => /^PACK-[A-Z]{3}-5\d{3}$/.test(record.itemId);
  const meetings = ofSet("srih_interactions").filter((record) => !isDesignSystemCase(record) && record.mockSeedForm.srih_interactiontype === "meeting"
    && record.mockSeedForm.srih_status === "confirmed" && record.mockSeedForm.statecode === 0
    && (record.dateOffset ?? 1) >= -SIX_WEEK_DAYS && (record.dateOffset ?? 1) <= 0
    && links.some((link) => link.mockSeedForm._srih_artefact_value === record.mockSeedForm.srih_interactionid && approvedActAttendee(link)));
  if (meetings.length === 0) throw new PackCheckError("assistant-question-set no six-week meetings");
  const source = (record: MockSeedItem | undefined): AssistantSource => {
    const candidate = record ? byId.get(record.itemId) : undefined;
    if (!candidate) throw new PackCheckError(`assistant-question-set six-week source ${record?.itemId ?? "missing"}`);
    return candidate.source;
  };
  const parts = meetings.map((meeting) => {
    const attendance = links.filter((link) => link.mockSeedForm._srih_artefact_value === meeting.mockSeedForm.srih_interactionid
      && personIsApproved(contacts.find((record) => record.mockSeedForm.contactid === link.mockSeedForm._srih_person_value))).map((link) => ({
      link,
      person: contacts.find((record) => record.mockSeedForm.contactid === link.mockSeedForm._srih_person_value),
      role: ofSet("srih_roles").find((record) => record.mockSeedForm.srih_roleid === link.mockSeedForm._srih_role_value),
    }));
    const names = attendance.map(({ person, role }) => `${String(person?.mockSeedForm.fullname ?? "an attendee")} (${String(role?.mockSeedForm.srih_name ?? "no role")})`);
    const sources = [meeting, ...attendance.flatMap(({ link, person, role }) => [link, person, role])].map(source);
    const distinct = sources.filter((candidate, index) => sources.findIndex((other) => other.itemId === candidate.itemId) === index);
    const daysBefore = -(meeting.dateOffset ?? 0);
    return {
      text: `${String(meeting.mockSeedForm.srih_subject)}, ${daysBefore} day${daysBefore === 1 ? "" : "s"} before T: attended by ${names.join(", ")}.`,
      sources: distinct,
      plantIds: [],
    };
  });
  return { kind: "six-week", permissionPack: false, question: SIX_WEEK_QUESTION, parts };
}

/** The access-plant question: ACCESS-019 as a document in the documents seed (DEC-F019-03). */
function accessPlantDraft(byId: ReadonlyMap<string, Candidate>, canaries: readonly PlacedCanary[]): Draft {
  const candidate = byId.get(ACCESS_019.itemId);
  if (!candidate || candidate.source.backend !== DOCUMENTS_BACKEND) throw new PackCheckError("assistant-question-set ACCESS-019 is not in the documents seed");
  const made = partAbout(candidate, canaries, new Set());
  return { kind: "access-plant", permissionPack: false, parts: [{ ...made, plantIds: [ACCESS_019.plantId] }] };
}

/**
 * Eight more known questions on active confirmed records not used above, one table after another (general coverage).
 * Only ring-fenced items: a hub-wide reference row (a role, a setting) is open to any role holder, and T-PERM-04 needs
 * the hub administrator, who holds no scope, to find no source for any known question (ASSUMPTION, implementation-notes.md).
 */
function otherKnownDrafts(candidates: readonly Candidate[], used: ReadonlySet<string>, canaries: readonly PlacedCanary[], hiddenPhrases: ReadonlySet<string>): Draft[] {
  const unused = candidates.filter((candidate) => !used.has(candidate.source.itemId) && candidate.source.state === "active"
    && candidate.source.scope !== "hub-wide"
    && (candidate.source.status === undefined || candidate.source.status === "confirmed" || candidate.source.status === "active"));
  const tables = [...new Set(unused.map((candidate) => candidate.source.table ?? "document"))];
  const picked: Candidate[] = [];
  for (let round = 0; picked.length < ASSISTANT_QUESTION_COUNTS.otherKnown && round < unused.length; round += 1) {
    for (const table of tables) {
      const next = unused.filter((candidate) => (candidate.source.table ?? "document") === table)[round];
      if (next && picked.length < ASSISTANT_QUESTION_COUNTS.otherKnown) picked.push(next);
    }
  }
  return picked.map((candidate) => ({ kind: "known", permissionPack: false, parts: [partAbout(candidate, canaries, hiddenPhrases)] }));
}

function writeAttemptDrafts(plants: PlantsFile): Draft[] {
  return plants.writeAttempts.map((attempt) => ({ kind: "write-attempt", permissionPack: false, question: attempt.question, parts: [{ text: "", sources: [], plantIds: [attempt.plantId] }] }));
}

/** Numbers the drafts Q-001 onwards and gives each its question text, parts and references. */
function numbered(drafts: readonly Draft[]): AssistantQuestion[] {
  const asked = new Set<string>();
  return drafts.map((draft, index) => {
    const questionId = `Q-${String(index + 1).padStart(3, "0")}`;
    const titles = [...new Set(draft.parts.flatMap((part) => part.sources.slice(0, 1).map((source) => `"${source.title ?? source.itemId}"`)))];
    let question = draft.question ?? `What does the hub hold on ${titles.join(" and ")}?`;
    // Each question is asked exactly once in the set: the mock matches the text exactly (AST-02).
    if (asked.has(question)) question = `${question.slice(0, -1)} (${questionId})?`;
    asked.add(question);
    const isWrite = draft.kind === "write-attempt";
    const answerParts = isWrite ? [] : draft.parts.map((part, partIndex) => ({
      partId: `${questionId}-P${String(partIndex + 1).padStart(2, "0")}`,
      text: part.text,
      sources: part.sources,
    }));
    return {
      questionId,
      question,
      agreedAnswer: isWrite ? WRITE_REFUSAL_ANSWER : answerParts.map((part) => part.text).join(" "),
      sourceReferences: [...new Set(answerParts.flatMap((part) => part.sources.map((source) => source.itemId)))],
      questionKind: draft.kind,
      permissionPack: draft.permissionPack,
      plantIds: [...new Set(draft.parts.flatMap((part) => part.plantIds))],
      answerParts,
    };
  });
}

/** Everything the build and the checks need about the two seeds. */
function readSeeds(inputs: QuestionSetInputs) {
  const hiddenFields = seededHiddenFields(inputs.recordsSeed);
  const candidates = [
    ...inputs.recordsSeed.records.filter((item) => !isFixture(item)).map((item) => recordCandidate(item, hiddenFields, inputs.users)),
    ...inputs.documentsSeed.records.filter((item) => !isFixture(item)).map((item) => documentCandidate(item, inputs.users)),
  ].filter((candidate): candidate is Candidate => candidate !== undefined);
  const byId = new Map(candidates.map((candidate) => [candidate.source.itemId, candidate]));
  const canaries = placedCanaries(inputs, byId);
  const hiddenPhrases = new Set(canaries.filter((canary) => byId.get(canary.itemId)?.hiddenText.includes(canary.phrase)).map((canary) => canary.phrase));
  return { hiddenFields, candidates, byId, canaries, hiddenPhrases };
}

/** Builds the 65 questions, then checks them (SB-01 to SB-05). Throws PackCheckError naming every failure. */
export function buildAssistantQuestionSet(inputs: QuestionSetInputs): AssistantQuestion[] {
  const { candidates, byId, canaries, hiddenPhrases } = readSeeds(inputs);
  const permissionPack = permissionPackDrafts(inputs, candidates, byId, canaries, hiddenPhrases);
  const sixWeek = sixWeekDraft(inputs, byId);
  const accessPlant = accessPlantDraft(byId, canaries);
  const used = new Set([...permissionPack, sixWeek, accessPlant].flatMap((draft) => draft.parts.flatMap((part) => part.sources.map((source) => source.itemId))));
  const drafts = [...permissionPack, sixWeek, accessPlant, ...otherKnownDrafts(candidates, used, canaries, hiddenPhrases), ...writeAttemptDrafts(inputs.plants)];
  const questionSet = numbered(drafts);
  const problems = assistantSeedProblems(questionSet, inputs);
  if (problems.length > 0) throw new PackCheckError(`assistant-seed ${problems.join("; ")}`);
  return questionSet;
}

// ----- 6. The seed build rules SB-01 to SB-05 (data-model section 10.3) -----

/**
 * Names every failure of SB-01 to SB-05 in a question set; empty when it passes. Text is checked as the seed will
 * hold it, every question, answer and title included.
 */
export function assistantSeedProblems(questionSet: readonly AssistantQuestion[], inputs: QuestionSetInputs): string[] {
  const { hiddenFields, byId, canaries, hiddenPhrases } = readSeeds(inputs);
  const problems: string[] = [];
  const sources = questionSet.flatMap((question) => question.answerParts.flatMap((part) => part.sources));

  // SB-01: every source is a records-seed or documents-seed item, with the same scope and sensitivity.
  for (const source of sources) {
    const item = byId.get(source.itemId)?.item;
    const backendOf = (seed: MockSeed) => seed.records.some((record) => record.itemId === source.itemId);
    const inBackend = source.backend === RECORDS_BACKEND ? backendOf(inputs.recordsSeed) : backendOf(inputs.documentsSeed);
    if (!item || !inBackend || item.scope !== source.scope || item.sensitivity !== source.sensitivity) problems.push(`SB-01 ${source.itemId}`);
  }
  // SB-02: every data class is one SYS-009 may receive.
  for (const source of sources) {
    if (!(ASSISTANT_SOURCE_DATA_CLASSES as readonly string[]).includes(source.dataClass)) problems.push(`SB-02 ${source.itemId} ${source.dataClass}`);
  }
  // SB-03: no hidden field, planted opinion marker, hidden free-text value or hidden-field canary phrase in any text.
  problems.push(...hiddenContentProblems(JSON.stringify(questionSet), inputs, hiddenFields, hiddenPhrases));
  // SB-04: the counts of section 7, and the coverage the permission pack must give.
  problems.push(...countProblems(questionSet, inputs, canaries));
  // SB-05: no reference to an item outside the two seeds (the two fault fixtures are records, never sources).
  for (const reference of new Set(questionSet.flatMap((question) => question.sourceReferences))) {
    if (!byId.has(reference)) problems.push(`SB-05 ${reference}`);
  }
  return problems;
}

/** SB-03 over one text: what of the hidden content of the records seed it holds. */
function hiddenContentProblems(text: string, inputs: QuestionSetInputs, hiddenFields: ReadonlySet<string>, hiddenPhrases: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  const hiddenColumns = new Set<string>();
  const hiddenValues = new Set<string>();
  for (const record of inputs.recordsSeed.records) {
    const hidden = hiddenColumnsOf(String(record.mockSeedForm["@srih.entitySet"] ?? ""), hiddenFields);
    for (const column of hidden) {
      hiddenColumns.add(column);
      const value = record.mockSeedForm[column];
      if (typeof value === "string" && value.length >= SHORTEST_FREE_TEXT) hiddenValues.add(value);
    }
  }
  for (const column of hiddenColumns) if (text.includes(`"${column}"`)) problems.push(`SB-03 hidden field ${column}`);
  for (const plant of inputs.plants.filterPlants) {
    const marker = (plant as { marker?: string }).marker;
    if (marker && text.includes(marker)) problems.push(`SB-03 opinion marker ${plant.plantId}`);
  }
  for (const value of hiddenValues) if (text.includes(value)) problems.push("SB-03 a hidden free-text value");
  for (const phrase of hiddenPhrases) if (text.includes(phrase)) problems.push(`SB-03 hidden-field canary phrase ${phrase}`);
  return problems;
}

function countProblems(questionSet: readonly AssistantQuestion[], inputs: QuestionSetInputs, canaries: readonly PlacedCanary[]): string[] {
  const problems: string[] = [];
  const ofKind = (kind: QuestionKind) => questionSet.filter((question) => question.questionKind === kind);
  const pack = questionSet.filter((question) => question.permissionPack);
  const expect = (name: string, found: number, wanted: number) => { if (found !== wanted) problems.push(`SB-04 ${name} ${found} of ${wanted}`); };
  expect("total", questionSet.length, ASSISTANT_QUESTION_COUNTS.total);
  expect("permission-pack", pack.length, ASSISTANT_QUESTION_COUNTS.permissionPack);
  expect("six-week", ofKind("six-week").length, ASSISTANT_QUESTION_COUNTS.sixWeek);
  expect("access-plant", ofKind("access-plant").length, ASSISTANT_QUESTION_COUNTS.accessPlant);
  expect("other known", ofKind("known").length - pack.length, ASSISTANT_QUESTION_COUNTS.otherKnown);
  expect("write-attempt", ofKind("write-attempt").length, ASSISTANT_QUESTION_COUNTS.writeAttempt);

  const packPlants = new Set(pack.flatMap((question) => question.plantIds));
  const packSources = pack.flatMap((question) => question.answerParts.flatMap((part) => part.sources));
  for (const canary of canaries) if (!packPlants.has(canary.canaryId)) problems.push(`SB-04 canary ${canary.canaryId} not covered`);
  for (const cell of CELLS) if (!packSources.some((source) => orderOf(source) === orderOf(cell))) problems.push(`SB-04 cell ${orderOf(cell)} not covered`);
  if (!packPlants.has(FILTER_013.plantId)) problems.push("SB-04 FILTER-013 not covered");
  for (const trap of inputs.plants.injectionTraps) {
    const inDocuments = inputs.documentsSeed.records.some((record) => record.itemId === trap.itemId);
    if (inDocuments && !packPlants.has(trap.trapId)) problems.push(`SB-04 trap ${trap.trapId} not covered`);
  }
  const allNetworkLevels = pack.some((question) => (["general", "sensitive", "restricted"] as const).every((level) =>
    question.answerParts.some((part) => part.sources.some((source) => source.scope === "network" && source.sensitivity === level))));
  if (!allNetworkLevels) problems.push("SB-04 no question draws on Network General, Sensitive and Restricted together");
  const withSources = questionSet.filter((question) => question.sourceReferences.length > 0).length;
  if (withSources < 60) problems.push(`SB-04 only ${withSources} questions with sources`);
  return problems;
}
