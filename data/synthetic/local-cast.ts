// Builds the cast of the Local pack for FR-008 and FR-013: 52 invented people, every name screened.
// There is no path that accepts a name without screening it (SYN-SAF-02).
import { readFileSync } from "node:fs";
import {
  CANDIDATE_LIMIT,
  NameScreeningError,
  chooseName,
  loadScreeningResources,
  normalFullName,
  screenCandidate,
} from "./name-screening";
import type { ChooseNameRequest, ScreeningResources } from "./name-screening";
import type { OfficeHolderEntry } from "./office-holder-list";
import { createSeededRandom, pickFrom } from "./seeded-random";
import type { RejectionEntry, SyntheticPerson } from "./types";

export interface CastPlanEntry {
  personId: string;
  personKind: "government" | "evoenergy";
  organisationId: string;
  unit: string;
  position: string;
  isEngager: boolean;
  actingRole: boolean;
  lookAlikeGroup: string | null;
  usesShortName: boolean;
  backgroundGroup: string;
}

export interface NamePools {
  groups: Record<string, { givenNames: string[]; familyNames: string[] }>;
}

export interface CastInputs {
  plan: CastPlanEntry[];
  pools: NamePools;
  probes: Record<string, string[]>;
  resources: ScreeningResources;
}

export interface BuiltCast {
  persons: SyntheticPerson[];
  rejections: RejectionEntry[];
  namesScreened: number;
}

/** Reads the cast plan, the name pools, the probes and the screening resources. */
export function loadCastInputs(): CastInputs {
  const read = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
  return {
    plan: read("data/synthetic/persons/cast-plan.json") as CastPlanEntry[],
    pools: read("data/synthetic/persons/name-lists.json") as NamePools,
    probes: (read("tests/fixtures/name-screening/screening-probes.json") as { probes: Record<string, string[]> }).probes,
    resources: loadScreeningResources(),
  };
}

export type BuildCastRequest = CastInputs & { fixedSeed: string; list: readonly OfficeHolderEntry[] };

/** Names every person in cast-plan order. Look-alikes are named together. */
export function buildLocalCast(request: BuildCastRequest): BuiltCast {
  const acceptedFullNames = new Set<string>();
  const names = new Map<string, { name: string; shortName: string | null }>();
  const rejections: RejectionEntry[] = [];

  for (const entry of request.plan) {
    if (names.has(entry.personId)) continue;
    const groupMembers = entry.lookAlikeGroup ? request.plan.filter((other) => other.lookAlikeGroup === entry.lookAlikeGroup) : [];
    if (groupMembers.length > 0) {
      const pair = nameLookAlikePair(request, groupMembers, acceptedFullNames);
      for (const [personId, name] of pair.names) names.set(personId, { name, shortName: null });
      rejections.push(...pair.rejections);
    } else {
      const single = nameOnePerson(request, entry, acceptedFullNames);
      names.set(entry.personId, single.chosen);
      rejections.push(...single.rejections);
    }
    for (const member of groupMembers.length > 0 ? groupMembers : [entry]) {
      acceptedFullNames.add(normalFullName(names.get(member.personId)?.name ?? "", request.resources));
    }
  }

  const persons = request.plan.map((entry) => createPerson(entry, names.get(entry.personId)));
  const namesScreened = persons.length + persons.filter((person) => person.shortName !== null).length;
  return { persons, rejections, namesScreened };
}

function screeningRequest(request: BuildCastRequest, personId: string, nextCandidate: () => string, acceptedFullNames: ReadonlySet<string>): ChooseNameRequest {
  return { personId, nextCandidate, list: request.list, resources: request.resources, acceptedFullNames };
}

function nameOnePerson(request: BuildCastRequest, entry: CastPlanEntry, accepted: ReadonlySet<string>) {
  const next = candidateStream(request, entry);
  const shortNameOf = (candidate: string): string | null => (entry.usesShortName ? shortFormOf(candidate, request.resources) : null);
  const chosen = chooseName({
    ...screeningRequest(request, entry.personId, next, accepted),
    extraNamesOf: (candidate) => {
      const short = shortNameOf(candidate);
      return short ? [`${short} ${familyOf(candidate)}`] : [];
    },
  });
  return { chosen: { name: chosen.name, shortName: shortNameOf(chosen.name) }, rejections: chosen.rejections };
}

/** Candidates for one person: the planned probes first, then draws from the person's seeded stream. */
function candidateStream(request: BuildCastRequest, entry: CastPlanEntry): () => string {
  const draw = createSeededRandom(request.fixedSeed, entry.personId);
  const group = request.pools.groups[entry.backgroundGroup];
  const planned = [...(request.probes[entry.personId] ?? [])];
  const givenNames = entry.usesShortName ? group.givenNames.filter((given) => request.resources.shortForms[given.toLowerCase()]) : group.givenNames;
  return () => planned.shift() ?? `${pickFrom(draw, givenNames)} ${pickFrom(draw, group.familyNames)}`;
}

function nameLookAlikePair(request: BuildCastRequest, members: CastPlanEntry[], accepted: ReadonlySet<string>) {
  const [first, second] = members;
  const group = request.pools.groups[first.backgroundGroup];
  const drawFirst = createSeededRandom(request.fixedSeed, first.personId);
  const drawSecond = createSeededRandom(request.fixedSeed, second.personId);
  const planned = { first: [...(request.probes[first.personId] ?? [])], second: [...(request.probes[second.personId] ?? [])] };
  const rejections: RejectionEntry[] = [];

  for (let attempt = 0; attempt < CANDIDATE_LIMIT; attempt += 1) {
    const plannedFirst = planned.first.shift();
    const plannedSecond = planned.second.shift();
    // The two share a surname and a first initial, so one name decides the other.
    const firstName = plannedFirst ?? (plannedSecond ? conformingTo(plannedSecond, group.givenNames, drawFirst, "") : `${pickFrom(drawFirst, group.givenNames)} ${pickFrom(drawFirst, group.familyNames)}`);
    const secondName = plannedSecond ?? conformingTo(firstName, group.givenNames, drawSecond, givenOf(firstName));

    const isReplacement = attempt > 0;
    const firstRejection = screenCandidate(screeningRequest(request, first.personId, () => firstName, accepted), firstName, isReplacement);
    const secondRejection = screenCandidate(screeningRequest(request, second.personId, () => secondName, accepted), secondName, isReplacement);
    if (firstRejection === null && secondRejection === null) {
      return { names: new Map([[first.personId, firstName], [second.personId, secondName]]), rejections };
    }
    // One rejected look-alike also replaces its partner, so the pair keeps one surname and initial (FR-013).
    const isPairRegeneration = (firstRejection === null) !== (secondRejection === null);
    for (const rejection of [firstRejection, secondRejection]) {
      if (rejection) rejections.push({ ...rejection, pairRegeneration: isPairRegeneration });
    }
  }
  throw new NameScreeningError(`person-could-not-be-named ${first.personId}`);
}

/** A name with the same surname and first initial as `base`, and a different given name. */
function conformingTo(base: string, givenNames: readonly string[], draw: () => number, notGiven: string): string {
  const initial = givenOf(base)[0].toLowerCase();
  const options = givenNames.filter((given) => given[0].toLowerCase() === initial && given.toLowerCase() !== (notGiven || givenOf(base)).toLowerCase());
  return `${pickFrom(draw, options)} ${familyOf(base)}`;
}

function givenOf(name: string): string {
  return name.split(" ")[0];
}

function familyOf(name: string): string {
  const parts = name.split(" ");
  return parts[parts.length - 1];
}

function shortFormOf(candidate: string, resources: ScreeningResources): string | null {
  const short = resources.shortForms[givenOf(candidate).toLowerCase()]?.[0];
  return short ? short[0].toUpperCase() + short.slice(1) : null;
}

function createPerson(entry: CastPlanEntry, named: { name: string; shortName: string | null } | undefined): SyntheticPerson {
  if (!named) throw new Error(`pack-check-failed unnamed-person ${entry.personId}`);
  return {
    personId: entry.personId,
    personKind: entry.personKind,
    organisationId: entry.organisationId,
    unit: entry.unit,
    shortName: named.shortName,
    lookAlikeGroup: entry.lookAlikeGroup,
    isEngager: entry.isEngager,
    inventedName: named.name,
    position: entry.position,
    scope: entry.position.startsWith("Retail-facing") ? "retail-facing" : "network",
    sensitivity: "general",
    actingRole: entry.actingRole,
    voiceProfile: voiceFor(entry.personId),
  };
}

const VOICES = [
  { readingLevel: "plain", length: "short", habits: ["direct"] },
  { readingLevel: "plain", length: "medium", habits: ["concise"] },
  { readingLevel: "plain", length: "long", habits: ["formal"] },
];

// The voice is picked from the person's number so it never changes between builds.
function voiceFor(personId: string): Record<string, unknown> {
  return { ...VOICES[Number(personId.slice(-3)) % VOICES.length] };
}
