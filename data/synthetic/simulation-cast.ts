// Simulation cast for F-043 (FR-032, PD-06, PD-07): the invented people, the retail-side probe identity and users,
// the items the sample scenarios and the probe use, and the probe's seven target items.
// Built by script from the F-003 cast, never by hand (SYN-SEED-01). No agent-written prose: every text is a template.
import { addSimulatedMarking } from "./simulated-markings";
import type { AnswerKeyRecord, Sensitivity, SyntheticPerson } from "./types";

export type DoorId =
  | "records-interface" | "document-links" | "reports" | "assistant"
  | "backend-for-frontend" | "connector-endpoints" | "webhook-entry-point";
type Side = "client" | "government";
type PersonRole = "engager" | "approver" | "support-administrator" | "pam-approver" | "retail-probe-user" | "official";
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
  screening: "not-screened";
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

/** The roles of the six new people, in the order they take the next person numbers (PD-06). */
const NEW_PEOPLE: Array<{ role: PersonRole; side: Side; scope: string; address: string }> = [
  { role: "official", side: "government", scope: "stakeholder:policy", address: "official.004@gov-sim.example" },
  { role: "support-administrator", side: "client", scope: "stakeholder:engagement", address: "sim.support01@evo-sim.example" },
  { role: "pam-approver", side: "client", scope: "stakeholder:engagement", address: "sim.approver01@evo-sim.example" },
  { role: "retail-probe-user", side: "client", scope: RETAIL_FACING_SCOPE, address: "sim.retail01@evo-sim.example" },
  { role: "retail-probe-user", side: "client", scope: RETAIL_FACING_SCOPE, address: "sim.retail02@evo-sim.example" },
  { role: "retail-probe-user", side: "client", scope: RETAIL_FACING_SCOPE, address: "sim.retail03@evo-sim.example" },
];

/** The existing F-003 people keep their ids; PERSON-003 is the joiner, so its identity account starts inactive (CHK020). */
const EXISTING_PEOPLE: Array<{ role: PersonRole; side: Side; address: string; accountState: "active" | "inactive" }> = [
  { role: "official", side: "government", address: "official.001@gov-sim.example", accountState: "active" },
  { role: "engager", side: "client", address: "sim.engager01@evo-sim.example", accountState: "active" },
  { role: "engager", side: "client", address: "sim.engager02@evo-sim.example", accountState: "inactive" },
];

const personNumber = (index: number): string => String(index + 1).padStart(3, "0");

/** Pairs each cast given name with each cast family name; the pairs the cast already uses are skipped. */
function unusedNamePairs(cast: readonly SyntheticPerson[]): string[] {
  const used = new Set(cast.map((person) => person.inventedName));
  const given = [...new Set(cast.map((person) => person.inventedName.split(" ")[0]))];
  const family = [...new Set(cast.map((person) => person.inventedName.split(" ")[1]))];
  return given.flatMap((first) => family.map((last) => `${first} ${last}`)).filter((name) => !used.has(name));
}

function buildPeople(syntheticPersons: readonly SyntheticPerson[]): SimulationPerson[] {
  const existing = syntheticPersons.slice(0, EXISTING_PEOPLE.length).map((person, index): SimulationPerson => ({
    personId: person.personId,
    inventedName: person.inventedName,
    side: EXISTING_PEOPLE[index].side,
    address: EXISTING_PEOPLE[index].address,
    role: EXISTING_PEOPLE[index].role,
    scope: person.scope,
    sensitivity: person.sensitivity,
    personaId: `MOCK-PERSON-${personNumber(index)}`,
    accountState: EXISTING_PEOPLE[index].accountState,
  }));
  const names = unusedNamePairs(syntheticPersons);
  const added = NEW_PEOPLE.map((person, offset): SimulationPerson => {
    const index = existing.length + offset;
    return {
      personId: `PERSON-${personNumber(index)}`,
      inventedName: names[offset],
      side: person.side,
      address: person.address,
      role: person.role,
      scope: person.scope,
      sensitivity: "general",
      personaId: `MOCK-PERSON-${personNumber(index)}`,
      accountState: "active",
    };
  });
  return [...existing, ...added];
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

/** Item numbers continue after the 18 F-003 items. */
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

function buildItems(): { items: SimulationItem[]; targets: ProbeTarget[] } {
  const items = SAMPLE_ITEMS.map((spec, index) => buildItem(spec, FIRST_SIMULATION_ITEM + index, "Procedural simulated working context."));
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
  syntheticPersons: readonly SyntheticPerson[];
}): SimulationCastBuild {
  const people = buildPeople(input.syntheticPersons);
  const { items, targets } = buildItems();
  const cast: SimulationCastFile = {
    packId: input.packId,
    packVersion: input.packVersion,
    marker: "SIMULATED DATA",
    screening: "not-screened",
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
