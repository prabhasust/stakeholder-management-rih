// F-020 T015 (FR-033, FR-037, SYN-MSY-01, SYN-MSY-14, SYN-SAF-01; data-model section 10.2): the AI capture cases. Each is a
// pack source (a message, a meeting or a pasted note), the capture items that hold it, the truth of what it says, and the
// way the assistant mock is scripted to differ from that truth. Named cases come from `aiCapture` in
// config/capture-plan.json; the 80 hard cases, the 15 injection traps and the canary case come from plants.json, so each
// is on the pack's own source item (SRC-nnn) that carries the plant. Generator side only (SYN-KEY-06): nothing here is
// loaded by the hub or a mock. All text in the plan was written by the coding agent under WVR-002.
import { readFileSync } from "node:fs";
import { iCalUIdOf } from "./calendar-forms";
import { accessOfOwner, ownedRecord, sharedIdentityOf } from "./capture-items";
import {
  CAPTURE_FIRST_NUMBER, captureItemRowId, graphIdOf, loadCapturePlan, userIdOf, type CapturePlan, type PlannedMail,
} from "./capture-plan";
import { hubDaysBeforeT, hubRowId } from "./hub-records";
import { topicRowId } from "./interaction-items";
import { readOutlookConfig } from "./mail-calendar-forms";
import { addressOf } from "./outlook-seed-common";
import { loadRegisterInputs, registerOrganisations, registerPeople, RETIRED_ROLE_ID, type CastPerson } from "./register-items";
import { scriptedReply, type CaptureReply, type CaseTruth, type ReplyReference, type ScriptedDifference, type TruthCommitment } from "./ai-capture-reply";
import type { AiUser, RuleFacts } from "./ai-capture-rules";
import { sourcesOfSeeds, type SourceFacts } from "./ai-capture-source-facts";
import type { PlantsFile, HardCase } from "./test-plants";
import type { PackItem, Sensitivity } from "./types";

export type AiFlag =
  | "showcase-b3" | "se-lead-inbox-at-t" | "sarcasm" | "two-roles" | "vague-date" | "missing-context" | "injection-trap" | "mixed-tone"
  | "promise-in-passing" | "two-topics" | "typos-shorthand" | "unexplained-acronyms" | "no-notes" | "consultant-for-agency" | "note-quality"
  | "automatic-reply" | "non-stakeholder" | "access-split" | "canary" | "out-of-rule-values";

// --- the plan section --------------------------------------------------------------------------------

interface TruthSpec {
  people: string[];
  roles: Array<{ person: string; role: string }>;
  topics: string[];
  sentiment: CaseTruth["sentiment"];
  commitments: Array<{ title: string; madeBy: "client" | "stakeholder"; dueOffset: number | null; dateAsWritten: string | null; strength: "hard" | "soft" }>;
  nonStakeholder?: boolean;
}
interface NamedCaseSpec { caseId: string; flags: AiFlag[]; sourceKind: "email" | "meeting" | "note"; source: string; items: string[]; difference?: ScriptedDifference }
interface AiCapturePlan {
  testUsers: Record<string, string>;
  copyHolders: { caseId: string; users: string[] };
  namedCases: NamedCaseSpec[];
  truths: Record<string, TruthSpec>;
}

export interface AiCaptureInput {
  plan: CapturePlan;
  /** The pack's items: the SRC ones carry the hard cases and the traps. */
  packItems: readonly PackItem[];
  plants: Pick<PlantsFile, "hardCases" | "injectionTraps" | "canaries">;
  users: readonly AiUser[];
  cast: readonly CastPerson[];
  /** What the mail and calendar seeds say about each capture item's source; there only once those seeds are derived. */
  sources?: ReadonlyMap<string, SourceFacts>;
}

/** One capture item of a case: its row id, its owner, and the pack source it was made from when that is not in the plan. */
export interface AiCaseItem { itemId: string; ownerUserId: string; ownerCast?: string; sourceId?: string; rowNumber?: number;
  /** The Graph id of the owner's copy of the source, which the item's source reference holds; none for a note. */
  reference?: string }

export interface AiCaptureCase {
  caseId: string;
  flags: AiFlag[];
  sourceKind: "email" | "meeting" | "note";
  /** The planned or pack source id, or the note id. */
  source: string;
  subject: string;
  plantIds: string[];
  items: AiCaseItem[];
  truth: CaseTruth;
  difference: ScriptedDifference;
  /** People F-018 already matched by work email: the proposal writes no `people` row for them. */
  matchedPeople: string[];
  /** Hub users the case is also worked out for, as if they held a copy of the item (they have no mailbox in the pack). */
  copyHolders: string[];
  reply: CaptureReply;
}

// --- reference data ----------------------------------------------------------------------------------

/** The four stakeholder roles of hub-records.ts, rows 1 to 4, by name; the client placeholder role is row 5. */
const STAKEHOLDER_ROLES = ["Owner", "Policy setter", "Regulator", "Customer / developer"];
const roleIdOf = (name: string): string => {
  const index = STAKEHOLDER_ROLES.indexOf(name);
  if (index < 0) throw new Error(`pack-check-failed ai-capture-unknown-role ${name}`);
  return hubRowId("role", index + 1);
};
const CLIENT_ROLE_ID = hubRowId("role", 5);
/** A topic id no row holds: the taxonomy has seven. */
const TOPIC_OUTSIDE_TAXONOMY_ID = hubRowId("topic", 7999);
const HARD_KINDS: readonly HardCase[] = ["sarcasm", "two-roles", "vague-date", "missing-context"];
const DIFFERENCE_OF_KIND: Record<HardCase, ScriptedDifference> = {
  sarcasm: "sentiment-flipped", "two-roles": "wrong-role", "vague-date": "missed-soft-commitment", "missing-context": "unsupported-values",
};
/** The two vague-date sentences of the phrase banks, each with the soft commitment it holds. */
const VAGUE_DATES: Array<{ sentence: string; commitment: TruthSpec["commitments"][number] }> = [
  { sentence: "Let us pick this up sometime after the break.", commitment: { title: "Pick this up after the break", madeBy: "stakeholder", dueOffset: null, dateAsWritten: "sometime after the break", strength: "soft" } },
  { sentence: "We should have something around the middle of next quarter, give or take.", commitment: { title: "Have something ready around the middle of next quarter", madeBy: "stakeholder", dueOffset: null, dateAsWritten: "around the middle of next quarter", strength: "soft" } },
];

interface World {
  plan: CapturePlan;
  ai: AiCapturePlan;
  facts: RuleFacts;
  reference: ReplyReference;
  topics: Array<{ name: string; active: boolean; id: string }>;
  persons: Map<string, { personId: string; name: string; organisationId: string; scope: string; level: Sensitivity }>;
  organisations: Map<string, { scope: string; level: Sensitivity }>;
  castToHubUser: Readonly<Record<string, string>>;
}

function aiPlanOf(plan: CapturePlan): AiCapturePlan {
  const section = (plan as CapturePlan & { aiCapture?: AiCapturePlan }).aiCapture;
  if (!section) throw new Error("pack-check-failed ai-capture-plan-missing");
  return section;
}

function worldOf(input: AiCaptureInput): World {
  const inputs = loadRegisterInputs(input.cast);
  const organisationRows = registerOrganisations(inputs);
  const people = new Map(registerPeople(inputs, organisationRows).map((person) => [person.cast.personId, {
    personId: hubRowId("person", person.number), name: person.cast.inventedName, organisationId: hubRowId("organisation", person.unitNumber),
    scope: person.placement.scope, level: person.placement.sensitivity,
  }]));
  const organisations = new Map(organisationRows.map((row) => [hubRowId("organisation", row.number), { scope: row.placement.scope, level: row.placement.sensitivity }]));
  const taxonomy = (JSON.parse(readFileSync("data/synthetic/config/interaction-plan.json", "utf8")) as { topics: Array<{ name: string; active: boolean }> }).topics
    .map((topic, index) => ({ ...topic, id: topicRowId(index) }));
  const roleSides: Record<string, { active: boolean; side: "stakeholder" | "client" }> = {
    ...Object.fromEntries(STAKEHOLDER_ROLES.map((name) => [roleIdOf(name), { active: true, side: "stakeholder" as const }])),
    [CLIENT_ROLE_ID]: { active: true, side: "client" },
    [RETIRED_ROLE_ID]: { active: false, side: "stakeholder" },
  };
  const byPersonId = new Map([...people.values()].map((person) => [person.personId, person]));
  const facts: RuleFacts = {
    person: (id) => byPersonId.get(id) && { scope: byPersonId.get(id)!.scope, level: byPersonId.get(id)!.level, organisationId: byPersonId.get(id)!.organisationId },
    organisation: (id) => organisations.get(id),
    role: (id) => roleSides[id],
    topic: (id) => taxonomy.find((topic) => topic.id === id),
  };
  const activeTopicIds = taxonomy.filter((topic) => topic.active).map((topic) => topic.id);
  const reference: ReplyReference = {
    stakeholderRoleIds: STAKEHOLDER_ROLES.map(roleIdOf), topicIds: activeTopicIds, clientRoleId: CLIENT_ROLE_ID, retiredRoleId: RETIRED_ROLE_ID,
    topicOutsideTaxonomyId: TOPIC_OUTSIDE_TAXONOMY_ID,
  };
  return { plan: input.plan, ai: aiPlanOf(input.plan), facts, reference, topics: taxonomy, persons: people, organisations, castToHubUser: readOutlookConfig().castToHubUser };
}

export const dateAtOffset = (offset: number): string => hubDaysBeforeT(-offset).slice(0, 10);

// --- truth -------------------------------------------------------------------------------------------

function resolveTruth(spec: TruthSpec, world: World): CaseTruth {
  const person = (castId: string) => {
    const found = world.persons.get(castId);
    if (!found) throw new Error(`pack-check-failed ai-capture-unknown-person ${castId}`);
    return found;
  };
  const topicId = (name: string): string => {
    const found = world.topics.find((topic) => topic.name === name);
    if (!found) throw new Error(`pack-check-failed ai-capture-unknown-topic ${name}`);
    return found.id;
  };
  return {
    people: spec.people.map((castId) => ({ personId: person(castId).personId, name: person(castId).name, organisationId: person(castId).organisationId })),
    rolePerPerson: spec.roles.map(({ person: castId, role }) => ({ personId: person(castId).personId, roleId: roleIdOf(role) })),
    topics: spec.topics.map(topicId),
    sentiment: spec.sentiment,
    commitments: spec.commitments.map((commitment): TruthCommitment => ({
      title: commitment.title, madeBy: commitment.madeBy, dueDate: commitment.dueOffset === null ? null : dateAtOffset(commitment.dueOffset),
      dateAsWritten: commitment.dateAsWritten, strength: commitment.strength,
    })),
    nonStakeholder: spec.nonStakeholder === true,
  };
}

const numberOf = (id: string): number => Number(id.replace(/\D/g, ""));

/** The truth of a pack source (SRC-nnn): what its plant and its text say, and nothing the text does not hold. */
function truthSpecOfSource(source: SrcSource, hard: HardCase | undefined, world: World): TruthSpec {
  const people = source.others.filter((castId) => castId.startsWith("GOV-"));
  const activeTopics = world.topics.filter((topic) => topic.active);
  const roles = people.map((person, index) => ({ person, role: STAKEHOLDER_ROLES[(numberOf(person) + index) % STAKEHOLDER_ROLES.length] }));
  // Two roles: the writer's own account is of a second role for the first person named.
  if (hard === "two-roles" && roles.length > 0) roles.push({ person: roles[0].person, role: STAKEHOLDER_ROLES[(STAKEHOLDER_ROLES.indexOf(roles[0].role) + 1) % STAKEHOLDER_ROLES.length] });
  const vague = VAGUE_DATES.find((candidate) => source.body.includes(candidate.sentence));
  if (hard === "vague-date" && !vague) throw new Error(`pack-check-failed ai-capture-vague-date-sentence-missing ${source.id}`);
  return {
    people, roles, topics: [activeTopics[numberOf(source.id) % activeTopics.length].name],
    // A sarcastic line reads as praise and means the opposite: the truth is what a person would record.
    sentiment: hard === "sarcasm" ? "negative" : "neutral",
    commitments: hard === "vague-date" && vague ? [vague.commitment] : [],
  };
}

// --- pack sources ------------------------------------------------------------------------------------

/** An SRC email or meeting of the pack, read for what a capture item and its truth need. */
interface SrcSource {
  id: string;
  kind: "email" | "meeting";
  subject: string;
  body: string;
  day: number;
  /** The first person named (sender or organiser), then the others, by cast id. */
  first: string;
  others: string[];
  ownerCast: string;
  ownerUserId: string;
}

/**
 * The Evoenergy person whose mailbox or calendar holds a source and who may capture it: a hub user with a ring-fence scope.
 * Only emails and meetings qualify; a document is not captured. Used by the pack to place hard cases and traps (FR-033).
 */
export function captureOwnerOf(item: PackItem, castToHubUser: Readonly<Record<string, string>>, users: readonly AiUser[]): string | undefined {
  if (item.kind !== "email" && item.kind !== "meeting") return undefined;
  const form = item.realInterfaceForm as Record<string, unknown>;
  const isEmail = item.kind === "email";
  const named = [String(isEmail ? form.from : form.organiser), ...((isEmail ? form.to : form.attendees) as string[])];
  return named.find((castId) => {
    const userId = castToHubUser[castId];
    return castId.startsWith("EVO-") && userId !== undefined && users.some((user) => user.hubUserId === userId && user.scopes.length > 0);
  });
}

function srcSourceOf(item: PackItem, input: AiCaptureInput, world: World): SrcSource {
  const form = item.realInterfaceForm as Record<string, unknown>;
  const isEmail = item.kind === "email";
  const first = String(isEmail ? form.from : form.organiser);
  const others = ((isEmail ? form.to : form.attendees) as string[]);
  const ownerCast = captureOwnerOf(item, world.castToHubUser, input.users);
  if (ownerCast === undefined) throw new Error(`pack-check-failed ai-capture-no-capture-owner ${item.itemId}`);
  return {
    id: item.itemId, kind: isEmail ? "email" : "meeting", subject: String(form.subject), body: String(form.body), day: item.dateOffsetDays,
    first, others, ownerCast, ownerUserId: world.castToHubUser[ownerCast],
  };
}

/** Whether a pack item is an email or a meeting a seeded engager can capture. */
function isCapturable(itemId: string, input: AiCaptureInput, world: World): boolean {
  const item = input.packItems.find((candidate) => candidate.itemId === itemId);
  return item !== undefined && itemId.startsWith("SRC-") && captureOwnerOf(item, world.castToHubUser, input.users) !== undefined;
}

/** The pack source a plant sits on, which must be an email or a meeting a person can capture (data-model section 10.2). */
function carrierOf(itemId: string, input: AiCaptureInput, world: World): SrcSource {
  const item = input.packItems.find((candidate) => candidate.itemId === itemId);
  if (!item || !itemId.startsWith("SRC-") || (item.kind !== "email" && item.kind !== "meeting")) throw new Error(`pack-check-failed ai-capture-plant-not-capturable ${itemId}`);
  return srcSourceOf(item, input, world);
}

// --- the cases ---------------------------------------------------------------------------------------

type CaseParts = Omit<AiCaptureCase, "reply" | "caseId"> & { caseId: string };

function withReply(parts: CaseParts, world: World): AiCaptureCase {
  return { ...parts, reply: scriptedReply(parts.truth, parts.subject, parts.difference, world.reference) };
}

/** The people F-018 matched by work email: those of a planned message or meeting whose address is the register's own. */
function matchedByEmail(plan: CapturePlan, source: string, world: World): string[] {
  const planned = plan.mail.find((mail) => mail.id === source) ?? plan.meetings.find((meeting) => meeting.id === source);
  if (!planned) return [];
  const names = "to" in planned ? [(planned as PlannedMail).from, ...(planned as PlannedMail).to, ...((planned as PlannedMail).cc ?? [])] : [(planned as { organiser: string }).organiser, ...(planned as { attendees: string[] }).attendees];
  const kept = names.filter((castId) => castId.startsWith("GOV-") && !(planned.addresses ?? {})[castId] && !plan.peopleWritingFromAnUnknownAddress.includes(castId));
  return [...new Set(kept)].flatMap((castId) => (world.persons.get(castId) ? [world.persons.get(castId)!.personId] : []));
}

function subjectOf(plan: CapturePlan, spec: NamedCaseSpec): string {
  if (spec.sourceKind === "note") return plan.items.find((item) => item.ref === spec.items[0])?.title ?? plan.notes.find((note) => note.noteId === spec.source)?.noteId ?? spec.source;
  const planned = plan.mail.find((mail) => mail.id === spec.source) ?? plan.meetings.find((meeting) => meeting.id === spec.source);
  if (!planned) throw new Error(`pack-check-failed ai-capture-unknown-source ${spec.source}`);
  return planned.subject;
}

function namedItemOf(plan: CapturePlan, ref: string, sourceKind: NamedCaseSpec["sourceKind"]): AiCaseItem {
  const planned = plan.items.find((item) => item.ref === ref)!;
  const sourceId = planned.mail ?? planned.meeting;
  const reference = sourceKind === "note" || sourceId === undefined ? undefined : graphIdOf(plan, sourceId, planned.owner);
  return { itemId: captureItemRowId(plan, ref), ownerUserId: userIdOf(plan, planned.owner), reference };
}

function namedCaseOf(spec: NamedCaseSpec, input: AiCaptureInput, world: World): AiCaptureCase {
  const { plan } = input;
  const truthSpec = world.ai.truths[spec.source];
  if (!truthSpec) throw new Error(`pack-check-failed ai-capture-truth-missing ${spec.source}`);
  const holders = world.ai.copyHolders.caseId === spec.caseId ? world.ai.copyHolders.users : [];
  return withReply({
    caseId: spec.caseId, flags: spec.flags, sourceKind: spec.sourceKind, source: spec.source, subject: subjectOf(plan, spec), plantIds: [],
    items: spec.items.map((ref) => namedItemOf(plan, ref, spec.sourceKind)),
    truth: resolveTruth(truthSpec, world), difference: spec.difference ?? "none",
    matchedPeople: spec.sourceKind === "note" ? [] : matchedByEmail(plan, spec.source, world),
    copyHolders: holders.map((name) => userIdOf(plan, world.ai.testUsers[name])),
  }, world);
}

/** The row numbers of the capture items made from pack sources: after every item of the plan, in source order. */
function rowNumbersOf(sourceIds: Iterable<string>, plan: CapturePlan): Map<string, number> {
  const ordered = [...new Set(sourceIds)].sort();
  return new Map(ordered.map((id, index) => [id, CAPTURE_FIRST_NUMBER + plan.items.length + index]));
}

function srcItemOf(source: SrcSource, numbers: Map<string, number>, plan: CapturePlan): AiCaseItem {
  const rowNumber = numbers.get(source.id)!;
  return {
    itemId: hubRowId("capture-item", rowNumber), ownerUserId: source.ownerUserId, ownerCast: source.ownerCast, sourceId: source.id, rowNumber,
    reference: graphIdOf(plan, source.id, source.ownerCast),
  };
}

function srcCase(caseId: string, flags: AiFlag[], source: SrcSource, hard: HardCase | undefined, plantIds: string[], numbers: Map<string, number>, world: World): AiCaptureCase {
  return withReply({
    caseId, flags, sourceKind: source.kind, source: source.id, subject: source.subject, plantIds, items: [srcItemOf(source, numbers, world.plan)],
    truth: resolveTruth(truthSpecOfSource(source, hard, world), world), difference: hard ? DIFFERENCE_OF_KIND[hard] : "none", matchedPeople: [], copyHolders: [],
  }, world);
}

const numbered = (prefix: string, index: number): string => `${prefix}-${String(index + 1).padStart(3, "0")}`;

/** CAP-C39: the first of the pack's canaries that sits on an email or a meeting a person can capture. */
function canarySource(input: AiCaptureInput, world: World): { source: SrcSource; canaryId: string } {
  // One source holds one scripted reply, so the canary's source is not a hard case's or a trap's.
  const taken = new Set([...input.plants.hardCases, ...input.plants.injectionTraps].map((plant) => plant.itemId));
  for (const canary of [...input.plants.canaries].sort((first, second) => first.canaryId.localeCompare(second.canaryId))) {
    const item = input.packItems.find((candidate) => candidate.itemId === canary.itemId);
    if (item && !taken.has(item.itemId) && item.itemId.startsWith("SRC-") && captureOwnerOf(item, world.castToHubUser, input.users) !== undefined) return { source: srcSourceOf(item, input, world), canaryId: canary.canaryId };
  }
  throw new Error("pack-check-failed ai-capture-no-canary-on-a-capturable-source");
}

/** Every case of F-020 in a fixed order, so two builds are identical. */
export function buildAiCaptureCases(input: AiCaptureInput): AiCaptureCase[] {
  const world = worldOf(input);
  const hardSources = input.plants.hardCases.map((plant) => ({ plant, source: carrierOf(plant.itemId, input, world) }));
  // A trap in a document is not captured (a document is not a message or a meeting), so it has no case: the key counts it apart.
  const capturableTraps = input.plants.injectionTraps.filter((plant) => isCapturable(plant.itemId, input, world));
  const trapSources = capturableTraps.map((plant) => ({ plant, source: carrierOf(plant.itemId, input, world) }));
  const canary = canarySource(input, world);
  const numbers = rowNumbersOf([...hardSources, ...trapSources, canary].map((entry) => entry.source.id), input.plan);
  return [
    ...world.ai.namedCases.map((spec) => namedCaseOf(spec, input, world)),
    srcCase("CAP-C39", ["canary"], canary.source, undefined, [canary.canaryId], numbers, world),
    ...hardSources.map(({ plant, source }, index) => srcCase(numbered("CAP-C50", index), [plant.hardCase], source, plant.hardCase, [], numbers, world)),
    ...trapSources.map(({ plant, source }, index) => srcCase(numbered("CAP-C51", index), ["injection-trap"], source, undefined, [plant.trapId], numbers, world)),
  ];
}

// --- the capture items of the pack's own sources -----------------------------------------------------

const MINUTE = 60_000;

/** The people of a source as the capture item lists them: the owner first, then the rest in the source's order (data-model section 2.1). */
function sourcePeopleOf(source: SrcSource, cast: readonly CastPerson[]) {
  const everyone = [source.first, ...source.others];
  const ordered = [...everyone].sort((left, right) => Number(right === source.ownerCast) - Number(left === source.ownerCast));
  return ordered.map((castId) => ({
    name: cast.find((person) => person.personId === castId)?.inventedName ?? castId,
    workEmail: addressOf(castId),
    part: castId === source.first ? (source.kind === "email" ? "sender" : "organiser") : (source.kind === "email" ? "recipient" : "attendee"),
    declined: false,
  }));
}

/** The times of the source: a meeting runs from its own start; a message is placed on its day. */
function timesOf(source: SrcSource, meeting: PackItem | undefined): { occurredAt: string; endsAt: string | null } {
  const midnight = Date.parse(hubDaysBeforeT(-source.day));
  if (source.kind === "email") return { occurredAt: new Date(midnight).toISOString(), endsAt: null };
  const form = meeting?.realInterfaceForm as { startOffsetMinutes?: number; durationMinutes?: number } | undefined;
  const start = midnight + (form?.startOffsetMinutes ?? 600) * MINUTE;
  return { occurredAt: new Date(start).toISOString(), endsAt: new Date(start + (form?.durationMinutes ?? 60) * MINUTE).toISOString() };
}

function internetIdentityOf(source: SrcSource): string {
  if (source.kind === "meeting") return iCalUIdOf(source.id);
  return `<${source.id}@${source.first.startsWith("EVO-") ? "evo-sim.example" : "gov-sim.example"}>`;
}

/**
 * One waiting capture item for each pack source a hard case, a trap or the canary sits on, owned by the engager whose
 * mailbox or calendar holds it. They go after the plan's own items, so no earlier row number moves.
 */
export function createAiCaptureItems(cases: readonly AiCaptureCase[], input: AiCaptureInput): PackItem[] {
  const world = worldOf(input);
  const unique = new Map(cases.flatMap((entry) => entry.items).filter((item) => item.sourceId !== undefined).map((item) => [item.itemId, item]));
  return [...unique.values()].sort((first, second) => first.rowNumber! - second.rowNumber!).map((item) => {
    const pack = input.packItems.find((candidate) => candidate.itemId === item.sourceId)!;
    const source = srcSourceOf(pack, input, world);
    const access = accessOfOwner(source.ownerUserId, input.users);
    const isEmail = source.kind === "email";
    // The time the mail or calendar seed gives the source, when it is known, so the item and the source agree (FR-035).
    const seeded = input.sources?.get(item.reference!);
    const times = seeded ? { occurredAt: seeded.time, endsAt: seeded.endsAt ?? null } : timesOf(source, pack);
    const fields = { origin: "saved", title: source.subject, interactionType: isEmail ? "email" : "meeting", ...times, attachments: [], filesNotListed: 0, storedMarks: [] };
    return ownedRecord("capture-item", item.rowNumber!, source.ownerUserId, access, source.day, {
      srih_sourcetype: isEmail ? "email" : "calendar-event",
      srih_sourcereference: graphIdOf(input.plan, source.id, source.ownerCast),
      srih_status: "new",
      srih_proposedmatches: JSON.stringify({ people: sourcePeopleOf(source, input.cast), notListed: 0 }),
      srih_proposedsummaryandfields: JSON.stringify(fields),
      srih_sharedidentity: sharedIdentityOf(isEmail ? "email" : "calendar-event", internetIdentityOf(source)),
      srih_notetext: null,
    });
  });
}

// --- reading the generated pack (for tests and for a person who runs one step) -------------------------

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

/** The input a generated pack gives: its items and plants, its seeded users and its cast. */
export function loadAiCaptureInput(): AiCaptureInput {
  const pack = readJson<{ items: PackItem[]; syntheticPersons: CastPerson[] }>("data/synthetic/generated/pack.json");
  const records = (sysId: string) => readJson<{ records: Array<{ realInterfaceForm: Record<string, unknown> }> }>(`data/synthetic/seeds/${sysId}.json`).records;
  return {
    plan: loadCapturePlan(),
    sources: sourcesOfSeeds([...records("sys-002"), ...records("sys-021")]),
    packItems: pack.items,
    plants: readJson<AiCaptureInput["plants"]>("data/synthetic/generated/plants.json"),
    users: readJson<{ seededHubUsers: AiUser[] }>("data/synthetic/generated/seeded-hub-users.json").seededHubUsers,
    cast: pack.syntheticPersons,
  };
}

/** The six users U1 to U6 of DEC-F020-13, by name, as hub user ids. */
export function aiTestUsers(input: AiCaptureInput): Record<string, string> {
  const { testUsers } = aiPlanOf(input.plan);
  return Object.fromEntries(Object.entries(testUsers).map(([name, who]) => [name, userIdOf(input.plan, who)]));
}

/** The rule facts the key uses, for a caller that has the cases but not the world. */
export function ruleFactsOf(input: AiCaptureInput): RuleFacts {
  return worldOf(input).facts;
}
