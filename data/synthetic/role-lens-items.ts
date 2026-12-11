// F-015 T011 (FR-018, FR-020, FR-021): the role lens seed step (pack 2.21.0) made from data/synthetic/config/role-lens-plan.json.
// Three parts, all rows of the records seed (SYS-006):
//   1. the 7 new interactions of data-model section 5 (six drafts, one confirmed), with their links and their pending
//      role suggestions (`srih_aisuggestions` rows);
//   2. links added to EXISTING items that earlier answer keys do not name, so those keys stay true (FR-018 last paragraph);
//   3. the one placeholder client role FR-018 item 3 asks for.
// The layout below is the one place both the items and the answer key read, so neither reads the other. Every person is a
// cast person or one of the two seeded internal people; every value is invented; the same inputs always give the same
// items. The step stops, naming the case, when too few items are eligible.
import { readFileSync } from "node:fs";
import {
  hubDaysBeforeT, hubRowId, makeHubRecordItem, PLACEHOLDER_CLIENT_ROLE_ID, recordOwnerFor, recordOwnerOfBothScopes, referenceRowPlacement, rowIdOf,
  type Placement, type RecordPerson,
} from "./hub-records";
import { PackCheckError } from "./local-interactions";
import { RETIRED_ROLE_ID, resolveTestUser, type TestUserProfile } from "./register-items";
import type { PackItem, Sensitivity } from "./types";

export const ROLE_LENS_PLAN_PATH = "data/synthetic/config/role-lens-plan.json";

// ---------------------------------------------------------------------------------------------
// The plan

export interface PlanLink { person: string; role: string | null; roleSource?: "user" | "ai-confirmed" }
export interface PlanSuggestion { person: string; role: string; action?: "accepted" | "edited" | "rejected"; actedBy?: string }
export interface PlanInteraction {
  key: string; fr018Item: number; owner: string; type: string; status: "draft" | "confirmed"; daysBeforeT: number; time: string;
  subject: string; summary: string; links: PlanLink[]; suggestions: PlanSuggestion[]; extraLinks: boolean;
}
export interface RecordSelector {
  type: "interaction" | "commitment" | "issue" | "risk" | "document" | "position";
  interactionType?: string; status?: string; scope: string; sensitivity: Sensitivity; pick: number; unlinked?: boolean; canary?: boolean;
  /** The record belongs to the case but takes none of its person links (DEC-F015-COORD-03: it must not show on those people's Documents tabs). */
  noLinks?: boolean;
}
export interface PlanAddedCase {
  caseKey: string; fr018Item: number; kind: string;
  records?: RecordSelector[];
  /** The same links on every record (`links`), or one list of roles for the person of each record in turn (`personRoles`). */
  links?: PlanLink[];
  personRoles?: Array<{ person: string; roles: string[] }>;
  /** One record, one person, one role each (RL-SCOPE-SPREAD). */
  recordLinks?: Array<{ record: RecordSelector; person: string; role: string; canary?: boolean }>;
  subjectPerson?: string; role?: string;
}
export interface RoleLensPlan {
  firstNumber: number; daysBeforeT: number;
  placeholderClientRole: { name: string; description: string; order: number };
  retiredRoleName: string;
  people: Record<string, { scope: string; sensitivity: Sensitivity; pick: number }>;
  split: Record<string, number>; splitBands: Record<string, [number, number]>;
  interactions: PlanInteraction[];
  reusedDrafts: Array<{ caseKey: string; interactionPlanKey: string; confirm: string }>;
  addedLinks: PlanAddedCase[];
  choices: { singleRoles: string[]; clientRoles: string[]; retiredRole: string; pair: { internalRole: string; externalRole: string } };
  roleAdmin: { addedRole: string; renamedTo: string };
  suggestionCap: { pendingRows: number; internalLinks: number; wideDraftLinks: number; perRowLinks: number; maxLinks: number };
  volume: { records: { count: number; type: string; role: string; person: string; listedPerType: number }; people: { count: number; organisation: string; rollUpLimit: number } };
}

/** One row of the records seed, as the layout and the key read it. */
export interface SeedRow { itemId: string; scope: string; sensitivity: Sensitivity; mockSeedForm: Record<string, unknown> }

export interface RoleLensInputs {
  plan: RoleLensPlan;
  users: readonly RecordPerson[];
  /** F-016's test-user profiles (config/interaction-plan.json), the ones this feature's cases name. */
  profiles: Record<string, TestUserProfile>;
  /** Every row of the records seed made by the items that come before this step. */
  rows: readonly SeedRow[];
  /** Ids named by the answer keys of F-014, F-016 and F-051: such a record or person is never changed (rule 1). */
  keyedIds: ReadonlySet<string>;
  /** Ids of organisations named by F-016's and F-051's keys as the subject of a timeline: a person of one is never used. */
  keyedOrganisationIds: ReadonlySet<string>;
}

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
const idsInFile = (path: string) => new Set(readFileSync(path, "utf8").match(UUID) ?? []);

const KEY_FOLDER = "data/synthetic/answer-key";
/**
 * The answer keys of the earlier features that name records or people: F-014, F-016 and F-051 by the plan, and F-025's plan as
 * well (found when its layout failed on a person this step had given a confirmed contact). A record or person named by any of
 * them is never changed. The other features' keys (F-021, F-023, F-024, F-026, F-018, F-013) were tried and name every free
 * person, so none would be left; their suites are run after generation instead, and each would show a change at once.
 */
const EARLIER_KEYS = ["register", "interaction", "design-system"].map((name) => `${KEY_FOLDER}/${name}-answer-key.json`);
const RELATIONSHIP_PLAN_PATH = "data/synthetic/config/relationship-plan.json";
/**
 * F-025's key names every stakeholder, so its plan is read instead: the people whose last contact its layout checks (no contact,
 * stale at 60, 61 and 74 days, draft only). A confirmed contact given to one of them would break that layout.
 */
const RELATIONSHIP_CONTACT_CASES = ["ASM-STALE-60", "ASM-STALE-61", "ASM-STALE-74", "ASM-DRAFT-ONLY", "ASM-NEVER"];
const relationshipCasePeople = (): string[] => (readJson<{ cases: Array<{ caseId: string; stakeholder: string }> }>(RELATIONSHIP_PLAN_PATH)).cases
  .filter((one) => RELATIONSHIP_CONTACT_CASES.includes(one.caseId)).map((one) => one.stakeholder);
const TIMELINE_KEYS = ["interaction", "design-system"].map((name) => `${KEY_FOLDER}/${name}-answer-key.json`);

/**
 * The inputs read from the files on disk. ASSUMPTION: the keys above are read as they were last written. This step must not
 * change them (a test generates twice and compares), so reading the earlier copy is the same as reading the key this run
 * will write. F-014's key names every organisation of the register, so only F-016's and F-051's organisation ids are barred
 * (their timelines are by organisation); a record or person named by any key is barred.
 */
export function loadRoleLensInputs(users: readonly RecordPerson[], rows: readonly SeedRow[]): RoleLensInputs {
  return {
    plan: readJson<RoleLensPlan>(ROLE_LENS_PLAN_PATH),
    users,
    profiles: readJson<{ testUserProfiles: Record<string, TestUserProfile> }>("data/synthetic/config/interaction-plan.json").testUserProfiles,
    rows,
    keyedIds: new Set([...EARLIER_KEYS.flatMap((path) => [...idsInFile(path)]), ...relationshipCasePeople()]),
    keyedOrganisationIds: new Set(TIMELINE_KEYS.flatMap((path) => [...idsInFile(path)])),
  };
}

// ---------------------------------------------------------------------------------------------
// Fixed identifiers and small rules

const ENTITY_OF_TYPE: Record<RecordSelector["type"], string> = {
  interaction: "srih_interactions", commitment: "srih_commitments", issue: "srih_issues", risk: "srih_risks", document: "srih_documents", position: "srih_positions",
};
const STAKEHOLDER_ROLE_NUMBER: Record<string, number> = { Owner: 1, "Policy setter": 2, Regulator: 3, "Customer / developer": 4 };
const INTERNAL_PERSON_NUMBER = 7;
const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const higherOf = (first: Sensitivity, second: Sensitivity) => (LEVELS.indexOf(first) >= LEVELS.indexOf(second) ? first : second);
/** A link, or a suggestion, is as strict as both its ends (RS-03, RS-31): one shared scope, else both scopes. */
const sharedScope = (first: string, second: string) => (first === second ? first : "network-and-retail-facing");
const isoDate = (daysBeforeT: number) => hubDaysBeforeT(daysBeforeT).slice(0, 10);

const ownerOfScope = (scope: string, users: readonly RecordPerson[]): RecordPerson =>
  (scope === "network" || scope === "retail-facing" ? recordOwnerFor(scope, users) : recordOwnerOfBothScopes(users));

// ---------------------------------------------------------------------------------------------
// The layout

export interface PersonRef { slot: string; itemId: string; id: string; scope: string; sensitivity: Sensitivity }
export interface LaidLink {
  number: number; id: string; itemId: string; caseKey: string; recordId: string; recordItemId: string; personId: string; personSlot: string;
  roleId: string | null; roleName: string | null; roleSource: "user" | "ai-confirmed"; linkType: "attendee" | "mentioned";
  scope: string; sensitivity: Sensitivity; daysBeforeT: number;
}
export interface LaidSuggestion {
  number: number; id: string; itemId: string; caseKey: string; interactionId: string; personId: string; personSlot: string; roleId: string; roleName: string;
  action: "accepted" | "edited" | "rejected" | null; actedById: string | null; scope: string; sensitivity: Sensitivity; ownerId: string;
}
export interface LaidInteraction {
  index: number; number: number; id: string; itemId: string; plan: PlanInteraction; owner: RecordPerson; links: LaidLink[]; suggestions: LaidSuggestion[];
}
export interface LaidCase {
  caseKey: string; fr018Item: number;
  records: Array<{ itemId: string; id: string; type: RecordSelector["type"]; scope: string; sensitivity: Sensitivity }>;
  links: LaidLink[];
}
export interface RoleLensLayout {
  plan: RoleLensPlan;
  inputs: RoleLensInputs;
  people: Record<string, PersonRef>;
  roleIds: Record<string, string>;
  /** The seeded internal person every draft links under a client role. */
  internalPersonId: string;
  newRole: { number: number; id: string; itemId: string; name: string };
  interactions: LaidInteraction[];
  cases: LaidCase[];
  /** Every link this step adds, in item-number order. */
  links: LaidLink[];
  /** Every suggestion row this step adds, in item-number order. */
  suggestions: LaidSuggestion[];
}

const idOf = (row: SeedRow) => String(rowIdOf(row.mockSeedForm));

function organisationChain(start: unknown, byId: Map<string, SeedRow>): string[] {
  const chain: string[] = [];
  for (let id = start as string | undefined; id && !chain.includes(id);) {
    chain.push(id);
    id = byId.get(id)?.mockSeedForm._parentaccountid_value as string | undefined;
  }
  return chain;
}

/**
 * Eligible people (data-model section 5, rule 1): external, active, in no earlier key, and of an organisation no timeline key is about.
 * ASSUMPTION: "the cast" of FR-021 is every person already in the records seed. Only 2 of the seed's government cast people are
 * still free of earlier keys (one Network, one Retail-facing, both general), so the sensitive and restricted people the cases
 * need are the F-005 hub fixture contacts (invented, already seeded). Flagged for the reviewer in implementation-notes.md.
 */
function eligiblePeople(inputs: RoleLensInputs): SeedRow[] {
  const byId = new Map(inputs.rows.filter((row) => rowIdOf(row.mockSeedForm) !== undefined).map((row) => [idOf(row), row]));
  return inputs.rows.filter((row) => row.mockSeedForm["@srih.entitySet"] === "contacts" && row.mockSeedForm.srih_persontype === "external" && row.mockSeedForm.statecode === 0)
    .filter((row) => !inputs.keyedIds.has(idOf(row)) && !organisationChain(row.mockSeedForm._parentcustomerid_value, byId).some((organisation) => inputs.keyedOrganisationIds.has(organisation)))
    .sort((first, second) => first.itemId.localeCompare(second.itemId));
}

function resolvePeople(inputs: RoleLensInputs): Record<string, PersonRef> {
  const eligible = eligiblePeople(inputs);
  return Object.fromEntries(Object.entries(inputs.plan.people).map(([slot, wanted]) => {
    const found = eligible.filter((row) => row.scope === wanted.scope && row.sensitivity === wanted.sensitivity)[wanted.pick];
    if (!found) {
      const held = [...new Set(eligible.map((row) => `${row.scope}/${row.sensitivity}`))].map((kind) => `${kind}=${eligible.filter((row) => `${row.scope}/${row.sensitivity}` === kind).length}`).join(" ");
      throw new PackCheckError(`role-lens-too-few-eligible-people ${slot} (${wanted.scope} ${wanted.sensitivity} number ${wanted.pick + 1}); eligible: ${held || "none"}`);
    }
    return [slot, { slot, itemId: found.itemId, id: idOf(found), scope: found.scope, sensitivity: found.sensitivity }];
  }));
}

/** The eligible records a selector names, in item-id order; the step stops naming the case when the pick is beyond them. */
function resolveRecord(caseKey: string, selector: RecordSelector, inputs: RoleLensInputs, linked: ReadonlySet<string>): SeedRow {
  const entitySet = ENTITY_OF_TYPE[selector.type];
  const found = inputs.rows.filter((row) => row.mockSeedForm["@srih.entitySet"] === entitySet && !row.itemId.startsWith("FAULT-"))
    .filter((row) => row.mockSeedForm.statecode !== 1 && !inputs.keyedIds.has(idOf(row)))
    .filter((row) => row.scope === selector.scope && row.sensitivity === selector.sensitivity)
    .filter((row) => selector.status === undefined || row.mockSeedForm.srih_status === selector.status)
    .filter((row) => selector.interactionType === undefined || row.mockSeedForm.srih_interactiontype === selector.interactionType)
    .filter((row) => !selector.unlinked || !linked.has(idOf(row)))
    .filter((row) => !selector.canary || JSON.stringify(row.mockSeedForm).includes("CANARY"))
    .sort((first, second) => first.itemId.localeCompare(second.itemId))[selector.pick];
  if (!found) throw new PackCheckError(`role-lens-too-few-eligible-items ${caseKey} (${selector.type} ${selector.scope} ${selector.sensitivity}, number ${selector.pick + 1})`);
  return found;
}

/** Hands out the extra external links of the 7 interactions so the stakeholder-role split of FR-018 item 1 holds exactly. */
function extraRoles(plan: RoleLensPlan): string[] {
  const base: Record<string, number> = {};
  for (const interaction of plan.interactions) for (const link of interaction.links) if (link.role && link.role in STAKEHOLDER_ROLE_NUMBER) base[link.role] = (base[link.role] ?? 0) + 1;
  const wanted = Object.entries(plan.split).map(([role, total]) => [role, total - (base[role] ?? 0)] as const);
  if (wanted.some(([, left]) => left < 0)) throw new PackCheckError("role-lens-split-exceeded");
  const queue: string[] = [];
  // Round-robin, so one person's two roles on a record differ.
  for (let round = 0; wanted.some(([, left]) => left > round); round += 1) for (const [role, left] of wanted) if (left > round) queue.push(role);
  return queue;
}

export function layoutRoleLens(inputs: RoleLensInputs): RoleLensLayout {
  const { plan } = inputs;
  const people = resolvePeople(inputs);
  const newRoleId = hubRowId("role", plan.firstNumber);
  const roleIds: Record<string, string> = { client: PLACEHOLDER_CLIENT_ROLE_ID, Distributor: PLACEHOLDER_CLIENT_ROLE_ID, [plan.retiredRoleName]: RETIRED_ROLE_ID, [plan.placeholderClientRole.name]: newRoleId };
  for (const [name, number] of Object.entries(STAKEHOLDER_ROLE_NUMBER)) roleIds[name] = hubRowId("role", number);
  const roleIdOf = (caseKey: string, name: string) => roleIds[name] ?? failUnknownRole(caseKey, name);
  const internalPersonId = hubRowId("person", INTERNAL_PERSON_NUMBER);
  const personOf = (caseKey: string, slot: string): { id: string; scope: string; sensitivity: Sensitivity } =>
    (slot === "internal" ? { id: internalPersonId, scope: "network", sensitivity: "general" } : people[slot] ?? failUnknownPerson(caseKey, slot));

  let nextLink = plan.firstNumber;
  const links: LaidLink[] = [];
  const addLink = (caseKey: string, record: { id: string; itemId: string; scope: string; sensitivity: Sensitivity }, personSlot: string, roleName: string | null,
    linkType: LaidLink["linkType"], daysBeforeT: number, roleSource: LaidLink["roleSource"] = "user"): LaidLink => {
    const person = personOf(caseKey, personSlot);
    const link: LaidLink = {
      number: nextLink, id: hubRowId("link", nextLink), itemId: `PACK-LNK-${nextLink}`, caseKey, recordId: record.id, recordItemId: record.itemId, personId: person.id, personSlot,
      roleId: roleName === null ? null : roleIdOf(caseKey, roleName), roleName, roleSource, linkType,
      scope: sharedScope(record.scope, person.scope), sensitivity: higherOf(record.sensitivity, person.sensitivity), daysBeforeT,
    };
    nextLink += 1;
    links.push(link);
    return link;
  };

  // Part 1: the 7 new interactions, their links and their suggestions.
  const extras = extraRoles(plan);
  let nextSuggestion = plan.firstNumber;
  const suggestions: LaidSuggestion[] = [];
  const interactions = plan.interactions.map((entry, index): LaidInteraction => {
    const number = plan.firstNumber + index;
    const owner = resolveTestUser(entry.owner, inputs.users, { testUserProfiles: inputs.profiles });
    const record = { id: hubRowId("interaction", number), itemId: `PACK-INT-${number}`, scope: "network", sensitivity: "general" as Sensitivity };
    const own = entry.links.map((link) => addLink(entry.key, record, link.person, link.role, "attendee", entry.daysBeforeT, link.roleSource));
    const used = new Set([...entry.links, ...entry.suggestions].map((link) => link.person));
    const free = entry.extraLinks ? Object.keys(people).filter((slot) => people[slot].scope === "network" && !used.has(slot)) : [];
    // Three passes: each free person holds at most three roles on a draft, each different from the one before (only 3 network
    // people are free of earlier keys, so the 20 stakeholder-role links of FR-018 item 1 do not fit on fewer roles each).
    for (const pass of [0, 1, 2]) {
      for (const slot of free) {
        const taken = own.concat(links.filter((link) => link.caseKey === entry.key)).filter((link) => link.personSlot === slot).map((link) => link.roleName);
        const at = extras.findIndex((role) => !taken.includes(role));
        if (at < 0 || (pass > 0 && taken.length === 0)) continue;
        const [role] = extras.splice(at, 1);
        own.push(addLink(entry.key, record, slot, role, "attendee", entry.daysBeforeT));
      }
    }
    const rows = entry.suggestions.map((suggestion): LaidSuggestion => {
      const person = personOf(entry.key, suggestion.person);
      const laid: LaidSuggestion = {
        number: nextSuggestion, id: hubRowId("ai-suggestion", nextSuggestion), itemId: `PACK-AIS-${nextSuggestion}`, caseKey: entry.key, interactionId: record.id,
        personId: person.id, personSlot: suggestion.person, roleId: roleIdOf(entry.key, suggestion.role), roleName: suggestion.role, action: suggestion.action ?? null,
        actedById: suggestion.actedBy ? resolveTestUser(suggestion.actedBy, inputs.users, { testUserProfiles: inputs.profiles }).hubUserId : null,
        scope: sharedScope(record.scope, person.scope), sensitivity: higherOf(record.sensitivity, person.sensitivity), ownerId: owner.hubUserId,
      };
      nextSuggestion += 1;
      suggestions.push(laid);
      return laid;
    });
    return { index, number, id: record.id, itemId: record.itemId, plan: entry, owner, links: links.filter((link) => link.caseKey === entry.key), suggestions: rows };
  });
  if (extras.length > 0) throw new PackCheckError(`role-lens-extra-links-do-not-fit ${extras.length} left`);

  // Part 2: links added to existing items. A record may be used by one case only.
  const linkedRecords = new Set(inputs.rows.filter((row) => row.mockSeedForm["@srih.entitySet"] === "srih_links").map((row) => String(row.mockSeedForm._srih_artefact_value)));
  const usedRecords = new Map<string, string>();
  const pick = (caseKey: string, selector: RecordSelector) => {
    const row = resolveRecord(caseKey, selector, inputs, linkedRecords);
    const earlier = usedRecords.get(idOf(row));
    if (earlier !== undefined) throw new PackCheckError(`role-lens-record-used-twice ${row.itemId} by ${earlier} and ${caseKey}`);
    usedRecords.set(idOf(row), caseKey);
    return { itemId: row.itemId, id: idOf(row), type: selector.type, scope: row.scope, sensitivity: row.sensitivity };
  };
  const linkTypeOf = (type: RecordSelector["type"]): LaidLink["linkType"] => (type === "interaction" ? "attendee" : "mentioned");
  const cases: LaidCase[] = plan.addedLinks.map((entry): LaidCase => {
    const caseLinks: LaidLink[] = [];
    const records: LaidCase["records"] = [];
    if (entry.recordLinks) {
      for (const one of entry.recordLinks) {
        const record = pick(entry.caseKey, one.record);
        records.push(record);
        caseLinks.push(addLink(entry.caseKey, record, one.person, one.role, linkTypeOf(record.type), plan.daysBeforeT));
      }
    } else {
      (entry.records ?? []).forEach((selector, at) => {
        const record = pick(entry.caseKey, selector);
        records.push(record);
        const wanted: PlanLink[] = entry.personRoles ? entry.personRoles[at].roles.map((role) => ({ person: entry.personRoles![at].person, role })) : entry.links ?? [];
        // The case's links go on every record, or (client roles) only where the plan names them for that record.
        for (const link of selector.noLinks ? [] : wanted) caseLinks.push(addLink(entry.caseKey, record, link.person, link.role, linkTypeOf(record.type), plan.daysBeforeT));
      });
    }
    return { caseKey: entry.caseKey, fr018Item: entry.fr018Item, records, links: caseLinks };
  });

  return { plan, inputs, people, roleIds, internalPersonId, newRole: { number: plan.firstNumber, id: newRoleId, itemId: `PACK-ROL-${plan.firstNumber}`, name: plan.placeholderClientRole.name }, interactions, cases, links, suggestions };
}

function failUnknownRole(caseKey: string, name: string): never {
  throw new PackCheckError(`role-lens-plan-unknown-role ${caseKey} ${name}`);
}
function failUnknownPerson(caseKey: string, slot: string): never {
  throw new PackCheckError(`role-lens-plan-unknown-person ${caseKey} ${slot}`);
}

// ---------------------------------------------------------------------------------------------
// Items

const placementOf = (scope: string, sensitivity: Sensitivity, daysBeforeT: number, users: readonly RecordPerson[]): Placement => ({
  scope, sensitivity, responsiblePersonId: ownerOfScope(scope, users).hubUserId, dateOffset: Math.min(0, -daysBeforeT),
});

function linkItem(link: LaidLink, users: readonly RecordPerson[]): PackItem {
  return makeHubRecordItem("link", link.number, {
    _srih_person_value: link.personId, _srih_artefact_value: link.recordId, srih_linktype: link.linkType,
    ...(link.roleId === null ? {} : { _srih_role_value: link.roleId }), srih_rolesource: link.roleSource, srih_linkdate: isoDate(link.daysBeforeT),
  }, placementOf(link.scope, link.sensitivity, link.daysBeforeT, users), "general");
}

function suggestionItem(suggestion: LaidSuggestion, daysBeforeT: number): PackItem {
  return makeHubRecordItem("ai-suggestion", suggestion.number, {
    srih_targetrecord: `interaction:${suggestion.interactionId}`, srih_field: "roles", _srih_suggestedperson_value: suggestion.personId, srih_suggestedvalue: suggestion.roleId,
    srih_action: suggestion.action,
    ...(suggestion.actedById ? { _srih_user_value: suggestion.actedById, srih_time: `${isoDate(daysBeforeT)}T05:00:00.000Z` } : {}),
  }, { scope: suggestion.scope, sensitivity: suggestion.sensitivity, responsiblePersonId: suggestion.ownerId, dateOffset: Math.min(0, -daysBeforeT) }, "general");
}

interface Built { items: PackItem[]; inventedTextItemIds: string[] }

function build(layout: RoleLensLayout): Built {
  const { plan, inputs } = layout;
  const items: PackItem[] = [];
  const inventedTextItemIds: string[] = [];

  const role = makeHubRecordItem("role", layout.newRole.number, {
    srih_name: layout.newRole.name, srih_side: "client", srih_description: plan.placeholderClientRole.description, srih_active: true, srih_order: plan.placeholderClientRole.order,
  }, referenceRowPlacement(inputs.users, 15), "general");
  items.push(role);
  inventedTextItemIds.push(role.itemId);

  for (const interaction of layout.interactions) {
    const { plan: entry } = interaction;
    const occurredAt = `${isoDate(entry.daysBeforeT)}T${entry.time}`;
    const item = makeHubRecordItem("interaction", interaction.number, {
      srih_subject: entry.subject, srih_interactiontype: entry.type, srih_occurredat: occurredAt, srih_status: entry.status, srih_sourcetype: "synthetic",
      srih_summary: entry.summary, _srih_responsibleperson_value: interaction.owner.hubUserId,
    }, { scope: "network", sensitivity: "general", responsiblePersonId: interaction.owner.hubUserId, dateOffset: Math.min(0, -entry.daysBeforeT) }, "sensitive");
    items.push(item);
    inventedTextItemIds.push(item.itemId);
    for (const suggestion of interaction.suggestions) items.push(suggestionItem(suggestion, entry.daysBeforeT));
  }
  for (const link of layout.links) items.push(linkItem(link, inputs.users));
  return { items, inventedTextItemIds };
}

/** Every item of this step, in a fixed order: the role, then each interaction with its suggestions, then every link. */
export function createRoleLensItems(inputs: RoleLensInputs, layout: RoleLensLayout = layoutRoleLens(inputs)): PackItem[] {
  return build(layout).items;
}

/** The ids of the items whose text the coding agent wrote (WVR-002): the placeholder role and the 7 interactions. */
export function roleLensInventedTextItemIds(layout: RoleLensLayout): string[] {
  return build(layout).inventedTextItemIds;
}
