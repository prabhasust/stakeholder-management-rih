// F-045 T059 (FR-006, NFR-PRV-02; data-model.md section 3): which people and Open issues are suggested for a watch item. Pure: no store, no
// clock and no AI. The readers hand over only what the caller may open (the real ones run as the caller through F-006, suggestion-reads.ts),
// so a person or issue the caller cannot see is never in here, and never counted.
//   1 Organisations: the ones named exactly as the item's publisher (after trimming), and every unit under them at any depth.
//   2 People: external, active, record active, in those organisations, in the item's scope.
//   3 Issues: Open, record active, in the item's scope, linked by an active link to one of those people.
//   4 Targets with a decision row (either outcome) or an active link to the item are taken out.
//   5 People by full name and issues by title, 50 of each at most; `moreNotShown` says some were cut.
// A person's other fields (opinions, contact details) are never asked for: only the five the rule needs, and the two shown.
import type { ReadResult } from "../register/visible-organisation";
import { isOpenIssue } from "../issues/issue-status";

/** The most people, and the most issues, suggested for one item (DEC-F045-13). */
export const MOST_SUGGESTED = 50;

/** What is asked of a person: the five the rule decides on, and the name and title shown. Nothing else is read (NFR-PRV-02). */
export const PERSON_FIELDS_READ = ["fullName", "positionTitle", "organisation", "personType", "personStatus", "state", "scope"] as const;

export interface SuggestionItem { id: string; organisationName: string; scope: string }
export interface OrganisationRow { id: string; name: string; parentOrganisation: string | null }
export interface PersonRow {
  id: string; fullName: string; positionTitle?: string; organisation: string; personType: string; personStatus: string; state: string; scope: string;
}
export interface IssueRow { id: string; title: string; status: string; state: string; scope: string }
/** An active link from a person to something that may be an issue (the issue reader keeps the ones that are). */
export interface PersonIssueLink { person: string; issue: string }
/** A person or issue a watch item has a decision row or an active link for. */
export interface TargetOfItem { watchItem: string; targetKind: "person" | "issue"; target: string }

/** The reads of one page, each made once for every item and organisation at once. */
export interface SuggestionReaders {
  organisations(): Promise<ReadResult<OrganisationRow[]>>;
  people(organisationIds: string[], fields: readonly string[]): Promise<ReadResult<PersonRow[]>>;
  issueLinks(personIds: string[]): Promise<ReadResult<PersonIssueLink[]>>;
  issues(issueIds: string[]): Promise<ReadResult<IssueRow[]>>;
  decidedTargets(itemIds: string[]): Promise<ReadResult<TargetOfItem[]>>;
  linkedTargets(itemIds: string[]): Promise<ReadResult<TargetOfItem[]>>;
}

export interface PersonTarget { personId: string; fullName: string; positionTitle?: string; organisationName: string }
export interface IssueTarget { issueId: string; title: string; issueStatus: "open" }
export interface ItemSuggestions { people: PersonTarget[]; issues: IssueTarget[]; moreNotShown: boolean }

const keyOf = (kind: "person" | "issue", id: string): string => `${kind}:${id}`;
const nothing = (): ItemSuggestions => ({ people: [], issues: [], moreNotShown: false });

/** The organisation ids a name stands for: those named exactly so, and every unit below them. */
function organisationsNamed(name: string, organisations: readonly OrganisationRow[]): Set<string> {
  const wanted = name.trim();
  const found = new Set(organisations.filter((row) => row.name.trim() === wanted).map((row) => row.id));
  // Walk down one level at a time until no new unit turns up; a cycle in the data cannot loop because an id is added once.
  for (let grew = true; grew;) {
    grew = false;
    for (const row of organisations) {
      if (row.parentOrganisation !== null && found.has(row.parentOrganisation) && !found.has(row.id)) { found.add(row.id); grew = true; }
    }
  }
  return found;
}

const byName = (a: string, b: string, idA: string, idB: string): number => a.localeCompare(b) || idA.localeCompare(idB);

/** Everything the rule reads about a page, once it has been read. */
interface PageFacts {
  organisations: OrganisationRow[]; people: PersonRow[]; links: PersonIssueLink[]; issues: IssueRow[]; removed: Set<string>;
}

function suggestionsOf(item: SuggestionItem, facts: PageFacts): ItemSuggestions {
  const organisationIds = organisationsNamed(item.organisationName, facts.organisations);
  const organisationName = new Map(facts.organisations.map((row) => [row.id, row.name]));
  const eligible = facts.people.filter((row) => row.personType === "external" && row.personStatus === "active" && row.state === "active"
    && organisationIds.has(row.organisation) && row.scope === item.scope);
  const people = eligible.filter((row) => !facts.removed.has(`${item.id} ${keyOf("person", row.id)}`));
  // Issues come from every eligible person, including one already decided or linked: that person's links to issues are still facts.
  const suggestedPeople = new Set(eligible.map((row) => row.id));
  const linkedIssues = new Set(facts.links.filter((link) => suggestedPeople.has(link.person)).map((link) => link.issue));
  const issues = facts.issues
    .filter((row) => linkedIssues.has(row.id) && isOpenIssue(row.status) && row.state === "active" && row.scope === item.scope
      && !facts.removed.has(`${item.id} ${keyOf("issue", row.id)}`));
  if (suggestedPeople.size === 0) return nothing();
  people.sort((a, b) => byName(a.fullName, b.fullName, a.id, b.id));
  issues.sort((a, b) => byName(a.title, b.title, a.id, b.id));
  return {
    people: people.slice(0, MOST_SUGGESTED).map((row): PersonTarget => ({
      personId: row.id, fullName: row.fullName, ...(row.positionTitle ? { positionTitle: row.positionTitle } : {}), organisationName: organisationName.get(row.organisation) ?? "",
    })),
    issues: issues.slice(0, MOST_SUGGESTED).map((row): IssueTarget => ({ issueId: row.id, title: row.title, issueStatus: "open" })),
    moreNotShown: people.length > MOST_SUGGESTED || issues.length > MOST_SUGGESTED,
  };
}

/**
 * The suggestions of every item of a page, by item id. Each reader is called at most once for the whole page (never once per row), and
 * people, links and issues are read only when an earlier step found something to ask about. A failed read is returned as it is.
 */
export async function suggestionsForItems(items: readonly SuggestionItem[], readers: SuggestionReaders): Promise<ReadResult<Map<string, ItemSuggestions>>> {
  const result = new Map<string, ItemSuggestions>();
  if (items.length === 0) return { ok: true, value: result };
  const itemIds = items.map((item) => item.id);

  const organisations = await readers.organisations();
  if (!organisations.ok) return organisations;
  const organisationIds = new Set(items.flatMap((item) => [...organisationsNamed(item.organisationName, organisations.value)]));
  const people = organisationIds.size === 0 ? { ok: true as const, value: [] as PersonRow[] } : await readers.people([...organisationIds], PERSON_FIELDS_READ);
  if (!people.ok) return people;
  const personIds = [...new Set(people.value.map((row) => row.id))];
  const links = personIds.length === 0 ? { ok: true as const, value: [] as PersonIssueLink[] } : await readers.issueLinks(personIds);
  if (!links.ok) return links;
  const issueIds = [...new Set(links.value.map((link) => link.issue))];
  const issues = issueIds.length === 0 ? { ok: true as const, value: [] as IssueRow[] } : await readers.issues(issueIds);
  if (!issues.ok) return issues;
  const decided = await readers.decidedTargets(itemIds);
  if (!decided.ok) return decided;
  const linked = await readers.linkedTargets(itemIds);
  if (!linked.ok) return linked;

  const removed = new Set([...decided.value, ...linked.value].map((target) => `${target.watchItem} ${keyOf(target.targetKind, target.target)}`));
  const facts: PageFacts = { organisations: organisations.value, people: people.value, links: links.value, issues: issues.value, removed };
  for (const item of items) result.set(item.id, suggestionsOf(item, facts));
  return { ok: true, value: result };
}
