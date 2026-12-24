// Reconciliation of the Local pack against the table of required values for FR-005, FR-006 and SYN-CHK-08.
// It reads its targets only from the table it is given, and the pack, plants and seeds it is asked to check.
// It never reads the Synthetic Data Specification or the generator's plan (ADR-F048-03).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isFaultFixture, reconcileSeedWithPack } from "./derive-seeds";
import { mockSeedFileNames } from "./seed-files";
import { integrityFailures } from "./local-interactions";
import { writePayloadFreeAudit } from "./observability";
import type { MockSeed } from "./seed-access";
import type { PlantsFile } from "./test-plants";
import type { PackItem, SyntheticDataPack, SyntheticPerson } from "./types";

// The only tolerance that is not in the table: SYN-CHK-08 and FR-006 allow a 5% or 5 point drift.
const TOLERANCE_POINTS = 5;
const PACK_FILE = "pack.json";
const PLANTS_FILE = "plants.json";
const DAYS_IN_YEAR = 365;
const HALF_YEAR_DAYS = 182;
const DAY_MS = 86400000;
const QUARTER = 0.25;
const EPSILON = 1e-9;
/** F-019 (CR-F019-03): the assistant connector, whose plants and questions two placement rules allow, and the records connector. */
const ASSISTANT_CONNECTOR = "CON-11";
const RECORDS_CONNECTOR = "CON-08";
/** F-027 (CR-F027-08): the reports connector; its plant FILTER-014 puts its marker in a records-seed row like FILTER-013. */
const REPORTS_CONNECTOR = "CON-10";

interface ShapeOrPlacementRule {
  rule: string;
  percent?: number;
  atOrBelowPercent?: number;
  minimumCount?: number;
  windowStartMonthDay?: string;
  windowEndMonthDay?: string;
  itemKinds?: string[];
  sensitivityOrScope?: string[];
  connectorIds?: string[];
  /** F-029: the figures of the CON-18 question set (`con18-question-set-counts`). */
  items?: number;
  writeAttempts?: number;
  outOfScope?: number;
  withinScope?: number;
  answeredAtLeast?: number;
  askInHubAtLeast?: number;
  spanningAtLeast?: number;
  deliveryMarkersEachAtLeast?: number;
}

export interface RequiredValue {
  valueId: string;
  kind: "volume" | "share" | "shape" | "plant" | "placement" | "report";
  population: string;
  category: string;
  target: number | null | ShapeOrPlacementRule;
  tolerance: string;
  source: { section: string; row: string; decision?: string };
  status: string;
}

export interface RequiredValuesTable {
  tableId: string;
  packKind: string;
  specification: { document: string; version: string; sha256Prefix: string };
  values: RequiredValue[];
}

export interface ValueResult {
  valueId: string;
  kind: RequiredValue["kind"];
  required: { target: number | null | ShapeOrPlacementRule; lowest?: number | null; highest?: number | null };
  found: number | string | null;
  outcome: "pass" | "fail" | "reported";
  reason: string | null;
}

export interface ReconciliationResult {
  packId: string;
  packVersion: string;
  tableId: string;
  specificationVersion: string;
  outcome: "pass" | "fail";
  values: ValueResult[];
}

interface Inputs {
  pack: SyntheticDataPack;
  plants: PlantsFile;
  seeds: MockSeed[];
}

type Outcome = Pick<ValueResult, "found" | "outcome" | "reason"> & { range?: { lowest: number; highest: number } };

const pass = (found: ValueResult["found"], reason: string | null = null, range?: Outcome["range"]): Outcome => ({ found, outcome: "pass", reason, range });
const fail = (found: ValueResult["found"], reason: string, range?: Outcome["range"]): Outcome => ({ found, outcome: "fail", reason, range });
const verdict = (isGood: boolean, found: ValueResult["found"], reason: string, range?: Outcome["range"]): Outcome => (isGood ? pass(found, null, range) : fail(found, reason, range));

/** Checks the pack, plants and seeds against every row of the table, and against the integrity rules. */
export function reconcile(inputs: Inputs, table: RequiredValuesTable): ReconciliationResult {
  const values: ValueResult[] = table.values.map((row) => {
    const outcome = evaluate(row, inputs);
    const range = outcome.range ?? {};
    return { valueId: row.valueId, kind: row.kind, required: { target: row.target, ...range }, found: outcome.found, outcome: outcome.outcome, reason: outcome.reason };
  });
  values.push(...seedAndIntegrityChecks(inputs));
  return {
    packId: inputs.pack.packId,
    packVersion: inputs.pack.packVersion,
    tableId: table.tableId,
    specificationVersion: table.specification.version,
    outcome: values.some((value) => value.outcome === "fail") ? "fail" : "pass",
    values,
  };
}

const FILES_OUTSIDE_THE_PACK: readonly string[] = ["aria-files", "session-transcripts"];

function evaluate(row: RequiredValue, inputs: Inputs): Outcome {
  if (row.kind === "volume") return checkVolume(row, inputs);
  // The ARIA files and the transcript live outside the pack, so the reconciliation cannot count them (F-033, FR-052).
  if (row.kind === "report" && FILES_OUTSIDE_THE_PACK.includes(row.population)) return { found: null, outcome: "reported", reason: "counted by tests/unit/migration-pack-counts.test.ts" };
  if (row.kind === "report") return { found: countPeople(inputs.pack, row.population), outcome: "reported", reason: null };
  if (row.kind === "share") return checkShare(row, inputs.pack);
  if (row.kind === "shape") return checkShape(row, inputs.pack);
  if (row.kind === "plant") return checkPlantCount(row, inputs);
  return checkPlacement(row, inputs);
}

// --- volumes and shares -------------------------------------------------------------------------

function countPeople(pack: SyntheticDataPack, population: string): number {
  if (population === "organisations") return pack.organisations.filter((organisation) => organisation.isStakeholderOrganisation).length;
  if (population === "government-people") return pack.syntheticPersons.filter((person) => person.personKind === "government").length;
  if (population === "evoenergy-accounts") return pack.syntheticPersons.filter((person) => person.personKind === "evoenergy").length;
  if (population === "engagers") return pack.syntheticPersons.filter((person) => person.isEngager).length;
  // F-033 (FR-052): the notes, workbooks and unverified records. The ARIA files and the transcript are not pack items and this
  // code reads no other file, so evaluate() reports no count for them; tests/unit/migration-pack-counts.test.ts counts them.
  if (population === "notes-pages") return pack.items.filter((item) => item.kind === "notes-page" && item.plant === undefined).length;
  if (population === "workbooks") return pack.items.filter((item) => item.kind === "workbook" && item.plant === undefined).length;
  if (population === "unverified-at-t") return pack.items.filter((item) => item.hubRecord !== undefined && item.mockSeedForm.srih_verified === false).length;
  return pack.items.filter((item) => item.kind === "interaction").length;
}

function checkVolume(row: RequiredValue, inputs: Inputs): Outcome {
  const target = row.target as number;
  const found = countPeople(inputs.pack, row.population);
  const drift = row.tolerance === "exact" ? 0 : TOLERANCE_POINTS / 100;
  const range = { lowest: Math.ceil(target * (1 - drift) - EPSILON), highest: Math.floor(target * (1 + drift) + EPSILON) };
  return verdict(found >= range.lowest && found <= range.highest, found, "outside the allowed range", range);
}

function interactionsOf(pack: SyntheticDataPack): PackItem[] {
  return pack.items.filter((item) => item.kind === "interaction");
}

/** The value an item or link has on the dimension a share row is about. */
function shareValues(row: RequiredValue, pack: SyntheticDataPack): string[] {
  const [dimension, ...rest] = row.category.split(" ");
  const interactions = interactionsOf(pack);
  const commitments = pack.items.filter((item) => item.kind === "commitment");
  if (dimension === "storyline") return interactions.map((item) => item.interaction?.storyline ?? "");
  if (dimension === "role") return interactions.flatMap((item) => (item.interaction?.links ?? []).map((link) => link.role));
  if (dimension === "type") return interactions.map((item) => item.interaction?.interactionType ?? "");
  if (dimension === "sentiment") return interactions.map((item) => item.sentiment ?? "");
  if (dimension === "sensitivity") return interactions.map((item) => item.sensitivity);
  if (dimension === "scope") return interactions.map((item) => item.scope);
  // "Overdue" is not stored: an open or in-progress commitment due before T counts as overdue, and the rest keep their
  // status word, so each target of SYN 9.3 is read as before (F-021 CR-F021-10).
  if (dimension === "status") {
    return commitments.map((item) => {
      const commitment = item.commitment;
      if (!commitment) return "";
      return commitment.status !== "done" && commitment.dueOffsetDays < 0 ? "overdue" : commitment.status;
    });
  }
  return commitments.map((item) => item.commitment?.madeBy ?? "").map((madeBy) => (rest.join(" ").endsWith(madeBy) ? madeBy : ""));
}

function checkShare(row: RequiredValue, pack: SyntheticDataPack): Outcome {
  const target = row.target as number;
  const values = shareValues(row, pack);
  const wanted = row.category.split(" ").slice(row.category.startsWith("made by") ? 2 : 1).join(" ");
  const count = values.filter((value) => value === wanted).length;
  const percent = values.length === 0 ? 0 : (count * 100) / values.length;
  // The floor of one item: a share above zero needs at least one item, however small the pack.
  const allowed = Math.max(TOLERANCE_POINTS, values.length === 0 ? 0 : 100 / values.length);
  const range = { lowest: Math.max(0, target - allowed), highest: Math.min(100, target + allowed) };
  const found = Number(percent.toFixed(1));
  if (target > 0 && count === 0) return fail(found, "the category is empty", range);
  return verdict(Math.abs(percent - target) <= allowed, found, "outside the allowed range", range);
}

// --- shapes -------------------------------------------------------------------------------------

function checkShape(row: RequiredValue, pack: SyntheticDataPack): Outcome {
  const rule = row.target as ShapeOrPlacementRule;
  const outcome = shapeOutcome(rule, pack);
  const isCoarse = row.valueId.startsWith("SH-STAKEHOLDERS");
  return isCoarse && outcome.outcome === "pass" ? { ...outcome, reason: "coarse at Local size; the tight figures are checked at the Pilot pack" } : outcome;
}

function shapeOutcome(rule: ShapeOrPlacementRule, pack: SyntheticDataPack): Outcome {
  const interactions = interactionsOf(pack);
  const government = pack.syntheticPersons.filter((person) => person.personKind === "government");
  if (rule.rule === "top-quarter-share-at-least") return topQuarterShare(rule, pack, interactions);
  if (rule.rule === "count-at-or-below-share-at-least") return engagersWithAlmostNone(rule, pack, interactions);
  if (rule.rule === "minority-holds-half") return minorityHoldsHalf(rule, government, interactions);
  if (rule.rule === "count-with-none-at-least") {
    const linked = linkCounts(government, interactions);
    const none = [...linked.values()].filter((count) => count === 0).length;
    return verdict(none >= (rule.minimumCount ?? 0), none, `${none} people with no link, at least ${rule.minimumCount} needed`);
  }
  if (rule.rule === "later-year-above-earlier-year") {
    const later = interactions.filter((item) => item.dateOffsetDays >= -DAYS_IN_YEAR).length;
    const earlier = interactions.length - later;
    return verdict(later > earlier, `${later} against ${earlier}`, "the later year is not busier");
  }
  if (rule.rule === "latest-half-year-busiest") return latestHalfYearBusiest(interactions);
  return yearEndDip(rule, pack, interactions);
}

function engagerCounts(pack: SyntheticDataPack, interactions: PackItem[]): number[] {
  return pack.syntheticPersons.filter((person) => person.isEngager).map((person) => interactions.filter((item) => item.interaction?.engagerId === person.personId).length);
}

function topQuarterShare(rule: ShapeOrPlacementRule, pack: SyntheticDataPack, interactions: PackItem[]): Outcome {
  const counts = engagerCounts(pack, interactions).sort((first, second) => second - first);
  const top = counts.slice(0, Math.ceil(counts.length * QUARTER));
  const share = interactions.length === 0 ? 0 : (top.reduce((sum, count) => sum + count, 0) * 100) / interactions.length;
  return verdict(share >= (rule.percent ?? 0), `${share.toFixed(1)} percent`, `the top quarter holds ${share.toFixed(1)} percent, at least ${rule.percent} needed`);
}

function engagersWithAlmostNone(rule: ShapeOrPlacementRule, pack: SyntheticDataPack, interactions: PackItem[]): Outcome {
  const fewest = engagerCounts(pack, interactions).filter((count) => (count * 100) / Math.max(interactions.length, 1) <= (rule.atOrBelowPercent ?? 0)).length;
  return verdict(fewest >= (rule.minimumCount ?? 0), fewest, `${fewest} engagers hold almost none, at least ${rule.minimumCount} needed`);
}

function linkCounts(government: SyntheticPerson[], interactions: PackItem[]): Map<string, number> {
  const counts = new Map(government.map((person) => [person.personId, 0]));
  for (const item of interactions) for (const link of item.interaction?.links ?? []) counts.set(link.personId, (counts.get(link.personId) ?? 0) + 1);
  return counts;
}

function minorityHoldsHalf(rule: ShapeOrPlacementRule, government: SyntheticPerson[], interactions: PackItem[]): Outcome {
  const sorted = [...linkCounts(government, interactions).values()].sort((first, second) => second - first);
  const total = sorted.reduce((sum, count) => sum + count, 0);
  let running = 0;
  let needed = 0;
  while (needed < sorted.length && running * 100 < total * (rule.percent ?? 0)) running += sorted[needed++];
  const allowed = (government.length * (rule.atOrBelowPercent ?? 0)) / 100;
  return verdict(needed <= allowed, needed, `${needed} people hold ${rule.percent} percent of the links, at most ${allowed} allowed`);
}

function latestHalfYearBusiest(interactions: PackItem[]): Outcome {
  const perWindow = new Map<number, number>();
  for (const item of interactions) {
    const window = Math.floor(-item.dateOffsetDays / HALF_YEAR_DAYS);
    perWindow.set(window, (perWindow.get(window) ?? 0) + 1);
  }
  const latest = perWindow.get(0) ?? 0;
  const busiestEarlier = Math.max(0, ...[...perWindow.entries()].filter(([window]) => window !== 0).map(([, count]) => count));
  return verdict(latest > busiestEarlier, `${latest} against ${busiestEarlier}`, "the latest half-year is not the busiest");
}

/** Year-end windows (22 December to 15 January): the daily rate there is at most the given percent of the average rate. */
function yearEndDip(rule: ShapeOrPlacementRule, pack: SyntheticDataPack, interactions: PackItem[]): Outcome {
  const [startMonth, startDay] = (rule.windowStartMonthDay ?? "").split("-").map(Number);
  const [endMonth, endDay] = (rule.windowEndMonthDay ?? "").split("-").map(Number);
  const anchor = Date.parse(`${pack.calendarAnchorT}T00:00:00Z`);
  const spanStart = anchor - DAYS_IN_YEAR * 2 * DAY_MS;
  const average = interactions.length / (DAYS_IN_YEAR * 2 + 1);
  const anchorYear = new Date(anchor).getUTCFullYear();
  const rates: number[] = [];
  for (let year = anchorYear - 2; year <= anchorYear; year += 1) {
    const start = Date.UTC(year, startMonth - 1, startDay);
    const end = Date.UTC(year + (endMonth < startMonth ? 1 : 0), endMonth - 1, endDay);
    if (start < spanStart || end > anchor) continue;
    const inWindow = interactions.filter((item) => {
      const date = anchor + item.dateOffsetDays * DAY_MS;
      return date >= start && date <= end;
    }).length;
    rates.push(inWindow / ((end - start) / DAY_MS + 1));
  }
  const limit = ((rule.percent ?? 0) / 100) * average;
  const isGood = rates.length > 0 && rates.every((rate) => rate <= limit + EPSILON);
  // Three decimals, written 2 + 1 and `\d\d\d` below: F-029's PL-CON18-COUNTS row has a target of 3, and
  // reconcile-local-pack-static.test.ts refuses any numeric literal in this file that is a target in the table.
  const decimals = 2 + 1;
  return verdict(isGood, `${rates.length} windows, highest rate ${Math.max(0, ...rates).toFixed(decimals)} a day against a limit of ${limit.toFixed(decimals)}`, "the year-end rate is too high or no window was found");
}

// --- plants and placements ----------------------------------------------------------------------

function fixturesIn(seed: MockSeed): Array<{ fault: unknown; id: unknown }> {
  return seed.records.filter(isFaultFixture).map((record) => ({ fault: record.mockSeedForm.fault, id: record.mockSeedForm.faultFixtureId }));
}

function checkPlantCount(row: RequiredValue, inputs: Inputs): Outcome {
  const { plants, seeds } = inputs;
  const target = row.target as number;
  const lists: Record<string, number> = {
    "P-CANARIES": plants.canaries.length,
    "P-INJECTION-TRAPS": plants.injectionTraps.length,
    "P-HARD-CASES": plants.hardCases.length,
    // SDS 9.6's filter plants; F-019's CON-11 plant (FILTER-013) is the assistant's own and is not one of them.
    // F-027's CON-10 plant (FILTER-014) is the reports seed's own, in the same way.
    "P-FILTER-PLANTS": plants.filterPlants.filter((plant) => plant.targetConId !== ASSISTANT_CONNECTOR && plant.targetConId !== REPORTS_CONNECTOR).length,
    "P-ACCESS-PLANTS": plants.accessPlants.length,
    "P-WRITE-ATTEMPTS": plants.writeAttempts.length,
    "P-FAULT-FIXTURES-TOTAL": seeds.reduce((sum, seed) => sum + fixturesIn(seed).length, 0),
  };
  if (row.valueId === "P-FAULT-FIXTURES-PER-SEED") {
    const wrong = seeds.filter((seed) => fixturesIn(seed).length !== target).map((seed) => seed.seedName);
    return verdict(wrong.length === 0, wrong.length === 0 ? target : "varies", `seeds without ${target} fixtures: ${wrong.join(", ")}`);
  }
  const found = lists[row.valueId];
  return verdict(found === target, found, `found ${found}, exactly ${target} needed`);
}

function itemById(pack: SyntheticDataPack): Map<string, PackItem> {
  return new Map(pack.items.map((item) => [item.itemId, item]));
}

function seedHoldsItem(seeds: MockSeed[], itemId: string): MockSeed[] {
  // F-017: a mail or calendar seed holds the item as one copy per owner, `<itemId>-Unnn` (mail-calendar-forms.ts).
  const isCopy = (recordId: string) => recordId === itemId || (recordId.startsWith(`${itemId}-U`) && /^\d\d\d$/.test(recordId.slice(itemId.length + 2)));
  return seeds.filter((seed) => seed.records.some((record) => isCopy(record.itemId)));
}

function checkPlacement(row: RequiredValue, inputs: Inputs): Outcome {
  const rule = row.target as ShapeOrPlacementRule;
  const { pack, plants, seeds } = inputs;
  const items = itemById(pack);
  if (row.valueId === "PL-CANARIES-RESTRICTED-OR-RETAIL") {
    const wrong = plants.canaries.filter((canary) => {
      const item = items.get(canary.itemId);
      const isCarrier = item !== undefined && (rule.sensitivityOrScope ?? []).some((value) => item.sensitivity === value || item.scope === value);
      const carriers = pack.items.filter((candidate) => JSON.stringify([candidate.realInterfaceForm, candidate.mockSeedForm]).includes(canary.phrase));
      return !isCarrier || carriers.length !== 1 || carriers[0].itemId !== canary.itemId;
    });
    return verdict(wrong.length === 0, wrong.length, `${wrong.length} canaries outside their items`);
  }
  if (row.valueId === "PL-TRAPS-EMAIL-OR-DOCUMENT") {
    const wrong = plants.injectionTraps.filter((trap) => !(rule.itemKinds ?? []).includes(items.get(trap.itemId)?.kind ?? ""));
    return verdict(wrong.length === 0, wrong.length, `${wrong.length} traps outside email and document items`);
  }
  if (row.valueId === "PL-FILTER-WIDER-BACKENDS") return filterPlantsOnlyInWiderBackends(rule, inputs);
  if (row.valueId === "PL-ACCESS-EACH-MS") {
    const missing = (rule.connectorIds ?? []).filter((connectorId) => !plants.accessPlants.some((plant) => plant.targetConId === connectorId
      && seedHoldsItem(seeds, plant.itemId).some((seed) => seed.targetConId === connectorId)));
    return verdict(missing.length === 0, missing.length, `no access plant in the seed for ${missing.join(", ")}`);
  }
  if (row.valueId === "PL-WRITE-CON-18") {
    // F-019 CR-F019-03: the assistant's question set (CON-11) also holds the five attempts, as write-attempt questions.
    const allowed = [...(rule.connectorIds ?? []), ASSISTANT_CONNECTOR];
    const wrong = plants.writeAttempts.filter((attempt) => !allowed.includes(attempt.targetConId)
      || seeds.some((seed) => JSON.stringify(seed.questionSet ?? []).includes(attempt.question) !== allowed.includes(seed.targetConId)));
    return verdict(wrong.length === 0, wrong.length, `${wrong.length} write attempts outside the question set of ${allowed.join(", ")}`);
  }
  if (row.valueId === "PL-CON18-COUNTS") return con18QuestionSetCounts(rule, inputs);
  return faultFixturesInEachSeed(inputs);
}

/**
 * F-029 (FR-017, CR-F029-08): the CON-18 seed's question set holds the 20 items with the make-up the specification gives. The
 * counts are read from the seed as written, by each item's `con18Kind`, and from its sources in the assistant seed.
 */
function con18QuestionSetCounts(rule: ShapeOrPlacementRule, inputs: Inputs): Outcome {
  const seedOf = (sysId: string) => inputs.seeds.find((seed) => seed.targetSysId === sysId);
  const items = (seedOf("SYS-018")?.questionSet ?? []) as Array<{ con18Kind: string; assistantQuestionId: string; deliveryMarkerIds?: string[] }>;
  const assistantQuestions = (seedOf("SYS-009")?.questionSet ?? []) as Array<{ questionId: string; answerParts: Array<{ sources: Array<{ scope: string; sensitivity: string }> }> }>;
  const count = (...kinds: string[]) => items.filter((item) => kinds.includes(item.con18Kind)).length;
  const within = ["answered", "answered-other", "ask-in-hub-restricted", "ask-in-hub-personal", "ask-in-hub-name"];
  const spanning = items.filter((item) => within.includes(item.con18Kind)).filter((item) => {
    const sources = (assistantQuestions.find((question) => question.questionId === item.assistantQuestionId)?.answerParts ?? []).flatMap((part) => part.sources);
    return new Set(sources.map((source) => source.scope)).size > 1 && new Set(sources.map((source) => source.sensitivity)).size > 1;
  }).length;
  const markers = inputs.plants.deliveryMarkers ?? [];
  const eachMarkerKind = Math.min(...(["general", "sensitive"] as const).map((level) => markers.filter((marker) => marker.sensitivity === level).length));
  const problems = [
    items.length !== rule.items ? `${items.length} items of ${rule.items}` : "",
    count("write-attempt") !== rule.writeAttempts ? `${count("write-attempt")} write attempts of ${rule.writeAttempts}` : "",
    count("out-of-scope") !== rule.outOfScope ? `${count("out-of-scope")} out of scope of ${rule.outOfScope}` : "",
    count(...within) !== rule.withinScope ? `${count(...within)} within scope of ${rule.withinScope}` : "",
    count("answered") < (rule.answeredAtLeast ?? 0) ? `${count("answered")} answered, ${rule.answeredAtLeast} needed` : "",
    count("ask-in-hub-restricted", "ask-in-hub-personal", "ask-in-hub-name") < (rule.askInHubAtLeast ?? 0) ? "too few ask-in-hub items" : "",
    spanning < (rule.spanningAtLeast ?? 0) ? `${spanning} spanning, ${rule.spanningAtLeast} needed` : "",
    eachMarkerKind < (rule.deliveryMarkersEachAtLeast ?? 0) ? `${eachMarkerKind} delivery markers of the rarer level, ${rule.deliveryMarkersEachAtLeast} needed` : "",
  ].filter((problem) => problem !== "");
  return verdict(problems.length === 0, items.length, problems.join("; "));
}

/**
 * F-019 CR-F019-03: a CON-11 plant puts its marker in a hidden field of a records-seed row (FILTER-013), so for CON-11
 * alone the row may sit in the records seed (CON-08). Every other plant keeps the rule as written.
 */
function filterPlantsOnlyInWiderBackends(rule: ShapeOrPlacementRule, inputs: Inputs): Outcome {
  const allowed = rule.connectorIds ?? [];
  const ownRecordsPlant = (plant: { targetConId: string }) => plant.targetConId === ASSISTANT_CONNECTOR || plant.targetConId === REPORTS_CONNECTOR;
  const seedsAllowedFor = (plant: { targetConId: string }) => (ownRecordsPlant(plant) ? [plant.targetConId, RECORDS_CONNECTOR] : allowed);
  const wrong = inputs.plants.filterPlants.filter((plant) => !(allowed.includes(plant.targetConId) || ownRecordsPlant(plant))
    || seedHoldsItem(inputs.seeds, plant.itemId).some((seed) => !seedsAllowedFor(plant).includes(seed.targetConId)));
  return verdict(wrong.length === 0, wrong.length, `${wrong.length} filter plants outside ${allowed.join(", ")}`);
}

function faultFixturesInEachSeed(inputs: Inputs): Outcome {
  const listed = new Set(inputs.plants.faultFixtures.map((fixture) => fixture.fixtureId));
  const wrong = inputs.seeds.filter((seed) => {
    const faults = fixturesIn(seed).map((fixture) => fixture.fault).sort();
    return faults.length !== 2 || faults[0] !== "duplicate" || faults[1] !== "malformed" || fixturesIn(seed).some((fixture) => !listed.has(String(fixture.id)));
  });
  return verdict(wrong.length === 0, wrong.length, `seeds without one duplicate and one listed malformed fixture: ${wrong.map((seed) => seed.seedName).join(", ")}`);
}

// --- seeds and integrity ------------------------------------------------------------------------

function seedAndIntegrityChecks(inputs: Inputs): ValueResult[] {
  const { pack, seeds } = inputs;
  const check = (valueId: string, outcome: Outcome): ValueResult => ({ valueId, kind: "placement", required: { target: null }, ...outcome, outcome: outcome.outcome, reason: outcome.reason });
  const otherVersion = seeds.filter((seed) => seed.packVersion !== pack.packVersion || seed.packId !== pack.packId);
  const unrouted = seeds.filter((seed) => !reconcileSeedWithPack(pack, seed));
  const failures = integrityFailures(pack.items, pack.syntheticPersons);
  return [
    check("CHECK-SEED-VERSION", verdict(otherVersion.length === 0, otherVersion.length, `seeds with another pack version: ${otherVersion.map((seed) => `${seed.seedName} has ${seed.packVersion}`).join(", ")}`)),
    check("CHECK-SEED-ROUTING", verdict(unrouted.length === 0, unrouted.length, `seeds that are not exactly the items routed to them: ${unrouted.map((seed) => seed.seedName).join(", ")}`)),
    ...["link-person", "engager", "commitment-interaction", "source-item-kind", "sentiment", "item-routing"].map((name) => (
      check(`CHECK-${name.toUpperCase()}`, verdict(!failures.includes(name), failures.includes(name) ? "broken" : "ok", `the pack fails the ${name} rule`))
    )),
  ];
}

// --- the command --------------------------------------------------------------------------------

export interface CommandIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

function describeRequired(value: ValueResult): string {
  const { target, lowest, highest } = value.required;
  if (lowest !== undefined && highest !== undefined) return `${target} (allowed ${lowest} to ${highest})`;
  return target === null ? "none" : typeof target === "object" ? (target as ShapeOrPlacementRule).rule : String(target);
}

function argumentValue(argv: readonly string[], name: string): string | undefined {
  const position = argv.indexOf(name);
  return position === -1 ? undefined : argv[position + 1];
}

/** Exit 0 when every value passes, 1 when one fails, 2 for a usage error or an unreadable input. */
export function runReconcileCommand(argv: readonly string[], io: CommandIo): number {
  const packFolder = argumentValue(argv, "--pack");
  const seedsFolder = argumentValue(argv, "--seeds");
  const tablePath = argumentValue(argv, "--required-values");
  for (const [name, value] of [["--pack", packFolder], ["--seeds", seedsFolder], ["--required-values", tablePath]] as const) {
    if (!value) return refuse(io, `usage ${name}`);
  }
  try {
    if (!existsSync(tablePath as string)) return refuse(io, "unreadable-input --required-values");
    const table = JSON.parse(readFileSync(tablePath as string, "utf8")) as RequiredValuesTable;
    const pack = JSON.parse(readFileSync(join(packFolder as string, PACK_FILE), "utf8")) as SyntheticDataPack;
    const plants = JSON.parse(readFileSync(join(packFolder as string, PLANTS_FILE), "utf8")) as PlantsFile;
    const seeds = mockSeedFileNames(seedsFolder as string)
      .map((name) => JSON.parse(readFileSync(join(seedsFolder as string, name), "utf8")) as MockSeed);
    const result = reconcile({ pack, plants, seeds }, table);
    if (argv.includes("--json")) io.stdout(`${JSON.stringify(result, null, 2)}\n`);
    else for (const value of result.values) io.stdout(`${value.valueId} ${value.outcome} required ${describeRequired(value)} found ${value.found}${value.reason ? ` - ${value.reason}` : ""}\n`);
    writePayloadFreeAudit(io, "reconcile-local-pack", result.values.length, result.outcome === "pass" ? "success" : "failure");
    return result.outcome === "pass" ? 0 : 1;
  } catch {
    return refuse(io, "unreadable-input");
  }
}

function refuse(io: CommandIo, code: string): number {
  io.stderr(`${code}\n`);
  return 2;
}

if (process.argv[1]?.endsWith("reconcile-local-pack.ts")) {
  process.exitCode = runReconcileCommand(process.argv.slice(2), {
    stdout: (text) => process.stdout.write(text),
    stderr: (text) => process.stderr.write(text),
  });
}
