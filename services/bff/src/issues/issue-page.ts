// F-022 T029 (FR-004, FR-007, FR-018; data-model sections 3 and 4): one issue as the signed-in user may see it. Every list below is
// read as that user, so a person, interaction or position they may not open is neither returned nor counted. A position shows its
// current approved wording or null ("No approved version yet"), never the wording of a draft.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type UserAccess } from "../../../../packages/access-model";
import { factsOf, hiddenFieldsOf } from "../access/record-facts";
import { viewerStatusOf } from "../positions/viewer-status";
import { hubUserNamesOf, UNNAMED_HUB_USER } from "../register/register-facts";
import { STORE_PAGE_SIZE, type RegisterReader } from "../register/register-reads";
import { newOrganisationCache, visibleReferencesOf } from "../register/stakeholder-cards";
import type { ReadResult } from "../register/visible-organisation";
import { rolesOf } from "../risks/risk-reference";
import { issueStatusOf } from "./issue-status";
import {
  textOrNull, type IssueAction, type IssueType, type IssueView, type LinkedInteraction, type LinkedPerson, type LinkedPosition,
} from "./issue-views";

/** A page lists at most 100 of each kind (contract maxItems 100): one store page. */
const ONE_PAGE = 1;
const POSITION_FIELDS = ["title", "positionType", "issue", "status", "currentApprovedVersion"];
const VERSION_FIELDS = ["position", "status", "proposedTitle", "proposedType", "body"];

/** The people linked to an issue (or to an interaction: the prefill reads the same rows), each with one role and the nearest organisation they may open. */
export async function linkedPeopleOf(reader: RegisterReader, issueId: string): Promise<ReadResult<LinkedPerson[]>> {
  const links = await reader.listAll("link", { where: { artefact: issueId }, fields: ["person", "artefact", "role", "linkDate"], pageSize: STORE_PAGE_SIZE }, ONE_PAGE);
  if (!links.ok) return links;
  if (links.value.rows.length === 0) return { ok: true, value: [] };
  const people = await reader.listIn("person", "id", links.value.rows.map((link) => String(link.person)), { fields: ["fullName", "personType", "organisation"], includeArchived: true });
  if (!people.ok) return people;
  const roles = await rolesOf(reader);
  if (!roles.ok) return roles;
  const organisations = await visibleReferencesOf(reader, people.value.flatMap((person) => (typeof person.organisation === "string" ? [person.organisation] : [])), newOrganisationCache());
  if (!organisations.ok) return organisations;
  const personById = new Map(people.value.map((person) => [person.id, person]));
  const roleById = new Map(roles.value.map((role) => [role.id, role]));
  const linked = links.value.rows.flatMap((link): LinkedPerson[] => {
    const person = personById.get(String(link.person));
    const role = roleById.get(String(link.role));
    if (person === undefined || role === undefined) return [];
    const organisation = typeof person.organisation === "string" ? organisations.value.get(person.organisation) ?? null : null;
    return [{ person: person.id, displayName: textOrNull(person.fullName) ?? UNNAMED_HUB_USER, role, organisation }];
  });
  return { ok: true, value: linked.sort((first, second) => first.displayName.localeCompare(second.displayName) || first.person.localeCompare(second.person) || first.role.id.localeCompare(second.role.id)) };
}

/** The interactions whose relation row the user may open: the store gives a row only to someone who may open both ends. */
async function linkedInteractionsOf(reader: RegisterReader, issueId: string): Promise<ReadResult<LinkedInteraction[]>> {
  const relations = await reader.listAll("issue-interaction", { where: { issue: issueId }, fields: ["issue", "interaction"], pageSize: STORE_PAGE_SIZE }, ONE_PAGE);
  if (!relations.ok) return relations;
  if (relations.value.rows.length === 0) return { ok: true, value: [] };
  const interactions = await reader.listIn("interaction", "id", relations.value.rows.map((relation) => String(relation.interaction)), { fields: ["subject", "occurredAt", "removal"] });
  if (!interactions.ok) return interactions;
  const shown = interactions.value.filter((interaction) => interaction.removal !== "archived" && interaction.removal !== "soft-deleted");
  const linked = shown.map((interaction): LinkedInteraction => ({ id: interaction.id, title: textOrNull(interaction.subject), date: textOrNull(interaction.occurredAt)?.slice(0, 10) ?? null }));
  return { ok: true, value: linked.sort((first, second) => (second.date ?? "").localeCompare(first.date ?? "") || first.id.localeCompare(second.id)) };
}

/**
 * The positions of the issue: those whose own issue it is, and those a draft the viewer may see proposes to link to it. The store
 * answers a never-approved position, and a draft, only to its audience, so nothing is filtered by the hub here (FR-019).
 */
async function linkedPositionsOf(reader: RegisterReader, issueId: string): Promise<ReadResult<LinkedPosition[]>> {
  const own = await reader.listAll("position", { where: { issue: issueId }, fields: POSITION_FIELDS, pageSize: STORE_PAGE_SIZE }, ONE_PAGE);
  if (!own.ok) return own;
  const proposing = await reader.listAll("position-version", { where: { proposedIssue: issueId }, fields: VERSION_FIELDS, pageSize: STORE_PAGE_SIZE }, ONE_PAGE);
  if (!proposing.ok) return proposing;
  const ownIds = new Set(own.value.rows.map((position) => position.id));
  const proposedIds = [...new Set(proposing.value.rows.filter((version) => version.status === "draft" || version.status === "in-review").map((version) => String(version.position)))].filter((id) => !ownIds.has(id));
  const proposed = proposedIds.length === 0 ? { ok: true as const, value: [] as StoredRecord[] } : await reader.listIn("position", "id", proposedIds, { fields: POSITION_FIELDS });
  if (!proposed.ok) return proposed;
  const positions = [...own.value.rows, ...proposed.value];
  if (positions.length === 0) return { ok: true, value: [] };
  const versions = await reader.listIn("position-version", "position", positions.map((position) => position.id), { fields: VERSION_FIELDS });
  if (!versions.ok) return versions;
  const listed = positions.map((position): LinkedPosition => {
    const seen = versions.value.filter((version) => version.position === position.id);
    const open = seen.find((version) => version.status === "draft" || version.status === "in-review");
    // A never-approved position is shown by its open version; an approved one keeps its approved title, since the card says "Approved".
    const shownBy = position.status === "never-approved" && open !== undefined ? { title: open.proposedTitle, type: open.proposedType } : { title: position.title, type: position.positionType };
    const current = position.status === "approved" ? seen.find((version) => version.id === position.currentApprovedVersion) : undefined;
    return {
      id: position.id, title: String(shownBy.title ?? ""), positionType: String(shownBy.type ?? ""), viewerStatus: viewerStatusOf(position.status, seen),
      approvedWording: textOrNull(current?.body), proposed: !ownIds.has(position.id),
    };
  });
  return { ok: true, value: listed.sort((first, second) => first.title.localeCompare(second.title) || first.id.localeCompare(second.id)) };
}

/** The buttons to show. Each door decides again; this only avoids offering what would be refused. */
export function actionsOf(user: UserAccess, row: StoredRecord): IssueAction[] {
  const facts = factsOf("issue", row);
  const mayEdit = decideAction(user, "edit", facts).allowed;
  const mayCreatePosition = decideAction(user, "create", factsOf("position", { scope: row.scope, sensitivity: row.sensitivity, responsiblePerson: user.hubUserId })).allowed;
  return [
    ...(mayEdit ? ["edit" as const, issueStatusOf(row.status) === "open" ? "close" as const : "reopen" as const, "link" as const] : []),
    ...(mayCreatePosition ? ["new-position" as const] : []),
  ];
}

/** The whole page of an issue the user has just been allowed to read (`row` is already masked by F-006). */
export async function issueViewOf(reader: RegisterReader, row: StoredRecord): Promise<ReadResult<IssueView>> {
  const user = await reader.user();
  const people = await linkedPeopleOf(reader, row.id);
  if (!people.ok) return people;
  const interactions = await linkedInteractionsOf(reader, row.id);
  if (!interactions.ok) return interactions;
  const positions = await linkedPositionsOf(reader, row.id);
  if (!positions.ok) return positions;
  const owners = await hubUserNamesOf(reader, [String(row.responsiblePerson)]);
  if (!owners.ok) return owners;
  const category = typeof row.category === "string" ? await reader.readOne("category", row.category, ["name"]) : undefined;
  if (category !== undefined && !category.ok) return category;
  const hidden = hiddenFieldsOf(user, "issue");
  return {
    ok: true,
    value: {
      id: row.id, version: String(row.version), title: String(row.title ?? ""), issueType: row.issueType as IssueType, status: issueStatusOf(row.status),
      owner: owners.value(String(row.responsiblePerson)), description: hidden.includes("description") ? null : textOrNull(row.description),
      stateOfPlay: hidden.includes("stateOfPlay") ? null : textOrNull(row.stateOfPlay), category: textOrNull(category?.ok ? category.value?.name : undefined),
      sensitivity: row.sensitivity as IssueView["sensitivity"], people: people.value, interactions: interactions.value, positions: positions.value,
      allowedActions: actionsOf(user, row),
    },
  };
}
