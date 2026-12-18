// F-045 (FR-006, FR-018; data-model.md section 3): the generator's own reading of the suggestion rule, over the pack's records.
// The answer key is made from this, not from the hub's code, so a test that compares the hub with the key proves something
// (SYN-KEY-04). It is deliberately plain: the same steps as the data model, one function each.
// Test and generator only: nothing in `mocks/`, `connectors/`, `services/` or `apps/` imports this file.
import { userSeesRecord } from "./access-answer-key";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem, Sensitivity } from "./types";

interface Placed { id: string; itemId: string; scope: string; sensitivity: Sensitivity }
export interface ModelOrganisation extends Placed { name: string; parent: string | undefined }
export interface ModelPerson extends Placed { organisation: string | undefined; personType: string; personStatus: string; active: boolean }
export interface ModelIssue extends Placed { title: string; open: boolean; active: boolean }
export interface ModelLink extends Placed { person: string; artefact: string; active: boolean }

export interface RecordsModel {
  organisations: ModelOrganisation[];
  people: ModelPerson[];
  issues: ModelIssue[];
  links: ModelLink[];
}

/** What the model reads of a pack item: its placement and its table row. */
export type ModelSource = Pick<PackItem, "itemId" | "scope" | "sensitivity" | "mockSeedForm">;

const lower = (value: unknown): string | undefined => (typeof value === "string" ? value.toLowerCase() : undefined);

/** The hub rows of the pack items that the rule reads: organisations, people, issues and their links. */
export function recordsModelOf(items: readonly ModelSource[]): RecordsModel {
  const model: RecordsModel = { organisations: [], people: [], issues: [], links: [] };
  for (const item of items) {
    const form = item.mockSeedForm as Record<string, unknown> | undefined;
    if (form === undefined) continue;
    const placed = { itemId: item.itemId, scope: item.scope, sensitivity: item.sensitivity };
    const active = form.statecode === 0;
    const entitySet = form["@srih.entitySet"];
    if (entitySet === "accounts") {
      model.organisations.push({ ...placed, id: String(form.accountid).toLowerCase(), name: String(form.name), parent: lower(form._parentaccountid_value) });
    } else if (entitySet === "contacts") {
      model.people.push({
        ...placed, id: String(form.contactid).toLowerCase(), organisation: lower(form._parentcustomerid_value), personType: String(form.srih_persontype),
        personStatus: String(form.srih_personstatus), active,
      });
    } else if (entitySet === "srih_issues") {
      model.issues.push({ ...placed, id: String(form.srih_issueid).toLowerCase(), title: String(form.srih_title), open: form.srih_status === "open", active });
    } else if (entitySet === "srih_links") {
      model.links.push({ ...placed, id: String(form.srih_linkid).toLowerCase(), person: String(form._srih_person_value).toLowerCase(), artefact: String(form._srih_artefact_value).toLowerCase(), active });
    }
  }
  return model;
}

type Kind = "accounts" | "contacts" | "srih_issues" | "srih_links";

/** Whether the user may open a row of this kind, by the access answer key's own reading of the access rule. */
const mayOpen = (user: SeededHubUserEntry, kind: Kind, row: { scope: string; sensitivity: Sensitivity }): boolean => userSeesRecord(user, kind, row.scope, row.sensitivity);

/** The organisation rows named exactly `name` (after trimming) among `rows`, and every unit under them, at any depth. */
function withUnitsUnder(rows: readonly ModelOrganisation[], name: string): Set<string> {
  const found = new Set(rows.filter((organisation) => organisation.name.trim() === name.trim()).map((organisation) => organisation.id));
  let grew = true;
  while (grew) {
    grew = false;
    for (const organisation of rows) {
      if (organisation.parent !== undefined && found.has(organisation.parent) && !found.has(organisation.id)) { found.add(organisation.id); grew = true; }
    }
  }
  return found;
}

/** Step 1 of the rule, for one viewer: only the organisations the viewer may open count. */
export const organisationsFor = (model: RecordsModel, user: SeededHubUserEntry, name: string): Set<string> =>
  withUnitsUnder(model.organisations.filter((organisation) => mayOpen(user, "accounts", organisation)), name);

/** Whether a person is of the kind the rule suggests, before any access check: external, active, and not archived. */
const isSuggestable = (person: ModelPerson): boolean => person.personType === "external" && person.personStatus === "active" && person.active;

export interface Suggestions { people: string[]; issues: string[] }

/** Steps 2 and 3: the people and the open issues the viewer would be shown for an item of this organisation and scope. */
export function suggestionsFor(model: RecordsModel, user: SeededHubUserEntry, organisationName: string, scope: string): Suggestions {
  const organisations = organisationsFor(model, user, organisationName);
  const people = model.people.filter((person) =>
    mayOpen(user, "contacts", person) && isSuggestable(person) && person.organisation !== undefined && organisations.has(person.organisation) && person.scope === scope);
  const personIds = new Set(people.map((person) => person.id));
  const issues = model.issues.filter((issue) =>
    mayOpen(user, "srih_issues", issue) && issue.open && issue.active && issue.scope === scope
    && model.links.some((link) => link.active && personIds.has(link.person) && link.artefact === issue.id && mayOpen(user, "srih_links", link)));
  return { people: people.map((person) => person.itemId).sort(), issues: issues.map((issue) => issue.itemId).sort() };
}

/**
 * The people and issues of the organisation that exist but are not in this viewer's suggestions: hidden by access, or out of the
 * rule (another scope, closed). They must not appear for this viewer.
 */
export function notShownFor(model: RecordsModel, shown: Suggestions, organisationName: string): string[] {
  const organisations = withUnitsUnder(model.organisations, organisationName);
  const people = model.people.filter((person) => isSuggestable(person) && person.organisation !== undefined && organisations.has(person.organisation));
  const personIds = new Set(people.map((person) => person.id));
  const issues = model.issues.filter((issue) => model.links.some((link) => link.active && personIds.has(link.person) && link.artefact === issue.id));
  const inShown = new Set([...shown.people, ...shown.issues]);
  return [...people, ...issues].map((row) => row.itemId).filter((itemId) => !inShown.has(itemId)).sort();
}

/** The active external people of an organisation and its units, in item-id order, whatever their placement. */
export function peopleUnder(model: RecordsModel, organisationName: string): ModelPerson[] {
  const organisations = withUnitsUnder(model.organisations, organisationName);
  return model.people.filter((person) => isSuggestable(person) && person.organisation !== undefined && organisations.has(person.organisation)).sort((first, second) => first.itemId.localeCompare(second.itemId));
}

/** The units under an organisation (not the organisation rows themselves), in item-id order. */
export function unitsUnder(model: RecordsModel, organisationName: string): ModelOrganisation[] {
  const everything = withUnitsUnder(model.organisations, organisationName);
  const roots = new Set(model.organisations.filter((organisation) => organisation.name.trim() === organisationName.trim()).map((organisation) => organisation.id));
  return model.organisations.filter((organisation) => everything.has(organisation.id) && !roots.has(organisation.id)).sort((first, second) => first.itemId.localeCompare(second.itemId));
}

/** Of these names, those with no active external person in the organisation or any unit under it (a name with no register row has none). */
export const namesWithNoPeople = (model: RecordsModel, names: readonly string[]): string[] => names.filter((name) => peopleUnder(model, name).length === 0);
