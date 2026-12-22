// F-045 T060 (FR-006, NFR-PRV-02, NFR-PERF-10; data-model.md sections 1.2 to 1.4): the store reads the suggestion rule needs, made as the
// signed-in user through F-006, so a person, issue or decision the user may not open is not in them (and so is never suggested or counted).
// Each reader is one call for the whole page, never one per row (T-SPEED-05); `listIn` splits only when the store's own limit does.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import type { IssueRow, OrganisationRow, PersonIssueLink, PersonRow, SuggestionReaders, TargetOfItem } from "./suggestion-rule";

// F-006's second check reads each link's artefact once, as a possible draft interaction. The watch uses a link's artefact only as an id
// that it reads again as the user (an issue, or the watch item asked for), so that read is skipped, as F-021 does for commitment ids
// (ReadOptions.artefactsAreCommitmentIds; its name is F-021's). Without this a list of 25 rows made about 100 store requests (budget 10).
const ARTEFACT_IS_AN_ID_READ_NEXT = { artefactsAreCommitmentIds: true };

const text = (value: unknown): string => (typeof value === "string" ? value : "");
// The store reads a link's artefact as the bare record id (it is written as `<table>:<id>`), so a person's link to an issue is told from
// one to anything else only when that id is found among the issues read next.

/** The part of a result's rows that a reader keeps: the same failure when the read failed. */
function mapped<Row, Out>(read: ReadResult<Row[]>, keep: (row: Row) => Out[]): ReadResult<Out[]> {
  return read.ok ? { ok: true, value: read.value.flatMap(keep) } : read;
}

const organisationOf = (row: StoredRecord): OrganisationRow[] => [{ id: row.id, name: text(row.name), parentOrganisation: typeof row.parentOrganisation === "string" ? row.parentOrganisation : null }];

const personOf = (row: StoredRecord): PersonRow[] => [{
  id: row.id, fullName: text(row.fullName), ...(typeof row.positionTitle === "string" ? { positionTitle: row.positionTitle } : {}), organisation: text(row.organisation),
  personType: text(row.personType), personStatus: text(row.personStatus), state: text(row.state), scope: text(row.scope),
}];

/** A person's link to some artefact: it counts as an issue link when that artefact is among the issues the next read finds. */
const issueLinkOf = (row: StoredRecord): PersonIssueLink[] =>
  typeof row.artefact === "string" && typeof row.person === "string" ? [{ person: row.person, issue: row.artefact }] : [];

const issueOf = (row: StoredRecord): IssueRow[] => [{ id: row.id, title: text(row.title), status: text(row.status), state: text(row.state), scope: text(row.scope) }];

const decisionOf = (row: StoredRecord): TargetOfItem[] =>
  (row.targetKind === "person" || row.targetKind === "issue") && typeof row.target === "string" && typeof row.watchItem === "string"
    ? [{ watchItem: row.watchItem, targetKind: row.targetKind, target: row.target }] : [];

const personLinkOf = (row: StoredRecord): TargetOfItem[] =>
  typeof row.artefact === "string" && typeof row.person === "string" ? [{ watchItem: row.artefact, targetKind: "person", target: row.person }] : [];

const issueLinkTargetOf = (row: StoredRecord): TargetOfItem[] =>
  typeof row.issue === "string" && typeof row.watchItem === "string" ? [{ watchItem: row.watchItem, targetKind: "issue", target: row.issue }] : [];

export function suggestionReadersOf(reader: RegisterReader): SuggestionReaders {
  return {
    async organisations() {
      const read = await reader.listAll("organisation", { fields: ["name", "parentOrganisation"] });
      return mapped(read.ok ? { ok: true, value: read.value.rows } : read, organisationOf);
    },
    async people(organisationIds, fields) {
      return mapped(await reader.listIn("person", "organisation", organisationIds, { fields: [...fields] }), personOf);
    },
    async issueLinks(personIds) {
      return mapped(await reader.listIn("link", "person", personIds, { fields: ["person", "artefact"] }, ARTEFACT_IS_AN_ID_READ_NEXT), issueLinkOf);
    },
    async issues(issueIds) {
      return mapped(await reader.listIn("issue", "id", issueIds, { fields: ["title", "status", "state", "scope"] }), issueOf);
    },
    async decidedTargets(itemIds) {
      return mapped(await reader.listIn("watch-decision", "watchItem", itemIds, { fields: ["watchItem", "targetKind", "target"], includeArchived: true }), decisionOf);
    },
    async linkedTargets(itemIds) {
      const people = await reader.listIn("link", "artefact", itemIds, { fields: ["person", "artefact"] }, ARTEFACT_IS_AN_ID_READ_NEXT);
      if (!people.ok) return people;
      const issues = await reader.listIn("watch-item-issue", "watchItem", itemIds, { fields: ["watchItem", "issue"] });
      if (!issues.ok) return issues;
      return { ok: true, value: [...people.value.flatMap(personLinkOf), ...issues.value.flatMap(issueLinkTargetOf)] };
    },
  };
}
