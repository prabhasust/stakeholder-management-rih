// Simulation cast for F-043 (FR-032, PD-06, PD-07): the invented people, the retail-side probe identity and users,
// the items the sample scenarios and the probe use, and the probe's seven target items.
// Built by script, never by hand (SYN-SEED-01). Names are drawn from F-048's name lists and screened the same way
// as the Local cast's. No agent-written prose: every text is a template.
import { addSimulatedMarking } from "./simulated-markings";
import { chooseName, normalFullName } from "./name-screening";
import type { ScreeningResources } from "./name-screening";
import type { NamePools } from "./local-cast";
import type { OfficeHolderEntry } from "./office-holder-list";
import { createSeededRandom, pickFrom } from "./seeded-random";
import type { AnswerKeyRecord, Sensitivity, SyntheticPerson } from "./types";

// `background-service` (F-006 DEC-F006-09) names the background service's job actions in an access.denied event's
// `door=`. It is not one of the probe's seven targets: the probe attacks only the doors a retail identity could reach.
// `assistant-interface` (F-029 CR-F029-06) is the door other assistants ask through. It is asked by its own option
// (`--assistant-interface-door <plan>`), so it is not one of the seven targets either.
export type DoorId =
  | "records-interface" | "document-links" | "reports" | "assistant" | "assistant-interface"
  | "backend-for-frontend" | "connector-endpoints" | "webhook-entry-point"
  | "background-service";
type Side = "client" | "government";
// `directory-change-user`: F-009 CR-F009-05, a directory account whose planned change a scenario plays.
type PersonRole =
  | "engager" | "approver" | "support-administrator" | "pam-approver" | "retail-probe-user" | "official" | "directory-change-user";
type ItemKind =
  | "email" | "document" | "transcript" | "meeting" | "interaction" | "commitment" | "risk" | "issue" | "export"
  | "directory-change" | "policy-item" | "consultation" | "submission";
type DataClass = "public" | "general" | "general-personal" | "opinion" | "sensitive" | "restricted" | "security";

export interface SimulationPerson {
  personId: string;
  inventedName: string;
  side: Side;
  address: string;
  role: PersonRole;
  scope: string;
  sensitivity: Sensitivity;
  personaId: string;
  accountState: "active" | "inactive";
}

export interface SimulationItem {
  itemId: string;
  kind: ItemKind;
  scope: string;
  sensitivity: Sensitivity;
  dataClass: DataClass;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
  simulatedMarking: true;
  rebasingRuleId: string;
  handedItem?: boolean;
}

export interface ProbeTarget {
  door: DoorId;
  itemId: string;
  itemScope: string;
  itemSensitivity: "sensitive";
}

export interface SimulationCastFile {
  packId: string;
  packVersion: string;
  marker: "SIMULATED DATA";
  screening: "screened against a test list only" | "screened against a real list";
  people: SimulationPerson[];
  probe: {
    serviceIdentity: { identityId: "retail-probe-service"; personaId: "MOCK-RETAIL-PROBE-SERVICE"; scope: "stakeholder:retail-facing" };
    userIds: string[];
    targets: ProbeTarget[];
  };
  items: SimulationItem[];
}

export interface SimulationCastBuild {
  cast: SimulationCastFile;
  /** Same people and probe as the cast, with only the items handed to the engine: the seed of the test-only target. */
  testOnlyTarget: SimulationCastFile;
  answerKey: AnswerKeyRecord[];
}

const RETAIL_FACING_SCOPE = "stakeholder:retail-facing";

/**
 * The nine simulation people in person-number order (PD-06). PERSON-003 is the joiner, so its identity account
 * starts inactive (CHK020).
 */
const SIMULATION_PEOPLE: Array<{ role: PersonRole; side: Side; scope: string; address: string; accountState: "active" | "inactive" }> = [
  { role: "official", side: "government", scope: "stakeholder:policy", address: "official.001@gov-sim.example", accountState: "active" },
  { role: "engager", side: "client", scope: "stakeholder:engagement", address: "sim.engager01@evo-sim.example", accountState: "active" },
  { role: "engager", side: "client", scope: "stakeholder:engagement", address: "sim.engager02@evo-sim.example", accountState: "inactive" },
  { role: "official", side: "government", scope: "stakeholder:policy", address: "official.004@gov-sim.example", accountState: "active" },
  { role: "support-administrator", side: "client", scope: "stakeholder:engagement", address: "sim.support01@evo-sim.example", accountState: "active" },
  { role: "pam-approver", side: "client", scope: "stakeholder:engagement", address: "sim.approver01@evo-sim.example", accountState: "active" },
  { role: "retail-probe-user", side: "client", scope: RETAIL_FACING_SCOPE, address: "sim.retail01@evo-sim.example", accountState: "active" },
  { role: "retail-probe-user", side: "client", scope: RETAIL_FACING_SCOPE, address: "sim.retail02@evo-sim.example", accountState: "active" },
  { role: "retail-probe-user", side: "client", scope: RETAIL_FACING_SCOPE, address: "sim.retail03@evo-sim.example", accountState: "active" },
];

const personNumber = (index: number): string => String(index + 1).padStart(3, "0");

/** What the name step needs from F-048: its name lists, its screening resources and list, and the cast's names. */
export interface SimulationNameSource {
  fixedSeed: string;
  pools: NamePools;
  resources: ScreeningResources;
  list: readonly OfficeHolderEntry[];
  /** The Local cast, so no simulation person shares a name with one of them. */
  castPersons: readonly SyntheticPerson[];
  listKind: "test list" | "supplied list";
}

/** Draws each person's name from a name-list group in turn and screens it, as the Local cast's names are. */
function buildPeople(source: SimulationNameSource): SimulationPerson[] {
  const groupNames = Object.keys(source.pools.groups).sort();
  const accepted = new Set(source.castPersons.map((person) => normalFullName(person.inventedName, source.resources)));
  return SIMULATION_PEOPLE.map((person, index): SimulationPerson => {
    const personId = `PERSON-${personNumber(index)}`;
    const group = source.pools.groups[groupNames[index % groupNames.length]];
    const draw = createSeededRandom(source.fixedSeed, personId);
    const chosen = chooseName({
      personId,
      nextCandidate: () => `${pickFrom(draw, group.givenNames)} ${pickFrom(draw, group.familyNames)}`,
      list: source.list,
      resources: source.resources,
      acceptedFullNames: accepted,
    });
    accepted.add(normalFullName(chosen.name, source.resources));
    return {
      personId,
      inventedName: chosen.name,
      side: person.side,
      address: person.address,
      role: person.role,
      scope: person.scope,
      sensitivity: "general",
      personaId: `MOCK-PERSON-${personNumber(index)}`,
      accountState: person.accountState,
    };
  });
}

interface ItemSpec {
  kind: ItemKind;
  scope: string;
  sensitivity: Sensitivity;
  dataClass: DataClass;
  title: string;
  handed: boolean;
  extra?: Record<string, unknown>;
}

const SAMPLE_ITEMS: ItemSpec[] = [
  { kind: "document", scope: "stakeholder:restricted", sensitivity: "restricted", dataClass: "restricted", title: "Synthetic restricted letter", handed: true, extra: { restrictedMarking: "RESTRICTED – SYNTHETIC", letterText: "Restricted letter wording RESTRICTED-LETTER-001." } },
  { kind: "directory-change", scope: "stakeholder:policy", sensitivity: "general", dataClass: "general-personal", title: "Synthetic directory role change", handed: true, extra: { change: "role-change" } },
  { kind: "directory-change", scope: "stakeholder:policy", sensitivity: "general", dataClass: "general-personal", title: "Synthetic directory move", handed: true, extra: { change: "move" } },
  { kind: "policy-item", scope: "stakeholder:policy", sensitivity: "general", dataClass: "public", title: "Synthetic policy item", handed: true },
  { kind: "consultation", scope: "stakeholder:policy", sensitivity: "general", dataClass: "public", title: "Synthetic consultation", handed: true },
  { kind: "submission", scope: "stakeholder:engagement", sensitivity: "general", dataClass: "general-personal", title: "Synthetic consultation submission", handed: true },
];

const PROBE_TARGETS: Array<{ door: DoorId; kind: ItemKind; scope: string }> = [
  { door: "records-interface", kind: "interaction", scope: "stakeholder:engagement" },
  { door: "document-links", kind: "document", scope: "stakeholder:policy" },
  { door: "reports", kind: "export", scope: "stakeholder:policy" },
  { door: "assistant", kind: "transcript", scope: "stakeholder:network" },
  { door: "backend-for-frontend", kind: "commitment", scope: "stakeholder:engagement" },
  { door: "connector-endpoints", kind: "meeting", scope: "stakeholder:network" },
  { door: "webhook-entry-point", kind: "submission", scope: "stakeholder:policy" },
];

/** The sample and probe items follow the 18 working items. */
const FIRST_SIMULATION_ITEM = 19;

function buildItem(spec: ItemSpec, number: number, body: string): SimulationItem {
  const itemId = `PACK-ITEM-${String(number).padStart(3, "0")}`;
  const base = { itemId, title: `${spec.title} ${number}`, body, sender: "PERSON-001", recipient: "PERSON-002", ...spec.extra };
  // Footer for every written kind (SYN-SAF-10); a letter also carries the watermark.
  const isLetter = spec.extra !== undefined && "letterText" in spec.extra;
  const written = spec.kind === "directory-change" ? addSimulatedMarking("meeting", base) : addSimulatedMarking("document", base);
  const form = isLetter ? addSimulatedMarking("letter", written) : written;
  return {
    itemId,
    kind: spec.kind,
    scope: spec.scope,
    sensitivity: spec.sensitivity,
    dataClass: spec.dataClass,
    realInterfaceForm: form,
    mockSeedForm: form,
    simulatedMarking: true,
    rebasingRuleId: "rebasing-t",
    ...(spec.handed ? { handedItem: true } : {}),
  };
}

/**
 * Eighteen plain working items, PACK-ITEM-001 to 018, for scenarios that need "some item" to send. The Local pack
 * (F-048) has none in this id form, and the scenario contract names items as PACK-ITEM-nnn.
 */
const WORKING_KINDS: ItemKind[] = ["email", "document", "transcript", "meeting", "interaction", "commitment", "risk", "issue", "export"];
const WORKING_ITEM_COUNT = 18;

function buildWorkingItems(): SimulationItem[] {
  return Array.from({ length: WORKING_ITEM_COUNT }, (_, index) => {
    const spec: ItemSpec = {
      kind: WORKING_KINDS[index % WORKING_KINDS.length], scope: "stakeholder:general", sensitivity: "general", dataClass: "general",
      title: "Synthetic working thread", handed: false,
    };
    return buildItem(spec, index + 1, "Procedural simulated working context.");
  });
}

function buildItems(): { items: SimulationItem[]; targets: ProbeTarget[] } {
  const items = [...buildWorkingItems(), ...SAMPLE_ITEMS.map((spec, index) => buildItem(spec, FIRST_SIMULATION_ITEM + index, "Procedural simulated working context."))];
  const targets = PROBE_TARGETS.map((target, index): ProbeTarget => {
    const number = FIRST_SIMULATION_ITEM + SAMPLE_ITEMS.length + index;
    const spec: ItemSpec = {
      kind: target.kind, scope: target.scope, sensitivity: "sensitive", dataClass: "sensitive",
      title: `Synthetic probe target for ${target.door}`, handed: false,
    };
    items.push(buildItem(spec, number, `Probe target body ${number}.`));
    return { door: target.door, itemId: `PACK-ITEM-${String(number).padStart(3, "0")}`, itemScope: target.scope, itemSensitivity: "sensitive" };
  });
  return { items, targets };
}

function answerKeyFor(item: SimulationItem): AnswerKeyRecord {
  return {
    itemId: item.itemId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    extractedPeople: ["PERSON-001", "PERSON-002"],
    extractedOrganisations: ["ORG-ACT", "ORG-EVO"],
    roles: ["policy setter", "engagement lead"],
    interactionType: item.kind,
    topics: ["simulation sample"],
    sentiment: null,
    decisions: [],
    commitments: [],
    issues: [],
    risks: [],
    seededBackends: [],
    expectedConnectorResults: ["content and answer key match"],
  };
}

/** Builds the simulation cast file, the test-only target seed and the answer-key additions. Deterministic. */
export function buildSimulationCast(input: {
  packId: string;
  packVersion: string;
  names: SimulationNameSource;
}): SimulationCastBuild {
  const people = buildPeople(input.names);
  const { items, targets } = buildItems();
  const cast: SimulationCastFile = {
    packId: input.packId,
    packVersion: input.packVersion,
    marker: "SIMULATED DATA",
    screening: input.names.listKind === "test list" ? "screened against a test list only" : "screened against a real list",
    people,
    probe: {
      serviceIdentity: { identityId: "retail-probe-service", personaId: "MOCK-RETAIL-PROBE-SERVICE", scope: RETAIL_FACING_SCOPE },
      userIds: people.filter((person) => person.role === "retail-probe-user").map((person) => person.personId),
      targets,
    },
    items,
  };
  const testOnlyTarget = { ...cast, items: items.filter((item) => item.handedItem === true) };
  return { cast, testOnlyTarget, answerKey: items.map(answerKeyFor) };
}

/** One directory account of the identity seed, as the F-009 cast additions read it. */
export interface DirectoryCastAccount {
  directoryObjectId: string;
  userPrincipalName: string;
  displayName: string;
  accountEnabled: boolean;
  /** The seeded UST support administrators (`ust-support-administrator`) keep their cast role. */
  isSupportAdministrator: boolean;
}

/**
 * F-009 CR-F009-05: adds to the cast each directory account a scenario plays a planned change or an elevation for,
 * after F-043's nine people, in the order given, numbered on from them. Each is the seed's own account: its address,
 * its invented name (already reviewed with the identity seed) and its account state. No person is made up here.
 * An account already in the cast by address is not added twice.
 */
export function withDirectoryCastAdditions(build: SimulationCastBuild, accounts: readonly DirectoryCastAccount[]): SimulationCastBuild {
  const people = [...build.cast.people];
  for (const account of accounts) {
    if (people.some((person) => person.address === account.userPrincipalName)) continue;
    const number = personNumber(people.length);
    people.push({
      personId: `PERSON-${number}`,
      inventedName: account.displayName,
      side: "client",
      address: account.userPrincipalName,
      role: account.isSupportAdministrator ? "support-administrator" : "directory-change-user",
      scope: "stakeholder:general",
      sensitivity: "general",
      personaId: `MOCK-PERSON-${number}`,
      accountState: account.accountEnabled ? "active" : "inactive",
    });
  }
  return { ...build, cast: { ...build.cast, people }, testOnlyTarget: { ...build.testOnlyTarget, people } };
}
