// F-014 T014 (FR-029, FR-030, FR-032, FR-033; DEC-F014-15): the stakeholder register's records for the records seed
// (SYS-006). One organisation record for each organisation and unit of the organisation reference file (the client
// left out: it is not a stakeholder organisation), one external person record for each government-cast person, and
// the FR-030 cases the plan in data/synthetic/config/register-plan.json lists. No internal person is made here: the
// directory sync makes them from the identity seed (DEC-F014-15). Every value is invented; the same inputs always give
// the same items.
import { readFileSync } from "node:fs";
import {
  hubDaysBeforeT, hubRowId, makeHubRecordItem, recordOwnerFor, recordOwnerOfBothScopes, referenceRowPlacement,
  STAKEHOLDER_GROUP_ID, type Placement, type RecordPerson,
} from "./hub-records";
import { seededUsers } from "./seeded-users";
import type { PackItem, Sensitivity } from "./types";

// ---------------------------------------------------------------------------------------------
// Inputs

interface PlacementPlan { scope: string; sensitivity: Sensitivity }
interface OwnerPlan {
  stakeholder: { personId?: string; organisation?: string };
  primary: string | null;
  secondary: string[];
  ended?: Array<{ type: "primary-owner" | "secondary"; user: string; startDaysBeforeT: number; endDaysBeforeT: number }>;
  primarySinceDaysBeforeT?: number;
}
export interface TestUserProfile { role?: string; scope?: string; clearance?: Sensitivity; clearanceBelow?: Sensitivity; pick: number }
export interface RegisterPlanCase { caseId: string; frItem: number; kind: string; testUsers: string[]; focus?: string; focusPersonId?: string; input?: string }
export interface DuplicateInput {
  inputId: string; kind: "person" | "organisation"; reason: string; likePersonId?: string; unit?: string; sameEmail?: boolean; lookAlikeOf?: string; likeOrganisation?: string;
}
export interface RegisterPlan {
  organisationPlacement: { default: PlacementPlan; byName: Record<string, PlacementPlan> };
  unitParents: Array<{ unit: string; organisationId: string; parentUnit: string }>;
  rename: { organisationId: string; unit: string; newName: string; daysBeforeT: number };
  referenceValues: {
    retiredStakeholderGroup: { name: string; heldBy: string };
    retiredRole: { name: string; side: string };
    organisationTypeParent: string;
    organisationStatusParent: string;
    organisationTypes: Array<{ name: string; active: boolean; heldBy?: string }>;
    organisationStatuses: Array<{ name: string; active: boolean }>;
  };
  personStatus: { moved: string[]; left: string[] };
  unverified: { people: string[]; organisations: string[] };
  archived: { people: string[]; organisations: string[] };
  canary: { personId: string; phrase: string };
  interactions: Array<{ key: string; subject: string; placement: PlacementPlan; status: string; daysBeforeT: number }>;
  links: Array<{ personId: string; interaction: string; role: string }>;
  owners: OwnerPlan[];
  titleChange: { newTitle: string };
  duplicateInputs: DuplicateInput[];
  testUserProfiles: Record<string, TestUserProfile>;
  cases: RegisterPlanCase[];
}

export interface OrganisationReference { organisationId: string; officialName: string; parent: string | null; inventedUnits?: string[]; isStakeholderOrganisation: boolean }
export interface CastPerson { personId: string; personKind: string; organisationId: string; unit: string; position: string; inventedName: string }

export interface RegisterInputs { plan: RegisterPlan; organisations: readonly OrganisationReference[]; cast: readonly CastPerson[] }

export const REGISTER_PLAN_PATH = "data/synthetic/config/register-plan.json";
const ORGANISATIONS_PATH = "data/synthetic/organisations/organisations.json";
// The generated pack's cast, for a caller (a test) that does not pass the cast the generator has just built.
const GENERATED_PACK_PATH = "data/synthetic/generated/pack.json";

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

export function loadRegisterInputs(cast?: readonly CastPerson[]): RegisterInputs {
  return {
    plan: readJson<RegisterPlan>(REGISTER_PLAN_PATH),
    organisations: readJson<OrganisationReference[]>(ORGANISATIONS_PATH),
    cast: cast ?? readJson<{ syntheticPersons: CastPerson[] }>(GENERATED_PACK_PATH).syntheticPersons,
  };
}

// ---------------------------------------------------------------------------------------------
// Numbers and fixed identifiers

/** Register rows are numbered from 3001, clear of every earlier feature's rows. */
const FIRST = 3001;
const ARCHIVED = 1;
const SIMULATION_GOVERNMENT_DOMAIN = "gov-sim.example";

// The four stakeholder roles of hub-records.ts, rows 1 to 4, by name.
const STAKEHOLDER_ROLE_NUMBER: Record<string, number> = { Owner: 1, "Policy setter": 2, Regulator: 3, "Customer / developer": 4 };
export const RETIRED_ROLE_ID = hubRowId("role", FIRST);
export const RETIRED_GROUP_ID = hubRowId("stakeholder-group", FIRST);

function roleIdOf(name: string, plan: RegisterPlan): string {
  if (name === plan.referenceValues.retiredRole.name) return RETIRED_ROLE_ID;
  const number = STAKEHOLDER_ROLE_NUMBER[name];
  if (number === undefined) throw new Error(`register-plan-unknown-role ${name}`);
  return hubRowId("role", number);
}

const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const higherOf = (first: Sensitivity, second: Sensitivity) => (LEVELS.indexOf(first) >= LEVELS.indexOf(second) ? first : second);
const isoDate = (daysBeforeT: number) => hubDaysBeforeT(daysBeforeT).slice(0, 10);

// ---------------------------------------------------------------------------------------------
// Test users: each plan profile resolves to a seeded hub user, the lowest hub user id that fits (as the aliases do)

const BUSINESS_VIEW_ROLES = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];

export function resolveTestUser(profileKey: string, people: readonly RecordPerson[], plan: Pick<RegisterPlan, "testUserProfiles">): RecordPerson {
  const profile = plan.testUserProfiles[profileKey];
  if (!profile) throw new Error(`register-plan-unknown-test-user ${profileKey}`);
  const fits = people.filter((person) => {
    if (profile.role && !person.roles.includes(profile.role)) return false;
    if (!profile.role && !person.roles.some((role) => BUSINESS_VIEW_ROLES.includes(role))) return false;
    if (profile.scope && !person.scopes.includes(profile.scope)) return false;
    const held = profile.scope ? person.clearance[profile.scope] : undefined;
    if (profile.clearance && held !== profile.clearance) return false;
    if (profile.clearanceBelow && (held === undefined || LEVELS.indexOf(held) >= LEVELS.indexOf(profile.clearanceBelow))) return false;
    return true;
  }).sort((first, second) => first.hubUserId.localeCompare(second.hubUserId));
  const chosen = fits[profile.pick];
  if (!chosen) throw new Error(`register-plan-no-seeded-user ${profileKey}`);
  return chosen;
}

// ---------------------------------------------------------------------------------------------
// The organisation and person records the register is built on

export interface RegisterOrganisation { number: number; referenceName: string; name: string; organisationId: string; isUnit: boolean; parentNumber?: number; placement: PlacementPlan }
export interface RegisterPerson { number: number; cast: CastPerson; unitNumber: number; placement: PlacementPlan }

/** The register's organisations, in reference-file order: each organisation, then its units. */
export function registerOrganisations(inputs: RegisterInputs): RegisterOrganisation[] {
  const { plan } = inputs;
  const inRegister = inputs.organisations.filter((entry) => entry.isStakeholderOrganisation || inputs.organisations.some((other) => other.parent === entry.organisationId));
  const placementOf = (name: string) => plan.organisationPlacement.byName[name] ?? plan.organisationPlacement.default;
  const rows: RegisterOrganisation[] = [];
  for (const entry of inRegister) {
    rows.push({ number: FIRST + rows.length, referenceName: entry.officialName, name: entry.officialName, organisationId: entry.organisationId, isUnit: false, placement: placementOf(entry.officialName) });
    for (const unit of entry.inventedUnits ?? []) {
      const renamed = plan.rename.organisationId === entry.organisationId && plan.rename.unit === unit;
      rows.push({ number: FIRST + rows.length, referenceName: unit, name: renamed ? plan.rename.newName : unit, organisationId: entry.organisationId, isUnit: true, placement: placementOf(unit) });
    }
  }
  // Parents: an organisation's from the reference file; a unit's is its organisation, or the unit the plan names.
  const organisationNumber = (organisationId: string) => rows.find((row) => !row.isUnit && row.organisationId === organisationId)?.number;
  for (const row of rows) {
    if (!row.isUnit) {
      const parent = inputs.organisations.find((entry) => entry.organisationId === row.organisationId)?.parent;
      row.parentNumber = parent ? organisationNumber(parent) : undefined;
      continue;
    }
    const parentUnit = plan.unitParents.find((entry) => entry.organisationId === row.organisationId && entry.unit === row.referenceName)?.parentUnit;
    row.parentNumber = parentUnit
      ? rows.find((candidate) => candidate.isUnit && candidate.organisationId === row.organisationId && candidate.referenceName === parentUnit)?.number
      : organisationNumber(row.organisationId);
  }
  return rows;
}

/** One external person per government-cast person, at the unit the cast names, with the unit's placement. */
export function registerPeople(inputs: RegisterInputs, organisations = registerOrganisations(inputs)): RegisterPerson[] {
  const government = inputs.cast.filter((person) => person.personKind === "government").sort((first, second) => first.personId.localeCompare(second.personId));
  return government.map((cast, index) => {
    const unit = organisations.find((row) => row.isUnit && row.organisationId === cast.organisationId && row.referenceName === cast.unit);
    if (!unit) throw new Error(`register-cast-unit-not-found ${cast.personId}`);
    return { number: FIRST + index, cast, unitNumber: unit.number, placement: unit.placement };
  });
}

/** Given and family name of a cast name: the first word, then the rest. */
export function namePartsOf(inventedName: string): { given: string; family: string } {
  const [given, ...rest] = inventedName.trim().split(/\s+/);
  return { given, family: rest.join(" ") };
}

/** A work email on the government simulation domain, made from the cast name. */
export function workEmailOf(inventedName: string): string {
  const { given, family } = namePartsOf(inventedName);
  const part = (value: string) => value.toLowerCase().replace(/[^a-z]/g, "");
  return `${part(given)}.${part(family)}@${SIMULATION_GOVERNMENT_DOMAIN}`;
}

// ---------------------------------------------------------------------------------------------
// Items

interface Built { items: PackItem[]; inventedNameItemIds: string[] }

function ownerPlanFor(plan: RegisterPlan, key: { personId?: string; organisation?: string }): OwnerPlan | undefined {
  return plan.owners.find((owner) => (key.personId !== undefined && owner.stakeholder.personId === key.personId) || (key.organisation !== undefined && owner.stakeholder.organisation === key.organisation));
}

/** The responsible person: the current primary owner the plan names, or else the scope's owner (hub-records.ts). */
function responsibleOf(placement: PlacementPlan, owners: OwnerPlan | undefined, people: readonly RecordPerson[], plan: RegisterPlan): RecordPerson {
  if (owners?.primary) return resolveTestUser(owners.primary, people, plan);
  return placement.scope === "hub-wide" ? recordOwnerOfBothScopes(people) : recordOwnerFor(placement.scope, people);
}

function build(people: readonly RecordPerson[], inputs: RegisterInputs): Built {
  const { plan } = inputs;
  const items: PackItem[] = [];
  const inventedNameItemIds: string[] = [];
  const placed = (placement: PlacementPlan, responsible: RecordPerson, daysBeforeT: number): Placement => ({
    scope: placement.scope, sensitivity: placement.sensitivity, responsiblePersonId: responsible.hubUserId, dateOffset: -daysBeforeT,
  });

  // Reference values (configuration rows, hub-wide): the retired group and role, and the two classification lists. The
  // date offset counts from the register's first row, so it stays within the pack's two years (local-pack schema).
  const reference = (number: number) => referenceRowPlacement(people, number - FIRST + 1);
  const retiredGroup = makeHubRecordItem("stakeholder-group", FIRST, {
    srih_name: plan.referenceValues.retiredStakeholderGroup.name, srih_description: "A retired stakeholder group still held by a record (F-014 FR-030 item 11)", srih_active: false,
  }, reference(FIRST), "general");
  const retiredRole = makeHubRecordItem("role", FIRST, {
    srih_name: plan.referenceValues.retiredRole.name, srih_side: plan.referenceValues.retiredRole.side, srih_description: "A retired stakeholder role still held by a link (F-014 FR-030 item 11)", srih_active: false, srih_order: 99,
  }, reference(FIRST), "general");
  items.push(retiredGroup, retiredRole);
  inventedNameItemIds.push(retiredGroup.itemId, retiredRole.itemId);

  let categoryNumber = FIRST;
  const categoryIdOf = new Map<string, string>();
  const addCategory = (name: string, active: boolean, parentId?: string) => {
    const item = makeHubRecordItem("category", categoryNumber, { srih_name: name, srih_active: active, ...(parentId ? { _srih_parent_value: parentId } : {}) }, reference(categoryNumber), "general");
    items.push(item);
    inventedNameItemIds.push(item.itemId);
    categoryNumber += 1;
    return hubRowId("category", categoryNumber - 1);
  };
  const typeParent = addCategory(plan.referenceValues.organisationTypeParent, true);
  for (const value of plan.referenceValues.organisationTypes) categoryIdOf.set(`type|${value.name}`, addCategory(value.name, value.active, typeParent));
  const statusParent = addCategory(plan.referenceValues.organisationStatusParent, true);
  for (const value of plan.referenceValues.organisationStatuses) categoryIdOf.set(`status|${value.name}`, addCategory(value.name, value.active, statusParent));

  const retiredType = plan.referenceValues.organisationTypes.find((value) => !value.active);
  const typeOf = (organisation: RegisterOrganisation) => {
    if (retiredType?.heldBy === organisation.referenceName) return categoryIdOf.get(`type|${retiredType.name}`);
    if (organisation.isUnit) return categoryIdOf.get("type|Office");
    return categoryIdOf.get(organisation.referenceName.includes("Directorate") ? "type|Directorate" : "type|Agency");
  };

  // Organisations and units (FR-029, FR-030 items 1, 2, 3, 7, 8, 11).
  const organisations = registerOrganisations(inputs);
  for (const organisation of organisations) {
    const owners = ownerPlanFor(plan, { organisation: organisation.referenceName });
    const responsible = responsibleOf(organisation.placement, owners, people, plan);
    const renamed = organisation.name !== organisation.referenceName;
    const item = makeHubRecordItem("organisation", organisation.number, {
      name: organisation.name,
      ...(organisation.parentNumber !== undefined ? { _parentaccountid_value: hubRowId("organisation", organisation.parentNumber) } : {}),
      _srih_group_value: plan.referenceValues.retiredStakeholderGroup.heldBy === organisation.referenceName ? RETIRED_GROUP_ID : STAKEHOLDER_GROUP_ID,
      srih_organisationtype: typeOf(organisation), srih_status: categoryIdOf.get("status|Current"),
      // F-033 (CR-F033-06 E): the organisation the plan leaves unverified is the one a migration brought in from ARIA.
      srih_nextreviewdate: "2027-06-01", srih_source: plan.unverified.organisations.includes(organisation.referenceName) ? "aria-extract" : "synthetic pack",
      srih_verified: !plan.unverified.organisations.includes(organisation.referenceName),
      ...(renamed ? { srih_earliername: organisation.referenceName, srih_namechangedon: isoDate(plan.rename.daysBeforeT) } : {}),
      _srih_responsibleperson_value: responsible.hubUserId,
    }, placed(organisation.placement, responsible, organisation.number - FIRST + 1), "general");
    if (plan.archived.organisations.includes(organisation.referenceName)) item.mockSeedForm.statecode = ARCHIVED;
    if (plan.archived.organisations.includes(organisation.referenceName)) item.realInterfaceForm.statecode = ARCHIVED;
    items.push(item);
    if (renamed) inventedNameItemIds.push(item.itemId);
  }

  // External people, one per government-cast person (FR-029; DEC-F014-15; FR-030 items 3, 7, 8, 9).
  const people_ = registerPeople(inputs, organisations);
  for (const person of people_) {
    const owners = ownerPlanFor(plan, { personId: person.cast.personId });
    const responsible = responsibleOf(person.placement, owners, people, plan);
    const { given, family } = namePartsOf(person.cast.inventedName);
    const canary = plan.canary.personId === person.cast.personId ? ` (${plan.canary.phrase} is a planted marker)` : "";
    const status = plan.personStatus.moved.includes(person.cast.personId) ? "moved" : plan.personStatus.left.includes(person.cast.personId) ? "left" : "active";
    const item = makeHubRecordItem("person", person.number, {
      firstname: given, lastname: family, fullname: person.cast.inventedName,
      _parentcustomerid_value: hubRowId("organisation", person.unitNumber), jobtitle: `${person.cast.position}${canary}`,
      srih_branch: person.cast.unit, emailaddress1: workEmailOf(person.cast.inventedName),
      // F-033 (CR-F033-06 E): likewise the unverified person is a migrated one.
      srih_persontype: "external", srih_personstatus: status, srih_source: plan.unverified.people.includes(person.cast.personId) ? "aria-extract" : "synthetic pack",
      srih_verified: !plan.unverified.people.includes(person.cast.personId), _srih_responsibleperson_value: responsible.hubUserId,
    }, placed(person.placement, responsible, person.number - FIRST + 1), "general-personal");
    if (plan.archived.people.includes(person.cast.personId)) {
      item.mockSeedForm.statecode = ARCHIVED;
      item.realInterfaceForm.statecode = ARCHIVED;
    }
    items.push(item);
  }
  const personByCastId = new Map(people_.map((person) => [person.cast.personId, person]));

  // Interactions and links (FR-030 items 4 and 11).
  const interactionNumber = new Map<string, number>();
  plan.interactions.forEach((interaction, index) => {
    const number = FIRST + index;
    interactionNumber.set(interaction.key, number);
    const responsible = responsibleOf(interaction.placement, undefined, people, plan);
    items.push(makeHubRecordItem("interaction", number, {
      srih_subject: interaction.subject, srih_interactiontype: "meeting", srih_occurredat: hubDaysBeforeT(interaction.daysBeforeT),
      srih_sourcetype: "synthetic", srih_status: interaction.status, srih_summary: `${interaction.subject}. Synthetic register case.`,
      _srih_responsibleperson_value: responsible.hubUserId,
    }, placed(interaction.placement, responsible, interaction.daysBeforeT), "sensitive"));
  });
  plan.links.forEach((link, index) => {
    const person = personByCastId.get(link.personId);
    const interaction = plan.interactions.find((candidate) => candidate.key === link.interaction);
    if (!person || !interaction) throw new Error(`register-plan-link-target-missing ${link.personId} ${link.interaction}`);
    // A link is held where both its ends are: one scope, or both when they differ, at the higher level (as hub-records.ts).
    const scope = person.placement.scope === interaction.placement.scope ? person.placement.scope : "network-and-retail-facing";
    const placement = { scope, sensitivity: higherOf(person.placement.sensitivity, interaction.placement.sensitivity) };
    const responsible = responsibleOf(placement, undefined, people, plan);
    items.push(makeHubRecordItem("link", FIRST + index, {
      _srih_person_value: hubRowId("person", person.number), _srih_artefact_value: hubRowId("interaction", interactionNumber.get(link.interaction)!),
      srih_linktype: "attendee", _srih_role_value: roleIdOf(link.role, plan), srih_rolesource: "user", srih_linkdate: isoDate(interaction.daysBeforeT),
    }, placed(placement, responsible, interaction.daysBeforeT), "general"));
  });

  // Owner assignments (FR-030 items 6 and 7): current ones have no end; ended ones are the owner history.
  let assignmentNumber = FIRST;
  for (const owners of plan.owners) {
    const target = owners.stakeholder.personId
      ? (() => { const person = personByCastId.get(owners.stakeholder.personId!); return person && { id: hubRowId("person", person.number), placement: person.placement }; })()
      : (() => { const organisation = organisations.find((row) => row.referenceName === owners.stakeholder.organisation); return organisation && { id: hubRowId("organisation", organisation.number), placement: organisation.placement }; })();
    if (!target) throw new Error(`register-plan-owner-target-missing ${JSON.stringify(owners.stakeholder)}`);
    const assign = (profile: string, type: string, startDaysBeforeT: number, endDaysBeforeT?: number) => {
      const user = resolveTestUser(profile, people, plan);
      items.push(makeHubRecordItem("relationship-assignment", assignmentNumber, {
        _srih_stakeholder_value: target.id, _srih_internaluser_value: user.hubUserId, srih_assignmenttype: type, srih_start: isoDate(startDaysBeforeT),
        ...(endDaysBeforeT === undefined ? {} : { srih_end: isoDate(endDaysBeforeT) }),
      }, placed(target.placement, user, startDaysBeforeT), "general-personal"));
      assignmentNumber += 1;
    };
    for (const ended of owners.ended ?? []) assign(ended.user, ended.type, ended.startDaysBeforeT, ended.endDaysBeforeT);
    if (owners.primary) assign(owners.primary, "primary-owner", owners.primarySinceDaysBeforeT ?? 180);
    for (const secondary of owners.secondary) assign(secondary, "secondary", 120);
  }

  return { items, inventedNameItemIds };
}

/**
 * Every register item, in a fixed order. The generator passes the seeded users it has just derived and the cast it
 * has just built; a test may pass the users alone.
 */
export function createRegisterItems(people: readonly RecordPerson[] = seededUsers(), inputs: RegisterInputs = loadRegisterInputs()): PackItem[] {
  return build(people, inputs).items;
}

/** The item ids whose names the coding agent wrote (WVR-002): the renamed unit and the new reference values. */
export function registerInventedNameItemIds(people: readonly RecordPerson[] = seededUsers(), inputs: RegisterInputs = loadRegisterInputs()): string[] {
  return build(people, inputs).inventedNameItemIds;
}
