// F-016 T012 (FR-030, FR-031, FR-033, FR-034): the interaction history's records for the records seed (SYS-006), made
// from data/synthetic/config/interaction-plan.json. Four parts:
//   1. a link row for each planned link of the pack's 150 interactions (500 planned, from the cast), and one internal
//      person on each confirmed interaction so every confirmed interaction meets FR-021;
//   2. the interactions of the FR-031 cases, with their links, topics, sources and removals;
//   3. the interaction topics and the setting that holds the interaction types;
//   4. the commitments that give the "upcoming" part of the timeline its order.
// Every person is a cast person or one of the two seeded internal people; every value is invented. The same inputs
// always give the same items. Earlier features' items are never changed: these are new rows with new numbers.
import { readFileSync } from "node:fs";
import {
  hubDaysBeforeT, hubRowId, makeHubRecordItem, packInteractionRowId, PLACEHOLDER_CLIENT_ROLE_ID, recordOwnerFor, recordOwnerOfBothScopes,
  referenceRowPlacement, type Placement, type RecordPerson,
} from "./hub-records";
import { loadRegisterInputs, registerPeople, resolveTestUser, RETIRED_ROLE_ID, type CastPerson, type RegisterInputs, type TestUserProfile } from "./register-items";
import { seededUsers } from "./seeded-users";
import type { PackItem, Sensitivity } from "./types";

// ---------------------------------------------------------------------------------------------
// The plan (data/synthetic/config/interaction-plan.json)

export type SourceType = "email" | "calendar-event" | "document";

export interface PlanPerson { person: string; role: string | null }
export interface PlanSource { sourceType: SourceType; state: "present" | "gone"; mailboxOf?: string; packItem?: string; link?: string }
export interface PlanInteraction {
  key: string;
  type: string;
  status: "confirmed" | "draft";
  owner: string;
  scope?: string;
  sensitivity?: Sensitivity;
  removal?: "soft-deleted" | "archived";
  when: { daysBeforeT: number; time: string };
  subject: string;
  summary: string;
  decisions?: string;
  outcomes?: string;
  notes?: string;
  stakeholderViews?: string;
  topics?: string[];
  people: PlanPerson[];
  source?: PlanSource;
}
export interface PlanType { code: string; name: string; internalOnly: boolean; active: boolean }
export interface PlanTopic { key: string; name: string; active: boolean }
export interface PlanCommitment { key: string; title: string; interaction: string; status: string; daysAfterT: number; owner: string }
export interface PlanWrite { operation: string; input: Record<string, unknown>; refusal?: { field: string; reason: string } }
export interface PlanCase {
  caseId: string;
  frItem: number;
  kind: string;
  testUsers: string[];
  interactions?: string[];
  drafts?: string[];
  timelines?: Array<{ person?: string; organisation?: string }>;
  filters?: boolean;
  masked?: string[];
  sources?: string[];
  writes?: string[];
  removals?: Array<{ interaction: string; action: string }>;
  /** A branch (organisation name) moved from under one organisation to another (FR-031 item 3). */
  move?: { branch: string; from: string; to: string };
}
export interface InteractionPlan {
  now: { dayOffset: number; time: string };
  linkPeople: { exactlyOne: string; none: string; mostLinked: string };
  types: PlanType[];
  topics: PlanTopic[];
  testUserProfiles: Record<string, TestUserProfile>;
  interactions: PlanInteraction[];
  commitments: PlanCommitment[];
  forms: Record<string, PlanWrite>;
  cases: PlanCase[];
}

/** What the generator knows about a pack interaction (an `INT-nnn` item) that a link row needs. */
export interface PackInteractionInput {
  itemId: string;
  scope: string;
  sensitivity: Sensitivity;
  dateOffsetDays: number;
  interactionType: string;
  links: Array<{ personId: string; role: string }>;
}

/** A record of the mail, calendar or documents seed that an interaction's source link can name. */
export interface SourceRecord { kind: SourceType; itemId: string; id: string; ownerUserId: string | null; scope: string; sensitivity: Sensitivity }

export interface InteractionInputs {
  plan: InteractionPlan;
  register: RegisterInputs;
  packInteractions: readonly PackInteractionInput[];
  sources: readonly SourceRecord[];
}

export const INTERACTION_PLAN_PATH = "data/synthetic/config/interaction-plan.json";
const GENERATED_PACK_PATH = "data/synthetic/generated/pack.json";
const SEED_PATHS = { email: "data/synthetic/seeds/sys-002.json", "calendar-event": "data/synthetic/seeds/sys-021.json", document: "data/synthetic/seeds/sys-004.json" } as const;

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

/** The pack's interactions, as the generator holds them or as the generated pack file does. */
export function packInteractionsOf(items: ReadonlyArray<Pick<PackItem, "itemId" | "kind" | "scope" | "sensitivity" | "dateOffsetDays" | "interaction">>): PackInteractionInput[] {
  return items.filter((item) => item.kind === "interaction" && item.interaction).map((item) => ({
    itemId: item.itemId, scope: item.scope, sensitivity: item.sensitivity, dateOffsetDays: item.dateOffsetDays,
    interactionType: item.interaction!.interactionType, links: item.interaction!.links.map((link) => ({ personId: link.personId, role: link.role })),
  }));
}

export interface SeededSourceRecord { itemId: string; ownerUserId?: string | null; scope: string; sensitivity: Sensitivity; driveId?: string | null; graphItemId?: string | null; realInterfaceForm: { id?: string } }

/** The records of the mail, calendar and documents seeds that an interaction can name as its source. */
export function sourceRecordsOf(seeds: Record<SourceType, ReadonlyArray<SeededSourceRecord>>): SourceRecord[] {
  return (["email", "calendar-event", "document"] as const).flatMap((kind) => seeds[kind]
    .filter((record) => !record.itemId.startsWith("FAULT-"))
    .map((record) => ({
      kind, itemId: record.itemId, ownerUserId: record.ownerUserId ?? null, scope: record.scope, sensitivity: record.sensitivity,
      id: kind === "document" ? `${record.driveId}/${record.graphItemId}` : String(record.realInterfaceForm.id),
    })));
}

/** The inputs from the files on disk: for a caller (a test) that does not pass what the generator has just built. */
export function loadInteractionInputs(overrides: Partial<InteractionInputs> = {}): InteractionInputs {
  const register = overrides.register ?? loadRegisterInputs();
  return {
    plan: overrides.plan ?? readJson<InteractionPlan>(INTERACTION_PLAN_PATH),
    register,
    packInteractions: overrides.packInteractions ?? packInteractionsOf(readJson<{ items: PackItem[] }>(GENERATED_PACK_PATH).items),
    sources: overrides.sources ?? sourceRecordsOf({
      email: readJson<{ records: SeededSourceRecord[] }>(SEED_PATHS.email).records,
      "calendar-event": readJson<{ records: SeededSourceRecord[] }>(SEED_PATHS["calendar-event"]).records,
      document: readJson<{ records: SeededSourceRecord[] }>(SEED_PATHS.document).records.filter((record) => typeof record.driveId === "string"),
    }),
  };
}

// ---------------------------------------------------------------------------------------------
// Numbers and fixed identifiers

/** Every row of this feature is numbered from 7001, clear of the earlier features' rows (F-014's are 3001 and up, F-050's 5001). */
const FIRST = 7001;
const REMOVED = 1;
// The four stakeholder roles of hub-records.ts, rows 1 to 4, by the name the pack and the plan give them.
const ROLE_NUMBER: Record<string, number> = {
  owner: 1, Owner: 1, "policy-setter": 2, "Policy setter": 2, regulator: 3, Regulator: 3, "customer-developer": 4, "Customer / developer": 4,
};
const INTERNAL_PERSON_NUMBER = { network: 7, "retail-facing": 8 } as const;
const RETIRED_ROLE_NAME = "Former Liaison";

/** The row id of the plan's nth interaction, topic, and the item id of the nth interaction (for the answer key). */
export const caseInteractionRowId = (index: number) => hubRowId("interaction", FIRST + index);
export const caseInteractionItemId = (index: number) => `PACK-INT-${FIRST + index}`;
export const topicRowId = (index: number) => hubRowId("topic", FIRST + index);
export const topicItemId = (index: number) => `PACK-TOP-${FIRST + index}`;
export const typesSettingItemId = () => `PACK-SET-${FIRST}`;
export const commitmentRowId = (index: number) => hubRowId("commitment", FIRST + index);

const isoDate = (daysBeforeT: number) => hubDaysBeforeT(daysBeforeT).slice(0, 10);
/** The instant of a day (days before T) and a UTC time of day, such as `01:00:00Z`. */
export const instantOf = (when: { daysBeforeT: number; time: string }) => `${isoDate(when.daysBeforeT)}T${when.time}`;

/**
 * An item's date offset from T. The pack contract holds an item's offset at 0 or below (local-pack.schema.json), so an
 * interaction or commitment dated after T has offset 0; the row's own date column holds the real date.
 */
const offsetOf = (daysBeforeT: number) => Math.min(0, -daysBeforeT);

/** The scope's record owner (hub-records.ts): a seeded engager who holds the scope cleared to restricted. */
function ownerOfScope(scope: string, people: readonly RecordPerson[]): RecordPerson {
  return scope === "network" || scope === "retail-facing" ? recordOwnerFor(scope, people) : recordOwnerOfBothScopes(people);
}

/** The id of the internal person who stands for the engager on an interaction of one scope. */
const internalPersonId = (scope: string) => hubRowId("person", scope === "retail-facing" ? INTERNAL_PERSON_NUMBER["retail-facing"] : INTERNAL_PERSON_NUMBER.network);

// ---------------------------------------------------------------------------------------------
// Items

export interface PlannedInteraction { index: number; plan: PlanInteraction; rowId: string; itemId: string; scope: string; sensitivity: Sensitivity; owner: RecordPerson }

/** The plan's interactions with their placement and owner worked out: the one place both the items and the key read. */
export function plannedInteractions(inputs: InteractionInputs, people: readonly RecordPerson[]): PlannedInteraction[] {
  return inputs.plan.interactions.map((plan, index) => ({
    index, plan, rowId: caseInteractionRowId(index), itemId: caseInteractionItemId(index),
    scope: plan.scope ?? "network", sensitivity: plan.sensitivity ?? "general", owner: resolveTestUser(plan.owner, people, inputs.plan),
  }));
}

/** The source link of an interaction: the id the mail, calendar or documents seed holds, or the planned id of a message that is gone. */
export function sourceLinkOf(source: PlanSource, planned: { scope: string; owner: RecordPerson }, inputs: InteractionInputs, people: readonly RecordPerson[]): string {
  if (source.state === "gone") return String(source.link);
  if (source.sourceType === "document") {
    const document = inputs.sources.find((record) => record.kind === "document" && record.itemId === source.packItem);
    if (!document) throw new Error(`interaction-plan-source-missing ${source.packItem}`);
    return document.id;
  }
  const mailbox = resolveTestUser(String(source.mailboxOf), people, inputs.plan);
  const record = inputs.sources
    .filter((candidate) => candidate.kind === source.sourceType && candidate.ownerUserId === mailbox.hubUserId && candidate.scope === planned.scope && candidate.sensitivity === "general" && candidate.itemId.startsWith("SRC-"))
    .sort((first, second) => first.itemId.localeCompare(second.itemId))[0];
  if (!record) throw new Error(`interaction-plan-no-${source.sourceType}-record-for ${source.mailboxOf}`);
  return record.id;
}

interface Built { items: PackItem[]; inventedTextItemIds: string[] }

function build(people: readonly RecordPerson[], inputs: InteractionInputs): Built {
  const { plan } = inputs;
  const items: PackItem[] = [];
  const inventedTextItemIds: string[] = [];
  const castRowId = new Map(registerPeople(inputs.register).map((person) => [person.cast.personId, hubRowId("person", person.number)]));
  const castOf = (personId: string): CastPerson | undefined => inputs.register.cast.find((person) => person.personId === personId);

  // 3. The interaction topics and the setting that holds the interaction types (a configuration row each, hub-wide).
  plan.topics.forEach((topic, index) => {
    const item = makeHubRecordItem("topic", FIRST + index, { srih_name: topic.name, srih_active: topic.active }, referenceRowPlacement(people, index + 1), "general");
    items.push(item);
    inventedTextItemIds.push(item.itemId);
  });
  const typesSetting = makeHubRecordItem("setting", FIRST, {
    srih_key: "interaction.types", srih_value: JSON.stringify(plan.types),
    srih_description: "The interaction types: each has a code, a name, whether it is internal only, and whether it is still offered (F-016 FR-005)",
  }, referenceRowPlacement(people, plan.topics.length + 1), "general");
  items.push(typesSetting);
  inventedTextItemIds.push(typesSetting.itemId);

  // Links are numbered in the order they are made, from 7001.
  let linkNumber = FIRST;
  const addLink = (interactionId: string, personId: string, roleId: string | null, placement: Placement, daysBeforeT: number) => {
    items.push(makeHubRecordItem("link", linkNumber, {
      _srih_person_value: personId, _srih_artefact_value: interactionId, srih_linktype: "attendee",
      ...(roleId === null ? {} : { _srih_role_value: roleId }), srih_rolesource: "user", srih_linkdate: isoDate(daysBeforeT),
    }, placement, "general"));
    linkNumber += 1;
  };
  // A link is held where its interaction is, at the interaction's level, so a user who may read the interaction reads
  // its links and the people who are hidden from that user are left off by the person's own row (FR-020).
  const placementOfLink = (scope: string, sensitivity: Sensitivity, daysBeforeT: number): Placement => ({
    scope, sensitivity, responsiblePersonId: ownerOfScope(scope, people).hubUserId, dateOffset: offsetOf(daysBeforeT),
  });

  // 1. The pack's 150 interactions: their planned links from the cast, and one internal person on each.
  const internalOnlyTypes = new Set(plan.types.filter((type) => type.internalOnly).map((type) => type.code));
  for (const interaction of inputs.packInteractions) {
    const daysBeforeT = -interaction.dateOffsetDays;
    const placement = placementOfLink(interaction.scope, interaction.sensitivity, daysBeforeT);
    const rowId = packInteractionRowId(interaction.itemId);
    // An internal-only type holds internal people only, so its planned external links are left out (FR-021).
    if (!internalOnlyTypes.has(interaction.interactionType)) {
      for (const link of interaction.links) {
        const personId = castRowId.get(link.personId);
        const roleNumber = ROLE_NUMBER[link.role];
        if (personId === undefined || roleNumber === undefined) throw new Error(`interaction-pack-link-unknown ${interaction.itemId} ${link.personId} ${link.role}`);
        addLink(rowId, personId, hubRowId("role", roleNumber), placement, daysBeforeT);
      }
    }
    addLink(rowId, internalPersonId(interaction.scope), PLACEHOLDER_CLIENT_ROLE_ID, placement, daysBeforeT);
  }
  // The register's confirmed interactions (F-014) have external people only; each gets its internal person.
  inputs.register.plan.interactions.forEach((interaction, index) => {
    if (interaction.status !== "confirmed") return;
    addLink(hubRowId("interaction", 3001 + index), internalPersonId(interaction.placement.scope), PLACEHOLDER_CLIENT_ROLE_ID,
      placementOfLink(interaction.placement.scope, interaction.placement.sensitivity, interaction.daysBeforeT), interaction.daysBeforeT);
  });

  // 2. The interactions of the FR-031 cases, each with its links, topics, source and removal.
  const topicIdOf = new Map(plan.topics.map((topic, index) => [topic.key, topicRowId(index)]));
  const plannedList = plannedInteractions(inputs, people);
  for (const planned of plannedList) {
    const { plan: entry, scope, sensitivity, owner } = planned;
    const type = plan.types.find((candidate) => candidate.code === entry.type);
    if (!type) throw new Error(`interaction-plan-unknown-type ${entry.key} ${entry.type}`);
    const topics = (entry.topics ?? []).map((key) => {
      const id = topicIdOf.get(key);
      if (!id) throw new Error(`interaction-plan-unknown-topic ${entry.key} ${key}`);
      return id;
    });
    const row = {
      srih_subject: entry.subject, srih_interactiontype: entry.type, srih_occurredat: instantOf(entry.when), srih_status: entry.status,
      srih_sourcetype: entry.source?.sourceType ?? "synthetic", ...(entry.source ? { srih_sourcelink: sourceLinkOf(entry.source, { scope, owner }, inputs, people) } : {}),
      srih_summary: entry.summary,
      ...(entry.decisions ? { srih_decisions: entry.decisions } : {}), ...(entry.outcomes ? { srih_outcomes: entry.outcomes } : {}),
      ...(entry.notes ? { srih_notes: entry.notes } : {}), ...(entry.stakeholderViews ? { srih_stakeholderviews: entry.stakeholderViews } : {}),
      ...(topics.length > 0 ? { "@srih.topics": topics } : {}), ...(entry.removal ? { srih_removal: entry.removal } : {}),
      _srih_responsibleperson_value: owner.hubUserId,
    };
    const item = makeHubRecordItem("interaction", FIRST + planned.index, row, { scope, sensitivity, responsiblePersonId: owner.hubUserId, dateOffset: offsetOf(entry.when.daysBeforeT) }, "sensitive");
    if (entry.removal) {
      item.mockSeedForm.statecode = REMOVED;
      item.realInterfaceForm.statecode = REMOVED;
    }
    items.push(item);
    inventedTextItemIds.push(item.itemId);
    const placement = placementOfLink(scope, sensitivity, entry.when.daysBeforeT);
    for (const attendee of entry.people) {
      const personId = attendee.person === "internal" ? internalPersonId(scope) : castRowId.get(attendee.person);
      if (personId === undefined || (attendee.person !== "internal" && castOf(attendee.person) === undefined)) throw new Error(`interaction-plan-unknown-person ${entry.key} ${attendee.person}`);
      const roleId = attendee.role === null ? null
        : attendee.person === "internal" ? PLACEHOLDER_CLIENT_ROLE_ID
          : attendee.role === RETIRED_ROLE_NAME ? retiredRoleId(inputs) : hubRowId("role", ROLE_NUMBER[attendee.role] ?? failUnknownRole(entry.key, attendee.role));
      addLink(planned.rowId, personId, roleId, placement, entry.when.daysBeforeT);
    }
  }

  // 4. The commitments that follow the plan's interactions: the upcoming ones the timeline puts in order.
  const plannedByKey = new Map(plannedList.map((planned) => [planned.plan.key, planned]));
  plan.commitments.forEach((commitment, index) => {
    const source = plannedByKey.get(commitment.interaction);
    if (!source) throw new Error(`interaction-plan-commitment-source ${commitment.key}`);
    const responsible = resolveTestUser(commitment.owner, people, plan);
    const item = makeHubRecordItem("commitment", FIRST + index, {
      srih_title: commitment.title, srih_madeby: "client", srih_description: `${commitment.title}.`, srih_status: commitment.status,
      srih_duedate: isoDate(-commitment.daysAfterT), _srih_sourceinteraction_value: source.rowId, _srih_responsibleperson_value: responsible.hubUserId,
    }, { scope: source.scope, sensitivity: source.sensitivity, responsiblePersonId: responsible.hubUserId, dateOffset: 0 }, "sensitive");
    items.push(item);
    inventedTextItemIds.push(item.itemId);
  });

  return { items, inventedTextItemIds };
}

function failUnknownRole(key: string, role: string): never {
  throw new Error(`interaction-plan-unknown-role ${key} ${role}`);
}

/** The register's retired role (F-014), which a link keeps after the role is retired. */
function retiredRoleId(inputs: InteractionInputs): string {
  if (inputs.register.plan.referenceValues.retiredRole.name !== RETIRED_ROLE_NAME) throw new Error("interaction-plan-retired-role-name");
  return RETIRED_ROLE_ID;
}

/**
 * Every item of this feature, in a fixed order. The generator passes the seeded users it has just derived and the
 * inputs it has just built; a test may pass the users alone.
 */
export function createInteractionItems(people: readonly RecordPerson[] = seededUsers(), inputs: InteractionInputs = loadInteractionInputs()): PackItem[] {
  return build(people, inputs).items;
}

/** The ids of the items whose text the coding agent wrote (WVR-002): the plan's interactions, topics, types and commitments. */
export function interactionInventedTextItemIds(people: readonly RecordPerson[] = seededUsers(), inputs: InteractionInputs = loadInteractionInputs()): string[] {
  return build(people, inputs).inventedTextItemIds;
}
