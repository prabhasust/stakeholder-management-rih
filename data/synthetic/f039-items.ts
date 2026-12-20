// F-039 pack items (data-model section 8; FR-028 to FR-031; CR-F039-04): the Dynamics 365 accounts and contacts (SYS-015),
// the Power App calls (SYS-024) and the portal submissions (SYS-019). Every item is built from the cast, the organisations
// and the seeded users the pack already holds, so no new name or person is made up (FR-029).
import { computePermittedViewers } from "./seed-access";
import type { SeededUser } from "./seeded-users";
import type { OrganisationReference, PackItem, Sensitivity, SyntheticPerson } from "./types";

export const DYNAMICS_TARGET = "SYS-015";
export const PORTAL_TARGET = "SYS-019";
export const APP_TARGET = "SYS-024";
export const F039_KINDS = ["dynamics-account", "dynamics-contact", "power-app-call", "portal-submission"] as const;
export type F039Kind = (typeof F039_KINDS)[number];
export const isF039Kind = (kind: string): kind is F039Kind => (F039_KINDS as readonly string[]).includes(kind);

/** The one reader of the portal table: the CON-21 service identity (data-model section 8). */
export const SERVICE_VIEWER = "SERVICE-CON-21";
/**
 * Who a pack item names as its viewers: the two mock personas, like every other ordinary pack item (tests/unit/access-plants.test.ts).
 * Who may really see a record is decided when the seed is derived (`seedViewersOf`), so no one's access is widened by this.
 */
const PACK_VIEWERS = ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"];
/** The consultation every submission is made to (PSB-01): F-037's open consultation. */
export const OPEN_CONSULTATION_ID = "PACK-ITEM-730001";

/** PSB-02: six procedural wordings. None states a decision, a price, a date or a position as fact (SYN-SAF-03, SYN-SAF-04). */
export const F039_SUBMISSION_TEMPLATES: readonly string[] = [
  "Asks for the closing date of the consultation to be confirmed.",
  "Asks whether the consultation papers are available in an accessible format.",
  "Asks how a supporting document can be attached to a submission.",
  "Asks for an acknowledgement that the submission has been received.",
  "Asks which team to contact about a question on the consultation process.",
  "Asks how further questions should be sent to the contact officer.",
];

const CONTACTS = 40;
const SUBMISSIONS = 30;
const CALLS_PER_ACTION = 5;
const OUT_OF_DATE_TITLES = 2;
const ACCESS_PLANTS = 2;
const ACTIONS = ["list-stakeholders", "read-person", "read-organisation", "list-organisation-people"] as const;
/** The alias whose role does not grant `view`, so four calls are refused (PCB-01). */
const NO_VIEW_ALIAS = "SEED-USER-006";
const VIEW_ALIASES = ["SEED-USER-001", "SEED-USER-002", "SEED-USER-003", "SEED-USER-004", "SEED-USER-005"];
const MINUTES_PER_DAY = 1440;

export interface F039Inputs {
  organisations: readonly OrganisationReference[];
  people: readonly SyntheticPerson[];
  users: readonly SeededUser[];
  aliases: ReadonlyArray<{ aliasId: string; hubUserId: string }>;
  /** The hub's own person and organisation rows, whose ids a Power App call may name (FR-029). */
  hubItems: readonly PackItem[];
}

const uuid = (guid: string, number: number): string => `5eed${guid}-0000-4000-8000-${String(number).padStart(12, "0")}`;
const accountUuid = (number: number) => uuid("0391", number);
const contactUuid = (number: number) => uuid("0392", number);
const submissionUuid = (number: number) => uuid("0393", number);
const itemId = (block: number, number: number) => `PACK-ITEM-39${block}${String(number).padStart(3, "0")}`;

/** The viewers a mock seed holds for a pack item (data-model section 8): the seeded users cleared for it, or the CON-21 service identity for a submission. */
export function seedViewersOf(item: Pick<PackItem, "kind" | "scope" | "sensitivity">): string[] {
  return item.kind === "portal-submission" ? [SERVICE_VIEWER] : computePermittedViewers(item.scope, item.sensitivity);
}

function hubUserOf(inputs: F039Inputs, aliasId: string): string {
  const row = inputs.aliases.find((alias) => alias.aliasId === aliasId);
  if (!row) throw new Error(`pack-check-failed f039-alias ${aliasId}`);
  return row.hubUserId;
}

const governmentPeople = (inputs: F039Inputs): SyntheticPerson[] => inputs.people.filter((person) => person.personKind === "government");
const stakeholderOrganisations = (inputs: F039Inputs): OrganisationReference[] => inputs.organisations.filter((organisation) => organisation.isStakeholderOrganisation);

/** The shared part of every item. `dataClass` is the class the item's fields are classed as. */
function baseItem(fields: {
  id: string; kind: F039Kind; target: string; scope: string; sensitivity: Sensitivity; dataClass: PackItem["dataClass"];
  responsiblePersonId: string; permittedViewers: string[]; dateOffsetDays: number;
  realInterfaceForm: Record<string, unknown>; mockSeedForm: Record<string, unknown>;
}): PackItem {
  return {
    itemId: fields.id, kind: fields.kind, scope: fields.scope, sensitivity: fields.sensitivity, dataClass: fields.dataClass,
    responsiblePersonId: fields.responsiblePersonId, permittedViewers: fields.permittedViewers,
    dateOffsetDays: fields.dateOffsetDays, rebasingRuleId: "rebasing-t", sentiment: null, simulatedMarking: true,
    seedTargets: [fields.target], realInterfaceForm: fields.realInterfaceForm, mockSeedForm: fields.mockSeedForm,
  };
}

/** The account id each stakeholder organisation has in Dynamics 365, in organisation order. */
function accountIds(inputs: F039Inputs): Map<string, string> {
  return new Map(stakeholderOrganisations(inputs).map((organisation, index) => [organisation.organisationId, accountUuid(index + 1)]));
}

function accountItems(inputs: F039Inputs): PackItem[] {
  const owner = hubUserOf(inputs, "SEED-USER-004");
  const ids = accountIds(inputs);
  return stakeholderOrganisations(inputs).map((organisation, index) => {
    // The pack holds no work location or website for an organisation, so both are left empty rather than made up.
    const form = { accountid: ids.get(organisation.organisationId) as string, name: organisation.officialName, websiteurl: null, address1_city: null };
    return baseItem({
      id: itemId(0, index + 1), kind: "dynamics-account", target: DYNAMICS_TARGET, scope: "network", sensitivity: "general", dataClass: "general",
      responsiblePersonId: owner, permittedViewers: PACK_VIEWERS, dateOffsetDays: -(index + 1),
      realInterfaceForm: form, mockSeedForm: { ...form, organisationId: organisation.organisationId },
    });
  });
}

/** DSB-03: the first two contacts whose organisation has another government person get that person's title, an existing one. */
function outOfDateTitles(people: readonly SyntheticPerson[]): Map<string, string> {
  const titles = new Map<string, string>();
  for (const person of people) {
    if (titles.size === OUT_OF_DATE_TITLES) break;
    const other = people.find((candidate) => candidate.organisationId === person.organisationId && candidate.position !== person.position);
    if (other) titles.set(person.personId, other.position);
  }
  return titles;
}

/** The contacts that are access plants (DSB-04): the last two in cast order. Network and sensitive, so a general-level user cannot see them. */
const plantedContacts = (people: readonly SyntheticPerson[]): Set<string> => new Set(people.slice(-ACCESS_PLANTS).map((person) => person.personId));

/** The emails are derived from the cast's person id, in the simulated government domain, so no address is made up. */
const workEmailOf = (person: SyntheticPerson): string => `${person.personId.toLowerCase()}@gov-sim.example`;

function contactItems(inputs: F039Inputs): PackItem[] {
  const people = governmentPeople(inputs);
  if (people.length !== CONTACTS) throw new Error(`pack-check-failed f039-contacts expected ${CONTACTS}, found ${people.length}`);
  const owner = hubUserOf(inputs, "SEED-USER-004");
  const accounts = accountIds(inputs);
  const stale = outOfDateTitles(people);
  const planted = plantedContacts(people);
  return people.map((person, index) => {
    const isPlanted = planted.has(person.personId);
    const sensitivity: Sensitivity = isPlanted ? "sensitive" : "general";
    // The work phone is left empty: no approved fictional number range is supplied (phone-safety.ts).
    const form = {
      contactid: contactUuid(index + 1), fullname: person.inventedName, jobtitle: stale.get(person.personId) ?? person.position,
      emailaddress1: workEmailOf(person), telephone1: null, _parentcustomerid_value: accounts.get(person.organisationId) ?? null,
    };
    return baseItem({
      id: itemId(1, index + 1), kind: "dynamics-contact", target: DYNAMICS_TARGET, scope: "network", sensitivity, dataClass: "general-personal",
      responsiblePersonId: owner, permittedViewers: PACK_VIEWERS, dateOffsetDays: -(index + 1),
      realInterfaceForm: form, mockSeedForm: { ...form, personId: person.personId },
    });
  });
}

/** The hub person and organisation rows a call may name, by the id their own table gives them. */
function hubRowIds(inputs: F039Inputs, kind: "person" | "organisation", column: string): string[] {
  return inputs.hubItems
    .filter((item) => item.kind === kind && item.sensitivity === "general" && typeof item.mockSeedForm[column] === "string")
    .map((item) => String(item.mockSeedForm[column]));
}

function callQuery(action: (typeof ACTIONS)[number], position: number, inputs: F039Inputs): Record<string, unknown> {
  const persons = hubRowIds(inputs, "person", "contactid");
  const organisations = hubRowIds(inputs, "organisation", "accountid");
  if (action === "list-stakeholders") return { pageSize: 10 + position };
  if (action === "read-person") return { id: persons[position % persons.length], kind: "person" };
  if (action === "read-organisation") return { id: organisations[position % organisations.length], kind: "organisation" };
  return { id: organisations[position % organisations.length], pageSize: 10 + position };
}

/** PCB-01: five calls for each of the four offered actions; the first call of each action is by the user whose role grants no view. */
function callItems(inputs: F039Inputs): PackItem[] {
  return ACTIONS.flatMap((action, actionIndex) => Array.from({ length: CALLS_PER_ACTION }, (_, position) => {
    const number = actionIndex * CALLS_PER_ACTION + position + 1;
    const userAlias = position === 0 ? NO_VIEW_ALIAS : (VIEW_ALIASES[(number + position) % VIEW_ALIASES.length] as string);
    const form = { callId: `PAC-${String(number).padStart(2, "0")}`, userAlias, actionId: action, query: callQuery(action, position, inputs) };
    return baseItem({
      id: itemId(2, number), kind: "power-app-call", target: APP_TARGET, scope: "hub-wide", sensitivity: "general", dataClass: "general",
      responsiblePersonId: hubUserOf(inputs, userAlias), permittedViewers: PACK_VIEWERS, dateOffsetDays: -(CALLS_PER_ACTION * ACTIONS.length + 1 - number),
      realInterfaceForm: form, mockSeedForm: { ...form },
    });
  }));
}

/** PSB-01: one submission from each of the first 30 government people, in cast order, to the open consultation. */
function submissionItems(inputs: F039Inputs): PackItem[] {
  const owner = hubUserOf(inputs, "SEED-USER-004");
  return governmentPeople(inputs).slice(0, SUBMISSIONS).map((person, index) => {
    const dateOffsetDays = -(SUBMISSIONS - index);
    const form = {
      srih_consultationsubmissionid: submissionUuid(index + 1), srih_consultationreference: OPEN_CONSULTATION_ID,
      srih_submittername: person.inventedName, srih_submissiontext: F039_SUBMISSION_TEMPLATES[index % F039_SUBMISSION_TEMPLATES.length] as string,
      // Nine in the morning of the item's day, as minutes from T, so the list order is the cast order.
      createdonOffsetMinutes: dateOffsetDays * MINUTES_PER_DAY + 9 * 60,
    };
    return baseItem({
      id: itemId(3, index + 1), kind: "portal-submission", target: PORTAL_TARGET, scope: "hub-wide", sensitivity: "general", dataClass: "general-personal",
      responsiblePersonId: owner, permittedViewers: PACK_VIEWERS, dateOffsetDays,
      realInterfaceForm: form, mockSeedForm: { ...form, personId: person.personId },
    });
  });
}

/** All 100 items: 10 accounts, 40 contacts, 20 calls and 30 submissions. The fault fixtures are the seeds' own and are not here. */
export function createF039Items(inputs: F039Inputs): PackItem[] {
  return [...accountItems(inputs), ...contactItems(inputs), ...callItems(inputs), ...submissionItems(inputs)];
}

/** The two seeded users the access plants are named for: U1 cannot see them, U2 can (data-model section 8). */
export function accessPlantUsers(inputs: F039Inputs): { hiddenFrom: string; visibleTo: string } {
  const hidden = inputs.users.find((user) => user.scopes.includes("network") && user.clearance.network === "general");
  if (!hidden) throw new Error("pack-check-failed f039-plant-user: no seeded user holds the network scope at the general level");
  return { hiddenFrom: hidden.hubUserId, visibleTo: hubUserOf(inputs, "SEED-USER-001") };
}

export { outOfDateTitles, plantedContacts };
