// F-023 T031 (FR-008, FR-019, FR-022; data-model.md section 3): one risk page as the signed-in user may see it. Every
// list below is read as that user, so a hidden person, record or history line is neither returned nor counted.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type Sensitivity, type UserAccess } from "../../../../packages/access-model";
import type { EscalationLevel, TableName } from "../../../../packages/canonical-model/types";
import { factsOf, hiddenFieldsOf } from "../access/record-facts";
import type { ReferenceValueRef } from "../register/reference-values";
import { hubUserNamesOf, UNNAMED_HUB_USER } from "../register/register-facts";
import { STORE_PAGE_SIZE, type RegisterReader } from "../register/register-reads";
import type { HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";
import { mayChangeEscalation } from "./escalation";
import { bandOf, type RatingBand, type RiskMatrix } from "./rating-bands";
import { matrixSettingOf, riskCategoriesOf, rolesOf, type RoleRef } from "./risk-reference";

export interface EscalationState { level: EscalationLevel; by: HubUserRef; on: string }
export interface LinkedPerson { linkId: string; version: string; person: { id: string; displayName: string }; role: RoleRef }
export type RelatedTable = "issue" | "interaction";
export interface RelatedRecord { relationId: string; version: string; table: RelatedTable; id: string; title: string | null; status: string | null }
export interface EscalationEntry { entryType: "set" | "clear"; level: EscalationLevel; by: HubUserRef; on: string; note: string | null }
export interface RiskActions {
  mayEdit: boolean; mayChangeOwner: boolean; mayClose: boolean; mayEscalate: boolean; mayClear: boolean; mayArchive: boolean; mayLink: boolean;
}
export interface RiskRecordView {
  id: string; version: string; title: string; category: ReferenceValueRef | null; description: string | null; actions: string | null;
  likelihood: number; consequence: number; rating: number; band: RatingBand | null; status: "open" | "closed"; owner: HubUserRef;
  escalation: EscalationState | null; sensitivity: Sensitivity; archived: boolean; maskedFields: string[];
  people: LinkedPerson[]; related: RelatedRecord[]; history: EscalationEntry[];
  counts: { people: number; issues: number; interactions: number; history: number };
  complete: boolean; riskActions: RiskActions;
}

export const RISK_FIELDS = [
  "title", "category", "description", "actions", "likelihood", "consequence", "rating", "status", "escalated", "escalatedTo",
  "escalatedBy", "escalatedOn", "responsiblePerson", "scope", "sensitivity", "state",
];
/** A page lists at most this many links, relations and history lines (contract `complete`): two store pages. */
const PAGES_PER_LIST = 2;

/** How each table's rows are named in the related list. */
const RELATED_TITLE: Record<RelatedTable, string> = { issue: "title", interaction: "subject" };
export const relatedTableOf = (stored: unknown): RelatedTable => (stored === "srih_interaction" ? "interaction" : "issue");

const textOrNull = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);

/** The escalation as a view shows it, or null when the flag is off. */
export function escalationStateOf(row: StoredRecord, userRef: (hubUserId: string) => HubUserRef): EscalationState | null {
  if (row.escalated !== true) return null;
  return { level: row.escalatedTo as EscalationLevel, by: userRef(String(row.escalatedBy)), on: String(row.escalatedOn) };
}

/** The buttons to show. Each door decides again; this only avoids offering what would be refused. */
function riskActionsOf(user: UserAccess, row: StoredRecord): RiskActions {
  const facts = factsOf("risk", row);
  const archived = row.state === "archived";
  const open = row.status !== "closed";
  const escalated = row.escalated === true;
  const mayEdit = decideAction(user, "edit", facts).allowed && !archived;
  const mayEscalation = mayChangeEscalation(user, facts) && !archived;
  return {
    mayEdit,
    mayChangeOwner: mayEdit,
    mayClose: mayEdit && open && !escalated,
    mayEscalate: mayEscalation && open,
    mayClear: mayEscalation && escalated,
    mayArchive: decideAction(user, "delete", facts).allowed && !archived && !escalated,
    mayLink: mayEdit,
  };
}

interface ChildRows { links: StoredRecord[]; relations: StoredRecord[]; history: StoredRecord[]; complete: boolean }

async function childRowsOf(reader: RegisterReader, riskId: string): Promise<ReadResult<ChildRows>> {
  const list = (table: TableName, where: Record<string, string>, fields: string[]) =>
    reader.listAll(table, { where, fields, pageSize: STORE_PAGE_SIZE }, PAGES_PER_LIST);
  const links = await list("link", { artefact: riskId }, ["person", "artefact", "role"]);
  if (!links.ok) return links;
  const relations = await list("risk-relation", { risk: riskId }, ["risk", "relatedTable", "relatedRecord"]);
  if (!relations.ok) return relations;
  const history = await list("risk-escalation", { risk: riskId }, ["risk", "entryType", "level", "actedBy", "actedOn", "note"]);
  if (!history.ok) return history;
  return {
    ok: true,
    value: {
      links: links.value.rows, relations: relations.value.rows, history: history.value.rows,
      complete: links.value.complete && relations.value.complete && history.value.complete,
    },
  };
}

/** The linked people the user may open, by name. */
async function linkedPeopleOf(reader: RegisterReader, links: readonly StoredRecord[]): Promise<ReadResult<LinkedPerson[]>> {
  if (links.length === 0) return { ok: true, value: [] };
  const people = await reader.listIn("person", "id", links.map((link) => String(link.person)), { fields: ["fullName"], includeArchived: true });
  if (!people.ok) return people;
  const roles = await rolesOf(reader);
  if (!roles.ok) return roles;
  const names = new Map(people.value.map((row) => [row.id, textOrNull(row.fullName) ?? UNNAMED_HUB_USER]));
  const roleById = new Map(roles.value.map((role) => [role.id, role]));
  const linked = links.flatMap((link): LinkedPerson[] => {
    const displayName = names.get(String(link.person));
    const role = roleById.get(String(link.role));
    if (displayName === undefined || role === undefined) return [];
    return [{ linkId: link.id, version: String(link.version), person: { id: String(link.person), displayName }, role }];
  });
  return { ok: true, value: linked.sort((first, second) => first.person.displayName.localeCompare(second.person.displayName) || first.linkId.localeCompare(second.linkId)) };
}

/** The related issues and interactions the user may open, with their title and status. */
async function relatedRecordsOf(reader: RegisterReader, relations: readonly StoredRecord[]): Promise<ReadResult<RelatedRecord[]>> {
  const related: RelatedRecord[] = [];
  for (const table of ["issue", "interaction"] as const) {
    const wanted = relations.filter((relation) => relatedTableOf(relation.relatedTable) === table);
    if (wanted.length === 0) continue;
    const titleField = RELATED_TITLE[table];
    // An archived issue is still listed. A removed interaction is not: F-016 FR-035 takes it off every list.
    const records = await reader.listIn(table, "id", wanted.map((relation) => String(relation.relatedRecord)), {
      fields: [titleField, "status"], includeArchived: table === "issue",
    });
    if (!records.ok) return records;
    const byId = new Map(records.value.map((row) => [row.id, row]));
    for (const relation of wanted) {
      const record = byId.get(String(relation.relatedRecord));
      if (record === undefined) continue;
      related.push({ relationId: relation.id, version: String(relation.version), table, id: record.id, title: textOrNull(record[titleField]), status: textOrNull(record.status) });
    }
  }
  return { ok: true, value: related };
}

/** Newest first. A clearing note says what the description says, so it is hidden with it. */
function historyOf(rows: readonly StoredRecord[], userRef: (hubUserId: string) => HubUserRef, noteHidden: boolean): EscalationEntry[] {
  return [...rows]
    .sort((first, second) => String(second.actedOn).localeCompare(String(first.actedOn)) || first.id.localeCompare(second.id))
    .map((row) => ({
      entryType: row.entryType === "clear" ? "clear" : "set", level: row.level as EscalationLevel, by: userRef(String(row.actedBy)),
      on: String(row.actedOn), note: noteHidden ? null : textOrNull(row.note),
    }));
}

async function categoryRefOf(reader: RegisterReader, id: unknown): Promise<ReadResult<ReferenceValueRef | null>> {
  if (typeof id !== "string") return { ok: true, value: null };
  const categories = await riskCategoriesOf(reader);
  if (!categories.ok) return categories;
  return { ok: true, value: categories.value.find((category) => category.id === id) ?? null };
}

function headerOf(row: StoredRecord, matrix: RiskMatrix | null, userRef: (hubUserId: string) => HubUserRef) {
  const likelihood = Number(row.likelihood);
  const consequence = Number(row.consequence);
  return {
    id: row.id, version: String(row.version), title: String(row.title ?? ""), likelihood, consequence, rating: Number(row.rating),
    band: bandOf(matrix, likelihood, consequence), status: row.status === "closed" ? "closed" as const : "open" as const,
    owner: userRef(String(row.responsiblePerson)), escalation: escalationStateOf(row, userRef),
    sensitivity: row.sensitivity as Sensitivity, archived: row.state === "archived",
  };
}

export type RiskRow = Pick<RiskRecordView,
  "id" | "title" | "rating" | "band" | "likelihood" | "consequence" | "status" | "owner" | "escalation" | "sensitivity" | "archived">;

/** The register's rows for risks the user has just read: the names of one page's people are read together. */
export async function riskRowsOf(reader: RegisterReader, rows: readonly StoredRecord[], matrix: RiskMatrix | null): Promise<ReadResult<RiskRow[]>> {
  const hubUserIds = rows.flatMap((row) => [row.responsiblePerson, row.escalatedBy]).filter((id): id is string => typeof id === "string");
  const names = await hubUserNamesOf(reader, [...new Set(hubUserIds)]);
  if (!names.ok) return names;
  return {
    ok: true,
    value: rows.map((row) => {
      const { version: _version, ...listed } = headerOf(row, matrix, names.value);
      return listed;
    }),
  };
}

/** The whole page of a risk the user has just been allowed to read (`row`, already masked by F-006). */
export async function riskViewOf(reader: RegisterReader, row: StoredRecord): Promise<ReadResult<RiskRecordView>> {
  const user = await reader.user();
  const children = await childRowsOf(reader, row.id);
  if (!children.ok) return children;
  const people = await linkedPeopleOf(reader, children.value.links);
  if (!people.ok) return people;
  const related = await relatedRecordsOf(reader, children.value.relations);
  if (!related.ok) return related;
  const category = await categoryRefOf(reader, row.category);
  if (!category.ok) return category;
  const setting = await matrixSettingOf(reader);
  if (!setting.ok) return setting;
  const hubUserIds = [row.responsiblePerson, row.escalatedBy, ...children.value.history.map((entry) => entry.actedBy)].filter((id): id is string => typeof id === "string");
  const names = await hubUserNamesOf(reader, [...new Set(hubUserIds)]);
  if (!names.ok) return names;

  const hidden = hiddenFieldsOf(user, "risk");
  const noteHidden = hidden.includes("description");
  const history = historyOf(children.value.history, names.value, noteHidden);
  return {
    ok: true,
    value: {
      ...headerOf(row, setting.value.matrix, names.value),
      category: category.value,
      description: textOrNull(row.description),
      actions: textOrNull(row.actions),
      maskedFields: [...["description", "actions"].filter((field) => hidden.includes(field)), ...(noteHidden ? ["note"] : [])],
      people: people.value,
      related: related.value,
      history,
      counts: {
        people: people.value.length,
        issues: related.value.filter((record) => record.table === "issue").length,
        interactions: related.value.filter((record) => record.table === "interaction").length,
        history: history.length,
      },
      complete: children.value.complete,
      riskActions: riskActionsOf(user, row),
    },
  };
}
