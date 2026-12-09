// Builds the interactions, links, commitments and source items of the Local pack (FR-001, FR-003).
// Every count comes from the generation plan, never from the table the reconciliation reads (ADR-F048-03).
// The role of a person is held on the link, never on the person (decision D2).
import { readFileSync } from "node:fs";
import { routeItem } from "./derive-seeds";
import type { SeedRouting } from "./derive-seeds";
import { createSeededRandom } from "./seeded-random";
import { addSimulatedMarking } from "./simulated-markings";
import type { InteractionType, LinkRole, PackItem, SyntheticPerson } from "./types";

export interface GenerationPlan {
  totals: { interactions: number; links: number; commitments: number; sourceItems: number };
  storyline: Record<string, number>;
  interactionType: Record<string, number>;
  sentiment: Record<string, number>;
  sensitivity: Record<string, number>;
  scope: Record<string, number>;
  linkRole: Record<string, number>;
  commitmentStatus: Record<string, number>;
  commitmentMadeBy: Record<string, number>;
  engagerInteractions: number[];
  peopleWithNoLink: number;
  heavilyLinkedPeople: number;
  halfYearWindows: number[];
  yearEndWindows: Array<{ fromOffset: number; toOffset: number }>;
  [key: string]: unknown;
}

export interface PhraseBanks {
  subjects: Record<string, string[]>;
  emailOpeners: string[];
  emailClosers: string[];
  meetingAgendaLines: string[];
  documentSummaryLines: string[];
  callNotes: string[];
  informalNotes: string[];
  hardCases: Record<string, string[]>;
  commitmentTexts: string[];
}

/** A pack check that failed; the message is the code printed by the generator. */
export class PackCheckError extends Error {
  public constructor(check: string) {
    super(`pack-check-failed ${check}`);
  }
}

export function loadGenerationPlan(path = "data/synthetic/config/local-generation-plan.json"): GenerationPlan {
  return JSON.parse(readFileSync(path, "utf8")) as GenerationPlan;
}

export function loadPhraseBanks(path = "data/synthetic/content/phrase-banks.json"): PhraseBanks {
  return JSON.parse(readFileSync(path, "utf8")) as PhraseBanks;
}

export interface BuildInteractionsInput {
  fixedSeed: string;
  plan: GenerationPlan;
  persons: readonly SyntheticPerson[];
  routing: SeedRouting;
  phrases: PhraseBanks;
}

type Random = () => number;
const BOTH_VIEWERS = ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"];
const SOURCE_KIND: Record<InteractionType, PackItem["kind"] | null> = { email: "email", meeting: "meeting", workshop: "meeting", briefing: "document", call: null, informal: null };
const WINDOW_START_OFFSETS = [0, -183, -365, -547];

/** Builds interaction, commitment and source items. Plants are added later by test-plants.ts. */
export function buildLocalInteractions(input: BuildInteractionsInput): PackItem[] {
  const { plan } = input;
  const random = createSeededRandom(input.fixedSeed, "LOCAL-INTERACTIONS");
  const count = plan.totals.interactions;

  const types = shuffled(expand(plan.interactionType), random) as InteractionType[];
  const storylines = shuffled(expand(plan.storyline), random);
  const sentiments = shuffled(expand(plan.sentiment), random);
  const offsets = shuffled(drawOffsets(plan, random), random);
  const { sensitivities, scopes } = assignSensitivityAndScope(types, plan, random);
  const engagers = engagerAssignments(input.persons, plan, random);
  const linkPeople = linkAssignments(input.persons, plan, random);

  const order = Array.from({ length: count }, (_, index) => index).sort((first, second) => offsets[first] - offsets[second] || first - second);
  const interactions: PackItem[] = [];
  const sourceItems: PackItem[] = [];
  order.forEach((index, position) => {
    const itemId = `INT-${String(position + 1).padStart(3, "0")}`;
    const kind = SOURCE_KIND[types[index]];
    const sourceItemId = kind ? `SRC-${String(sourceItems.length + 1).padStart(3, "0")}` : null;
    const subject = pick(input.phrases.subjects[storylines[index]], random);
    const links = linkPeople[index];
    const body = bodyFor(types[index], subject, input.phrases, random);
    const base = { scope: scopes[index], sensitivity: sensitivities[index], dateOffsetDays: offsets[index], permittedViewers: [...BOTH_VIEWERS], simulatedMarking: true as const, rebasingRuleId: "rebasing-t" };
    interactions.push(withRouting({
      ...base,
      itemId,
      kind: "interaction",
      sentiment: sentiments[index],
      dataClass: sensitivities[index] === "general" ? "opinion" : sensitivities[index],
      realInterfaceForm: marked("interaction", { title: subject, body, channel: types[index], from: engagers[index], participants: links.map((link) => link.personId) }),
      mockSeedForm: marked("interaction", { title: subject, body, channel: types[index], from: engagers[index], participants: links.map((link) => link.personId) }),
      interaction: { storyline: storylines[index] as "A", interactionType: types[index], engagerId: engagers[index], links, sourceItemId },
    } as PackItem, input.routing));
    if (kind && sourceItemId) {
      const form = sourceForm(kind, subject, body, engagers[index], links.map((link) => link.personId));
      sourceItems.push(withRouting({
        ...base,
        itemId: sourceItemId,
        kind,
        sentiment: null,
        dataClass: sensitivities[index] === "general" ? "general" : sensitivities[index],
        realInterfaceForm: marked(kind, form),
        mockSeedForm: marked(kind, form),
      } as PackItem, input.routing));
    }
  });
  return [...interactions, ...buildCommitments(interactions, input, random), ...sourceItems];
}

// --- shares -------------------------------------------------------------------------------------

function expand(counts: Record<string, number>): string[] {
  return Object.entries(counts).flatMap(([value, number]) => Array.from({ length: number }, () => value));
}

/** Fisher-Yates with the seeded stream, so the same seed gives the same order. */
function shuffled<T>(values: readonly T[], random: Random): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function pick<T>(values: readonly T[], random: Random): T {
  return values[Math.floor(random() * values.length)];
}

/** Restricted and retail-facing interactions all have a source item, so the canaries have enough places (research R5). */
function assignSensitivityAndScope(types: readonly InteractionType[], plan: GenerationPlan, random: Random) {
  const withSource = shuffled(types.map((type, index) => index).filter((index) => SOURCE_KIND[types[index]] !== null), random);
  const sensitivities: Array<PackItem["sensitivity"]> = [];
  const scopes: string[] = [];
  withSource.slice(0, plan.sensitivity.restricted).forEach((index) => { sensitivities[index] = "restricted"; });
  withSource.slice(plan.sensitivity.restricted, plan.sensitivity.restricted + plan.scope["retail-facing"]).forEach((index) => { scopes[index] = "retail-facing"; });
  const rest = shuffled(expand({ general: plan.sensitivity.general, sensitive: plan.sensitivity.sensitive }), random) as Array<PackItem["sensitivity"]>;
  types.forEach((_, index) => {
    sensitivities[index] ??= rest.shift() ?? "general";
    scopes[index] ??= "network";
  });
  return { sensitivities, scopes };
}

/** Offsets in each half-year window, kept out of the year-end windows where activity falls (SDS 7.2). */
function drawOffsets(plan: GenerationPlan, random: Random): number[] {
  const offsets: number[] = [];
  plan.halfYearWindows.forEach((windowCount, windowIndex) => {
    const newest = WINDOW_START_OFFSETS[windowIndex];
    const length = windowIndex === 3 ? 184 : 182;
    for (let drawn = 0; drawn < windowCount; drawn += 1) {
      let offset = newest - Math.floor(random() * length);
      while (plan.yearEndWindows.some((window) => offset >= window.fromOffset && offset <= window.toOffset)) offset = newest - Math.floor(random() * length);
      offsets.push(offset);
    }
  });
  return offsets;
}

/** The engager of each interaction: a few engagers do most of the work and two do almost none (SDS 9.3). */
function engagerAssignments(persons: readonly SyntheticPerson[], plan: GenerationPlan, random: Random): string[] {
  const engagers = persons.filter((person) => person.isEngager).map((person) => person.personId).sort();
  const counts = Object.fromEntries(engagers.map((id, index) => [id, plan.engagerInteractions[index]]));
  return shuffled(expand(counts), random);
}

/** Links for each interaction: 1 or more government people, heavy hitters more often, a few people never. */
function linkAssignments(persons: readonly SyntheticPerson[], plan: GenerationPlan, random: Random): Array<Array<{ personId: string; role: LinkRole }>> {
  const people = shuffled(persons.filter((person) => person.personKind === "government").map((person) => person.personId), random);
  const linkable = people.slice(plan.peopleWithNoLink);
  const weights = linkable.map((_, index) => (index < plan.heavilyLinkedPeople ? 6 : 1));
  const perInteraction = Array.from({ length: plan.totals.interactions }, () => Math.floor(plan.totals.links / plan.totals.interactions));
  shuffled(perInteraction.map((_, index) => index), random).slice(0, plan.totals.links - perInteraction.reduce((sum, value) => sum + value, 0)).forEach((index) => { perInteraction[index] += 1; });
  const roles = shuffled(expand(plan.linkRole), random) as LinkRole[];
  return perInteraction.map((linkCount) => pickDistinct(linkable, weights, linkCount, random).map((personId) => ({ personId, role: roles.shift() as LinkRole })));
}

function pickDistinct(people: readonly string[], weights: readonly number[], howMany: number, random: Random): string[] {
  const left = people.map((personId, index) => ({ personId, weight: weights[index] }));
  const chosen: string[] = [];
  while (chosen.length < howMany && left.length > 0) {
    let target = random() * left.reduce((sum, entry) => sum + entry.weight, 0);
    const position = left.findIndex((entry) => (target -= entry.weight) < 0);
    chosen.push(left.splice(position === -1 ? left.length - 1 : position, 1)[0].personId);
  }
  return chosen;
}

// --- text ---------------------------------------------------------------------------------------

function bodyFor(type: InteractionType, subject: string, phrases: PhraseBanks, random: Random): string {
  if (type === "email") return `${pick(phrases.emailOpeners, random)} ${subject}. ${pick(phrases.emailClosers, random)}`;
  if (type === "meeting" || type === "workshop") return `${subject}. Agenda: ${pick(phrases.meetingAgendaLines, random)}; ${pick(phrases.meetingAgendaLines, random)}.`;
  if (type === "briefing") return `${subject}. ${pick(phrases.documentSummaryLines, random)}`;
  if (type === "call") return `${subject}. ${pick(phrases.callNotes, random)}`;
  return `${subject}. ${pick(phrases.informalNotes, random)}`;
}

function sourceForm(kind: PackItem["kind"], subject: string, body: string, engagerId: string, participants: string[]): Record<string, unknown> {
  if (kind === "email") return { subject, from: engagerId, to: participants, body };
  if (kind === "meeting") return { subject, organiser: engagerId, attendees: participants, body };
  return { title: subject, author: engagerId, reviewers: participants, body };
}

function marked(kind: PackItem["kind"], form: Record<string, unknown>): Record<string, unknown> {
  return addSimulatedMarking(kind, form);
}

function withRouting(item: PackItem, routing: SeedRouting): PackItem {
  return { ...item, seedTargets: routeItem(item, routing) };
}

// --- commitments --------------------------------------------------------------------------------

/** 20 commitments, each made in a general, network interaction at least 30 days old so a due date after it can be before T. */
function buildCommitments(interactions: readonly PackItem[], input: BuildInteractionsInput, random: Random): PackItem[] {
  const { plan } = input;
  const candidates = shuffled(interactions.filter((item) => item.sensitivity === "general" && item.scope === "network" && item.dateOffsetDays <= -30), random);
  // The plan's two "past due" rows are stored Open (2) and In progress (1) with a due date before T: "overdue" is worked
  // out from that, never stored (F-021 CR-F021-10). They stay in the same slots as the old "overdue" row, so the random
  // draws and every other item are unchanged.
  const planned = shuffled(expand(plan.commitmentStatus), random) as PlannedStatus[];
  const madeBys = shuffled(expand(plan.commitmentMadeBy), random) as Array<"evoenergy" | "stakeholder">;
  return Array.from({ length: plan.totals.commitments }, (_, index) => {
    const interaction = candidates[index];
    if (!interaction?.interaction) throw new PackCheckError("commitment-interaction");
    const slot = planned[index];
    const status = slot === "open-past-due" ? "open" : slot === "in-progress-past-due" ? "in-progress" : slot;
    const pastDue = slot === "open-past-due" || slot === "in-progress-past-due";
    const owner = madeBys[index] === "evoenergy" ? interaction.interaction.engagerId : interaction.interaction.links[0].personId;
    const title = pick(input.phrases.commitmentTexts, random);
    const form = { title, owner, madeIn: interaction.itemId };
    return withRouting({
      itemId: `COM-${String(index + 1).padStart(3, "0")}`,
      kind: "commitment",
      scope: "network",
      sensitivity: "general",
      dateOffsetDays: interaction.dateOffsetDays,
      permittedViewers: [...BOTH_VIEWERS],
      simulatedMarking: true,
      rebasingRuleId: "rebasing-t",
      sentiment: null,
      dataClass: "general",
      realInterfaceForm: marked("commitment", form),
      mockSeedForm: marked("commitment", form),
      commitment: { interactionId: interaction.itemId, status, madeBy: madeBys[index], dueOffsetDays: dueOffset(status, pastDue, interaction.dateOffsetDays, random) },
    } as PackItem, input.routing);
  });
}

type PlannedStatus = "done" | "open" | "in-progress" | "open-past-due" | "in-progress-past-due";

/** Overdue means open and due before T (data-model section 1.4); a past-due commitment is due 1 to 20 days before T. */
function dueOffset(status: string, pastDue: boolean, madeOffset: number, random: Random): number {
  if (pastDue) return -1 - Math.floor(random() * 20);
  if (status === "done") return madeOffset + 7 + Math.floor(random() * 21);
  if (status === "open") return 7 + Math.floor(random() * 54);
  return 3 + Math.floor(random() * 40);
}

// --- integrity ----------------------------------------------------------------------------------

/** The integrity rules of data-model section 1.4, in order. Returns the name of every rule that fails. */
export function integrityFailures(items: readonly PackItem[], persons: readonly SyntheticPerson[]): string[] {
  const governmentIds = new Set(persons.filter((person) => person.personKind === "government").map((person) => person.personId));
  const engagerIds = new Set(persons.filter((person) => person.isEngager).map((person) => person.personId));
  const byId = new Map(items.map((item) => [item.itemId, item]));
  const interactions = items.filter((item) => item.kind === "interaction");
  const isSeeded = (target: string) => /^SYS-[0-9]{3}$/.test(target) && target !== "SYS-011" && target !== "SYS-012";
  const hasWrongSourceKind = (item: PackItem): boolean => {
    const expectedKind = SOURCE_KIND[item.interaction?.interactionType as InteractionType];
    const sourceItemId = item.interaction?.sourceItemId ?? null;
    return sourceItemId === null ? expectedKind !== null : byId.get(sourceItemId)?.kind !== expectedKind;
  };
  const rules: Array<[string, boolean]> = [
    ["link-person", interactions.some((item) => item.interaction?.links.some((link) => !governmentIds.has(link.personId)))],
    ["engager", interactions.some((item) => !engagerIds.has(item.interaction?.engagerId ?? ""))],
    ["commitment-interaction", items.some((item) => item.kind === "commitment" && byId.get(item.commitment?.interactionId ?? "")?.kind !== "interaction")],
    ["source-item-kind", interactions.some(hasWrongSourceKind)],
    ["sentiment", interactions.some((item) => !item.sentiment)],
    ["item-routing", items.some((item) => item.seedTargets.length === 0 || !item.seedTargets.every(isSeeded))],
  ];
  return rules.filter(([, hasFailed]) => hasFailed).map(([name]) => name);
}

/** Throws `pack-check-failed <check>` for the first rule that fails, before anything is written. */
export function checkPackIntegrity(items: readonly PackItem[], persons: readonly SyntheticPerson[]): void {
  const [firstFailure] = integrityFailures(items, persons);
  if (firstFailure) throw new PackCheckError(firstFailure);
}
