// The list of items F-037 puts in the pack and in the SYS-013 and SYS-023 seeds, worked out before any item is built
// (FR-024, FR-025, FR-027; data-model sections 2 and 4). The answer key (public-sources-answer-key.ts) and the items
// (public-sources-items.ts) are both made from this one list, so they cannot disagree.
import { workEmailOf, type OrganisationReference } from "./register-items";
import type { SeededHubUserEntry } from "./seeded-users";
import type { SyntheticPerson } from "./types";

export type ChangeKind = "role_change" | "move" | "departure" | "acting_start" | "acting_end" | "new_arrival";
export type FeedMode = "normal" | "person_not_in_hub" | "contradicts_confirmed_record";
export type ServedFrom = "seed" | "engine";
export type SubmissionStatus = "received" | "under_review" | "closed";

interface PlannedBase { itemId: string; offsetDays: number; servedFrom: ServedFrom }

export interface PlannedChange extends PlannedBase {
  kind: "directory-change";
  personId: string;
  personName: string;
  workEmail: string;
  organisationName: string;
  branch: string;
  positionTitle: string;
  acting: boolean;
  changeKind: ChangeKind;
  feedMode: FeedMode;
  /** True for a Local cast person, whom the records seed (SYS-006) also holds. */
  isInRecordsSeed: boolean;
}

export interface PlannedPolicyItem extends PlannedBase { kind: "policy-item"; title: string; organisationName: string }

export interface PlannedConsultation extends PlannedBase {
  kind: "consultation";
  title: string;
  organisationName: string;
  closesOffsetDays: number;
  questions: string[];
  paperTitle: string;
}

export interface PlannedSubmission extends PlannedBase {
  kind: "submission";
  consultationItemId: string;
  consultationTitle: string;
  text: string;
  lodgerId: string;
  /** Only a seeded submission has a receipt; an engine one gets its receipt when the step plays. */
  receipt?: { receiptId: string; status: SubmissionStatus };
}

export type PlannedItem = PlannedChange | PlannedPolicyItem | PlannedConsultation | PlannedSubmission;

export interface PublicSourcesTemplates {
  policyItemTitles: string[];
  consultationTitles: string[];
  questions: string[];
  paperTitles: string[];
  submissionTexts: string[];
}

/** A government person of F-043's simulation cast (not in the records seed). */
export interface SimulationOfficial { personId: string; inventedName: string; address: string }

export interface PublicSourcesInputs {
  cast: readonly SyntheticPerson[];
  organisations: readonly OrganisationReference[];
  officials: readonly SimulationOfficial[];
  users: readonly SeededHubUserEntry[];
  templates: PublicSourcesTemplates;
}

export interface PublicSourcesPlan { items: PlannedItem[]; dataStewardId: string }

// Offsets in whole days from T (data-model section 4).
const FIRST_ARRIVAL_OFFSET_DAYS = -400;
/** Arrivals are spread over 35 days, -400 to -366, so the directory does not all arrive on one day. */
const ARRIVAL_SPREAD_DAYS = 35;
const RECENT_ARRIVAL_OFFSET_DAYS = -20;
const SIMULATION_ARRIVAL_OFFSET_DAYS = -380;
const OPEN_CONSULTATION_ID = "PACK-ITEM-730001";

const fill = (template: string, organisationName: string): string => template.replace("{organisation}", organisationName);

/** What the plan needs to look up while it is built. */
interface Lookups {
  inputs: PublicSourcesInputs;
  organisationName: (organisationId: string) => string;
  person: (personId: string) => SyntheticPerson;
}

function lookupsOf(inputs: PublicSourcesInputs): Lookups {
  const organisationName = (organisationId: string): string => {
    const found = inputs.organisations.find((organisation) => organisation.organisationId === organisationId);
    if (!found) throw new Error(`public-sources-plan unknown organisation ${organisationId}`);
    return found.officialName;
  };
  const person = (personId: string): SyntheticPerson => {
    const found = inputs.cast.find((candidate) => candidate.personId === personId);
    if (!found) throw new Error(`public-sources-plan unknown cast person ${personId}`);
    return found;
  };
  return { inputs, organisationName, person };
}

/** A change for a Local cast person; `changes` overrides what the cast gives (title, branch, acting). */
function castChange(lookups: Lookups, itemId: string, personId: string, offsetDays: number, changeKind: ChangeKind, changes: Partial<PlannedChange> = {}): PlannedChange {
  const person = lookups.person(personId);
  return {
    kind: "directory-change", itemId, offsetDays, servedFrom: "seed", personId, personName: person.inventedName, workEmail: workEmailOf(person.inventedName),
    organisationName: lookups.organisationName(person.organisationId), branch: person.unit, positionTitle: person.position, acting: person.actingRole,
    changeKind, feedMode: "normal", isInRecordsSeed: true, ...changes,
  };
}

/** A change for a government official of F-043's simulation cast, who is in no records seed. */
function officialChange(lookups: Lookups, itemId: string, personId: string, offsetDays: number, changeKind: ChangeKind, changes: Partial<PlannedChange>): PlannedChange {
  const official = lookups.inputs.officials.find((candidate) => candidate.personId === personId);
  if (!official) throw new Error(`public-sources-plan unknown simulation official ${personId}`);
  return {
    kind: "directory-change", itemId, offsetDays, servedFrom: "seed", personId, personName: official.inventedName, workEmail: official.address,
    organisationName: lookups.organisationName("ORG-CED"), branch: "Planning Coordination Branch", positionTitle: "Director", acting: false,
    changeKind, feedMode: "normal", isInRecordsSeed: false, ...changes,
  };
}

/** The other branch of the person's organisation, for the `move` change. */
function otherBranchOf(lookups: Lookups, personId: string): string {
  const person = lookups.person(personId);
  const units = lookups.inputs.organisations.find((organisation) => organisation.organisationId === person.organisationId)?.inventedUnits ?? [];
  const other = units.find((unit) => unit !== person.unit);
  if (!other) throw new Error(`public-sources-plan no other branch for ${personId}`);
  return other;
}

const itemIdOf = (prefix: number, number: number): string => `PACK-ITEM-${prefix}${String(number).padStart(4, "0")}`;

/** Directory changes, 71nnnn: an arrival for every government cast person, then one of each other change and the engine's two. */
function planDirectory(lookups: Lookups): PlannedChange[] {
  const government = lookups.inputs.cast.filter((person) => person.personKind === "government").sort((first, second) => first.personId.localeCompare(second.personId));
  const arrivals = government.map((person, index) =>
    castChange(lookups, itemIdOf(71, index + 1), person.personId, FIRST_ARRIVAL_OFFSET_DAYS + (index % ARRIVAL_SPREAD_DAYS), "new_arrival"));
  const afterArrivals = arrivals.length;
  const acting = lookups.person("GOV-008");
  return [
    ...arrivals,
    officialChange(lookups, itemIdOf(71, afterArrivals + 1), "PERSON-004", SIMULATION_ARRIVAL_OFFSET_DAYS, "new_arrival", {}),
    castChange(lookups, itemIdOf(71, afterArrivals + 2), "GOV-040", RECENT_ARRIVAL_OFFSET_DAYS, "new_arrival"),
    castChange(lookups, itemIdOf(71, afterArrivals + 3), "GOV-001", -5, "role_change", { positionTitle: "Deputy Director-General" }),
    castChange(lookups, itemIdOf(71, afterArrivals + 4), "GOV-004", -30, "move", { branch: otherBranchOf(lookups, "GOV-004") }),
    castChange(lookups, itemIdOf(71, afterArrivals + 5), "GOV-006", -14, "departure", { positionTitle: "" }),
    castChange(lookups, itemIdOf(71, afterArrivals + 6), "GOV-008", -21, "acting_start", { positionTitle: `a/g ${acting.position}`, acting: true }),
    castChange(lookups, itemIdOf(71, afterArrivals + 7), "GOV-008", -7, "acting_end", { acting: false }),
    // DEC-F037-05: a person the hub does not hold, and a title that contradicts a verified record (PACK-PER-3005, offset -5).
    officialChange(lookups, itemIdOf(71, afterArrivals + 8), "PERSON-001", -3, "new_arrival", { feedMode: "person_not_in_hub", positionTitle: "Policy Adviser", branch: "Energy Policy Branch" }),
    castChange(lookups, itemIdOf(71, afterArrivals + 9), "GOV-005", -2, "role_change", { feedMode: "contradicts_confirmed_record", positionTitle: "Chief Policy Adviser" }),
    // Held back for the scenario engine: the role change and move of the simulation official `official.004@gov-sim.example`.
    officialChange(lookups, "PACK-ITEM-718001", "PERSON-004", 0, "role_change", { servedFrom: "engine", positionTitle: "Senior Director" }),
    officialChange(lookups, "PACK-ITEM-718002", "PERSON-004", 0, "move", { servedFrom: "engine", positionTitle: "Senior Director", branch: "Energy Policy Branch" }),
  ];
}

function planPolicyItems(lookups: Lookups): PlannedPolicyItem[] {
  const { policyItemTitles } = lookups.inputs.templates;
  const earlier = lookups.organisationName("ORG-CED");
  const later = lookups.organisationName("ORG-CMTEDD");
  return [
    { kind: "policy-item", itemId: "PACK-ITEM-720001", offsetDays: -60, servedFrom: "seed", title: fill(policyItemTitles[0], earlier), organisationName: earlier },
    { kind: "policy-item", itemId: "PACK-ITEM-720002", offsetDays: -20, servedFrom: "seed", title: fill(policyItemTitles[1], later), organisationName: later },
  ];
}

/** The B4 consultation (open at T), a closed one, and the one the `policy-publish` sample opens (held for the engine). */
function planConsultations(lookups: Lookups): PlannedConsultation[] {
  const { consultationTitles, questions, paperTitles } = lookups.inputs.templates;
  const consultation = (number: number, organisationId: string, offsetDays: number, closesOffsetDays: number, servedFrom: ServedFrom): PlannedConsultation => {
    const organisationName = lookups.organisationName(organisationId);
    return {
      kind: "consultation", itemId: itemIdOf(73, number), offsetDays, servedFrom, closesOffsetDays, organisationName,
      title: fill(consultationTitles[(number - 1) % consultationTitles.length], organisationName),
      questions: [questions[(number - 1) % questions.length], questions[number % questions.length]],
      paperTitle: paperTitles[(number - 1) % paperTitles.length],
    };
  };
  return [
    consultation(1, "ORG-CED", -243, 21, "seed"),
    consultation(2, "ORG-CMTEDD", -120, -30, "seed"),
    consultation(3, "ORG-ICRC", 0, 14, "engine"),
  ];
}

/** A made-up receipt number for a seeded submission: `RCPT-`, the six digits of its item id and `XX` (8 upper-case characters). */
const receiptIdOf = (itemId: string): string => `RCPT-${itemId.slice(-6)}XX`;

/** The users who lodge: seeded hub users whose only scope is Network and whose clearance is General, in identity-seed order. */
function lodgersOf(users: readonly SeededHubUserEntry[]): SeededHubUserEntry[] {
  return users.filter((user) => user.scopes.length === 1 && user.scopes[0] === "network" && user.clearance.network === "general");
}

function planSubmissions(lookups: Lookups, consultations: readonly PlannedConsultation[]): PlannedSubmission[] {
  const { submissionTexts } = lookups.inputs.templates;
  const [first, second] = lodgersOf(lookups.inputs.users);
  const against = consultations.find((consultation) => consultation.itemId === OPEN_CONSULTATION_ID) as PlannedConsultation;
  const submission = (number: number, offsetDays: number, lodgerId: string, status?: SubmissionStatus): PlannedSubmission => {
    const itemId = itemIdOf(74, number);
    return {
      kind: "submission", itemId, offsetDays, servedFrom: status ? "seed" : "engine", consultationItemId: against.itemId, consultationTitle: against.title,
      text: submissionTexts[(number - 1) % submissionTexts.length], lodgerId, ...(status ? { receipt: { receiptId: receiptIdOf(itemId), status } } : {}),
    };
  };
  return [submission(1, -10, first.hubUserId, "under_review"), submission(2, -2, second.hubUserId, "received"), submission(3, 0, first.hubUserId)];
}

/** Works out every item of the feature, in the order they take in the pack: directory, policy, consultations, submissions. */
export function planPublicSources(inputs: PublicSourcesInputs): PublicSourcesPlan {
  const lookups = lookupsOf(inputs);
  const consultations = planConsultations(lookups);
  const steward = inputs.users.find((user) => user.personaKey === "data-steward" && user.scopes.includes("network"));
  if (!steward) throw new Error("public-sources-plan no data steward in the Network scope");
  return {
    items: [...planDirectory(lookups), ...planPolicyItems(lookups), ...consultations, ...planSubmissions(lookups, consultations)],
    dataStewardId: steward.hubUserId,
  };
}
