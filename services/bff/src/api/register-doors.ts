// F-014's register doors (contracts/register-bff.openapi.yaml; F-013's record-door conventions RDC-01 to RDC-13).
// This file holds the route table of all 19 operations and the six read doors T016 builds:
//   GET  /api/v1/register/stakeholders                    listStakeholders
//   POST /api/v1/register/stakeholders/search             searchStakeholders
//   GET  /api/v1/register/people/{id}                     getPersonRecord
//   GET  /api/v1/register/organisations/{id}              getOrganisationRecord
//   GET  /api/v1/register/organisations/{id}/people       listOrganisationPeople
//   GET  /api/v1/register/reference-values/{list}         listReferenceValues
// T019's five write-side doors (checkDuplicates, createPerson, updatePerson, createOrganisation, updateOrganisation)
// are in register-write-doors.ts, and T021's three owner doors (changePrimaryOwner, addSecondaryOwner,
// endSecondaryOwner) in register-owner-doors.ts; all are served from the table at the end of this file. Every other
// operation answers 501 until the task that builds it.
//
// Each door does three things, in this order, as F-013's doors do:
//   1 checks every input against its limit and refuses with 400 naming the parameter, before the store is asked;
//   2 reads through F-006 as the signed-in user (register-reads.ts), failing closed; no logging is done here;
//   3 builds the views (register-views.ts). Every organisation reference goes through visible-organisation.ts.
import type { ListQuery, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { TableName } from "../../../../packages/canonical-model/types";
import { searchRecords } from "../access/access-reads";
import { lastContactOf, linkedListsOf } from "../register/linked-records";
import { organisationTypeCountsOf } from "../register/organisation-type-counts";
import { freshStates, mergedPage, statesOfText, statesText, type PageSource } from "../register/merged-pages";
import { WHO_CAN_SEE_FALLBACK } from "../config/environment-profile";
import { buildTrustFacts, type WhoCanSeeResolver } from "../records/trust-facts";
import { artefactsOf, assignmentsOf, contactOf, hubUserNamesOf, primaryOwnerIdOf } from "../register/register-facts";
import { createRegisterReader, onceEach, organisationReaderOf, organisationRowOf, type RegisterReader } from "../register/register-reads";
import { buildCardView, ownersSectionOf, organisationRecordViewOf, personNameOf, personRecordViewOf } from "../register/register-views";
import { fieldsOfList, isReferenceList, referenceRefOf, tableOfList, valuesOfList, type ReferenceRow } from "../register/reference-values";
import { peopleSeenInRole, retiredRolesSeenOf, rolesSeenOf, type RetiredRoleSeen, type RoleRow } from "../register/roles-seen";
import {
  cardsOf, newOrganisationCache, ORGANISATION_CARD_FIELDS, PERSON_CARD_FIELDS, referenceRowOf, visibleReferencesOf,
} from "../register/stakeholder-cards";
import { rollUpOf } from "../register/roll-up";
import { asOpinionRead, STATUS_ONLY_FIELDS, summaryFor } from "../relationships/opinion-read-log";
import { mayReadAssessments } from "../relationships/relationship-reads";
import { stakeholderIdsWithStatus, type RelationshipStatus } from "../relationships/relationship-status";
import { organisationTreeOf, reattachBelowHiddenLevels } from "../register/organisation-tree";
import { nearestVisible, requestedOrganisation, visibleAbove, type OrganisationRef } from "../register/visible-organisation";
import { issueCursor, nextSearchCursor, readCursor, readSearchCursor } from "./record-cursor";
import type { RegisterDoor, RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices, RegisterOperation, RegisterRoute } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";
import {
  checkDuplicatesDoor, createOrganisationDoor, createPersonDoor, problemOfWrite, refusedAndLogged, updateOrganisationDoor, updatePersonDoor,
} from "./register-write-doors";
import { decideAction } from "../../../../packages/access-model";
import { factsOf } from "../access/record-facts";
import { addSecondaryOwnerDoor, changePrimaryOwnerDoor, endSecondaryOwnerDoor } from "./register-owner-doors";
import { archiveStakeholderDoor, confirmStakeholderDoor } from "./register-status-doors";
import { addReferenceValueDoor, changeReferenceValueDoor } from "./register-reference-doors";
import { reorderReferenceValuesDoor } from "./register-reference-order-door";

// ----- the route table: every operation of the contract, and nothing else -----

export type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices, RegisterOperation, RegisterRoute } from "./register-door-call";

const BASE = "/api/v1/register";
const SEGMENT = "([^/]+)";
const KIND = "(people|organisations)";

/** Method, path pattern and operation, in the contract's order. A path value is one segment, never decoded here. */
const ROUTES: ReadonlyArray<{ method: string; pattern: RegExp; operation: RegisterOperation; names: ReadonlyArray<keyof Omit<RegisterRoute, "operation">> }> = [
  { method: "GET", pattern: /^\/stakeholders$/, operation: "listStakeholders", names: [] },
  { method: "POST", pattern: /^\/stakeholders\/search$/, operation: "searchStakeholders", names: [] },
  { method: "POST", pattern: /^\/people$/, operation: "createPerson", names: [] },
  { method: "GET", pattern: new RegExp(`^/people/${SEGMENT}$`), operation: "getPersonRecord", names: ["id"] },
  { method: "PATCH", pattern: new RegExp(`^/people/${SEGMENT}$`), operation: "updatePerson", names: ["id"] },
  { method: "POST", pattern: /^\/organisations$/, operation: "createOrganisation", names: [] },
  { method: "GET", pattern: new RegExp(`^/organisations/${SEGMENT}$`), operation: "getOrganisationRecord", names: ["id"] },
  { method: "PATCH", pattern: new RegExp(`^/organisations/${SEGMENT}$`), operation: "updateOrganisation", names: ["id"] },
  { method: "GET", pattern: new RegExp(`^/organisations/${SEGMENT}/tree$`), operation: "getOrganisationTree", names: ["id"] },
  { method: "GET", pattern: new RegExp(`^/organisations/${SEGMENT}/people$`), operation: "listOrganisationPeople", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${KIND}/${SEGMENT}/archive$`), operation: "archiveStakeholder", names: ["kind", "id"] },
  { method: "POST", pattern: new RegExp(`^/${KIND}/${SEGMENT}/confirm$`), operation: "confirmStakeholder", names: ["kind", "id"] },
  { method: "PUT", pattern: new RegExp(`^/${KIND}/${SEGMENT}/primary-owner$`), operation: "changePrimaryOwner", names: ["kind", "id"] },
  { method: "POST", pattern: new RegExp(`^/${KIND}/${SEGMENT}/secondary-owners$`), operation: "addSecondaryOwner", names: ["kind", "id"] },
  { method: "POST", pattern: new RegExp(`^/${KIND}/${SEGMENT}/secondary-owners/${SEGMENT}/end$`), operation: "endSecondaryOwner", names: ["kind", "id", "assignmentId"] },
  { method: "POST", pattern: /^\/duplicate-check$/, operation: "checkDuplicates", names: [] },
  { method: "GET", pattern: new RegExp(`^/reference-values/${SEGMENT}$`), operation: "listReferenceValues", names: ["list"] },
  { method: "POST", pattern: new RegExp(`^/reference-values/${SEGMENT}$`), operation: "addReferenceValue", names: ["list"] },
  { method: "PATCH", pattern: new RegExp(`^/reference-values/${SEGMENT}/${SEGMENT}$`), operation: "changeReferenceValue", names: ["list", "id"] },
  { method: "POST", pattern: new RegExp(`^/reference-values/${SEGMENT}/order$`), operation: "reorderReferenceValues", names: ["list"] },
  { method: "GET", pattern: /^\/summary\/by-organisation-type$/, operation: "countsByOrganisationType", names: [] },
];

/** The register operation a request names, or undefined for any method and path the contract does not declare. */
export function registerRouteOf(method: string | undefined, path: string): RegisterRoute | undefined {
  if (method === undefined || !path.startsWith(`${BASE}/`)) return undefined;
  const rest = path.slice(BASE.length);
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(rest);
    if (!match) continue;
    const found: RegisterRoute = { operation: route.operation };
    route.names.forEach((name, index) => { found[name] = match[index + 1]; });
    return found;
  }
  return undefined;
}

/** The changing operations whose contract has no request body: the path names all they need. */
const WRITES_WITHOUT_BODY: readonly RegisterOperation[] = ["archiveStakeholder", "confirmStakeholder", "endSecondaryOwner"];

/**
 * Whether an operation reads a JSON body. A GET, and a change the contract gives no body, takes none; the server then
 * refuses a body sent to it, as it refuses one on every route that takes none.
 */
export function registerOperationTakesBody(operation: RegisterOperation): boolean {
  if (WRITES_WITHOUT_BODY.includes(operation)) return false;
  return ROUTES.find((route) => route.operation === operation)?.method !== "GET";
}

// ----- the doors -----

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CURSOR = /^[A-Za-z0-9_-]{1,2048}$/;
const STATUS = /^[a-z0-9-]{1,36}$/;
const MAX_KEYWORD = 100;
const MAX_PAGE_SIZE = 100;
/** The units an organisation filter or people list follows: 10 pages of 100 (the read limit of register-reads.ts). */
const MAX_UNIT_PAGES = 10;
/** The organisation page's roll-up covers its first 100 visible units (nfr-verification-plan NFR-001). */
export const PAGE_ROLL_UP_UNIT_PAGES = 1;

const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
const unavailable: RegisterDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };
const ok = (body: unknown): RegisterDoorOutcome => ({ kind: "ok", body });

/** The problem for a failed read: the settings read's store failure when there was one, else the read's own. */
function problemOf(reader: RegisterReader, failure: ConnectorFailureResult, shape: "one" | "many"): RegisterDoorOutcome {
  return { kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, shape) };
}

/** Query parameters: only the named ones, each at most once. The first one outside names itself. */
function checkedQuery(query: URLSearchParams, allowed: readonly string[]): { values: Record<string, string>; refusal?: RegisterDoorOutcome } {
  const values: Record<string, string> = {};
  for (const name of new Set(query.keys())) {
    if (!allowed.includes(name)) return { values, refusal: refused(name.slice(0, 60)) };
    const all = query.getAll(name);
    if (all.length > 1) return { values, refusal: refused(name) };
    values[name] = all[0];
  }
  return { values };
}

function pageSizeOfText(text: string | undefined): number | undefined | "refused" {
  if (text === undefined) return undefined;
  if (!/^\d{1,3}$/.test(text)) return "refused";
  const size = Number(text);
  return size >= 1 && size <= MAX_PAGE_SIZE ? size : "refused";
}

const booleanOf = (text: string | undefined): boolean | undefined | "refused" =>
  text === undefined ? undefined : text === "true" ? true : text === "false" ? false : "refused";

function readerOf(services: RegisterDoorServices, call: RegisterDoorCall): RegisterReader | undefined {
  return createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
}

/** The card fields of a table, for every read whose rows become cards. */
const cardFieldsOf = (table: TableName) => (table === "person" ? PERSON_CARD_FIELDS : ORGANISATION_CARD_FIELDS);
const orderOf = (table: TableName): ListQuery["orderBy"] => ({ field: table === "person" ? "fullName" : "name", direction: "asc" });

/** One store source per table and per batch of at most 100 ids (`whereIn`). No ids for a filtered table: no source. */
function sourcesOf(table: TableName, base: ListQuery, inField?: { field: string; values: readonly string[] }): PageSource[] {
  const query: ListQuery = { ...base, fields: cardFieldsOf(table), orderBy: orderOf(table) };
  if (inField === undefined) return [{ table, query }];
  const unique = [...new Set(inField.values)];
  const sources: PageSource[] = [];
  for (let start = 0; start < unique.length; start += MAX_PAGE_SIZE) {
    sources.push({ table, query: { ...query, whereIn: { field: inField.field, values: unique.slice(start, start + MAX_PAGE_SIZE) } } });
  }
  return sources;
}

/** One page of cards from the sources, with the cursor for the next; the cursor is bound to the query (R-09). */
async function cardPage(
  services: RegisterDoorServices, reader: RegisterReader, sources: readonly PageSource[], bound: Record<string, unknown>, cursor: string | undefined, pageSize: number,
): Promise<RegisterDoorOutcome> {
  const key = services.cursorKey!;
  let states = freshStates(sources.length);
  if (cursor !== undefined) {
    const text = readCursor(key, cursor, bound);
    const read = text === undefined ? undefined : statesOfText(text, sources.length);
    if (read === undefined) return refused("cursor");
    states = read;
  }
  if (sources.length === 0) return ok({ cards: [], pageSize });
  const page = await mergedPage(reader, sources, states, pageSize);
  if (!page.ok) return problemOf(reader, page.failure, "many");
  const cards = await cardsOf(reader, page.value.rows, newOrganisationCache(), (services.now ?? (() => new Date()))(), whoCanSeeOf(services));
  if (!cards.ok) return problemOf(reader, cards.failure, "many");
  const retired = await retiredRolesOnPage(reader, page.value.rows);
  if (!retired.ok) return problemOf(reader, retired.failure, "many");
  const next = page.value.next === undefined ? undefined : issueCursor(key, statesText(page.value.next), bound);
  return ok({
    cards: cards.value, pageSize,
    ...(retired.value.length === 0 ? {} : { retiredRolesSeen: retired.value }),
    ...(next === undefined ? {} : { nextCursor: next }),
  });
}

/**
 * F-034 CR-13 (D-13 item 2): the retired roles seen on the people of this page, from the links and interactions the user may
 * open. The register filter offers them, so it never needs the role list's retired values (administrator only).
 */
async function retiredRolesOnPage(
  reader: RegisterReader, rows: ReadonlyArray<{ table: TableName; row: StoredRecord }>,
): Promise<{ ok: true; value: RetiredRoleSeen[] } | { ok: false; failure: ConnectorFailureResult }> {
  const personIds = rows.filter((entry) => entry.table === "person").map((entry) => entry.row.id);
  const contact = await contactOf(reader, personIds);
  if (!contact.ok) return { ok: false, failure: contact.failure };
  const roleIds = [...new Set(contact.value.links.map((link) => link.role).filter((role): role is string => role !== null))];
  if (roleIds.length === 0) return { ok: true, value: [] };
  const read = await reader.listIn("role", "id", roleIds, { fields: ["name", "active"], includeArchived: true });
  if (!read.ok) return { ok: false, failure: read.failure };
  const roles = new Map<string, RoleRow>(read.value.map((role) => [role.id, { id: role.id, name: typeof role.name === "string" ? role.name : null, active: role.active !== false }]));
  return { ok: true, value: retiredRolesSeenOf(contact.value.links, contact.value.interactions, roles) };
}

const LIST_PARAMETERS = ["kind", "organisation", "owner", "roleSeen", "status", "personType", "relationshipStatus", "includeArchived", "pageSize", "cursor"];
const RELATIONSHIP_STATUS_VALUES = ["strong", "steady", "cooling", "at-risk", "not-assessed"];

/** GET /api/v1/register/stakeholders: one page of the people and organisations the user may open. */
export async function listStakeholdersDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  // A page whose cards show a relationship status writes one entry for it (F-025 FR-008, T031); the entry for restricted
  // records a page reads stays as F-014 wrote it when no card shows a status.
  return asOpinionRead(reader, "listStakeholders", () => listStakeholdersWith(services, call, reader), (body) => summaryFor(STATUS_ONLY_FIELDS, cardsShowingStatus(body.cards)), true);
}

/** The cards of a page that show a relationship status. */
function cardsShowingStatus(cards: unknown): number {
  if (!Array.isArray(cards)) return 0;
  return (cards as Array<{ relationshipStatus?: unknown }>).filter((card) => card.relationshipStatus !== null && card.relationshipStatus !== undefined).length;
}

async function listStakeholdersWith(services: RegisterDoorServices, call: RegisterDoorCall, reader: RegisterReader): Promise<RegisterDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, LIST_PARAMETERS);
  if (refusal) return refusal;
  const { kind, organisation, owner, roleSeen, status, personType, relationshipStatus } = values;
  if (kind !== undefined && kind !== "person" && kind !== "organisation") return refused("kind");
  if (relationshipStatus !== undefined && !RELATIONSHIP_STATUS_VALUES.includes(relationshipStatus)) return refused("relationshipStatus");
  if (organisation !== undefined && !UUID.test(organisation)) return refused("organisation");
  if (owner !== undefined && !UUID.test(owner)) return refused("owner");
  if (roleSeen !== undefined && (!UUID.test(roleSeen) || kind === "organisation")) return refused("roleSeen");
  if (status !== undefined && !STATUS.test(status)) return refused("status");
  if (personType !== undefined && ((personType !== "external" && personType !== "internal") || kind === "organisation")) return refused("personType");
  const includeArchived = booleanOf(values.includeArchived);
  if (includeArchived === "refused") return refused("includeArchived");
  const askedSize = pageSizeOfText(values.pageSize);
  if (askedSize === "refused") return refused("pageSize");
  if (values.cursor !== undefined && !CURSOR.test(values.cursor)) return refused("cursor");
  if (!services.cursorKey) return unavailable;
  // The units below an organisation come from the hierarchy query. Where it is not available, the filter answers 503
  // whatever the id, before the id is read, so the reply never tells a hidden id from a visible one (CR-F014-01).
  if (organisation !== undefined && !await reader.hierarchyAvailable()) return unavailable;
  // The filter reads assessments, so only a caller who may see them can use it (FR-007).
  if (relationshipStatus !== undefined && !(await mayReadAssessments(reader))) return refused("relationshipStatus");

  const pageSize = askedSize ?? await reader.defaultPageSize();
  const tables: TableName[] = kind === "person" || personType !== undefined || roleSeen !== undefined ? ["person"]
    : kind === "organisation" ? ["organisation"] : ["person", "organisation"];
  const bound = { door: "register-list", kind, organisation, owner, roleSeen, status, personType, relationshipStatus, includeArchived: includeArchived === true, pageSize };

  // Each filter narrows the ids each table may show; undefined means "no id filter on this table".
  const idsByTable = new Map<TableName, string[] | undefined>(tables.map((table) => [table, undefined]));
  const narrow = (table: TableName, ids: readonly string[]) => {
    const current = idsByTable.get(table);
    idsByTable.set(table, current === undefined ? [...new Set(ids)] : current.filter((id) => ids.includes(id)));
  };
  let personOrganisations: string[] | undefined;

  if (organisation !== undefined) {
    const requested = await requestedOrganisation(organisationReaderOf(reader, new Map(), new Set()), organisation);
    if (!requested.ok) return problemOf(reader, requested.failure, "many");
    // A hidden id and an unknown one give the same empty page; no hierarchy query is run on either (data-model §4).
    if (requested.value.kind === "unknown") return ok({ cards: [], pageSize });
    const units = await reader.listUnder(organisation, ["name", "parentOrganisation"], MAX_UNIT_PAGES);
    if (!units.ok) return units.failure.error.category === "unavailable" ? unavailable : problemOf(reader, units.failure, "many");
    const unitIds = units.value.rows.map((row) => row.id);
    if (tables.includes("organisation")) narrow("organisation", unitIds);
    personOrganisations = [organisation, ...unitIds];
  }
  if (owner !== undefined) {
    const owned = await reader.listAll("relationship-assignment", { where: { internalUser: owner, assignmentType: "primary-owner" }, fields: ["stakeholder", "end"] });
    if (!owned.ok) return problemOf(reader, owned.failure, "many");
    const now = (services.now ?? (() => new Date()))().getTime();
    const current = owned.value.rows.filter((row) => typeof row.end !== "string" || Date.parse(row.end) > now).map((row) => String(row.stakeholder));
    for (const table of tables) narrow(table, current);
  }
  if (roleSeen !== undefined) {
    // People whose Roles seen, as worked out for this user, holds the role (roles-seen.ts, FR-017): the links with the
    // role that the user may open, counted only on confirmed interactions the user may open.
    const links = await reader.listAll("link", { where: { role: roleSeen }, fields: ["person", "artefact", "role", "linkDate"] });
    if (!links.ok) return problemOf(reader, links.failure, "many");
    const linkRows = links.value.rows.map((row) => ({ id: row.id, person: String(row.person), artefact: String(row.artefact), role: roleSeen, linkDate: null }));
    const artefacts = [...new Set(linkRows.map((link) => link.artefact))];
    const interactions = artefacts.length === 0 ? { ok: true as const, value: [] as StoredRecord[] }
      : await reader.listIn("interaction", "id", artefacts, { fields: ["status"] });
    if (!interactions.ok) return problemOf(reader, interactions.failure, "many");
    const interactionRows = interactions.value.map((row) => ({ id: row.id, status: typeof row.status === "string" ? row.status : null }));
    narrow("person", peopleSeenInRole(linkRows, interactionRows, roleSeen));
  }

  if (relationshipStatus !== undefined) {
    // CR-F025-03 part A: the ids whose latest assessment has this status. Refused above for a caller without the profile.
    const withStatus = await stakeholderIdsWithStatus(reader, relationshipStatus as RelationshipStatus);
    if (!withStatus.ok) return problemOf(reader, withStatus.failure, "many");
    for (const table of tables) narrow(table, withStatus.value);
  }

  const sources: PageSource[] = [];
  for (const table of tables) {
    const where: Record<string, string> = {};
    if (status !== undefined) where[table === "person" ? "personStatus" : "status"] = status;
    if (table === "person" && personType !== undefined) where.personType = personType;
    const base: ListQuery = { where, includeArchived: includeArchived === true };
    const ids = idsByTable.get(table);
    if (table === "person" && personOrganisations !== undefined && ids !== undefined) {
      // People of the organisation and its units that another filter also left: one read gives each person's organisation,
      // so the page is made from the ids alone (a second `whereIn` on the same query would replace the organisation one).
      const people = ids.length === 0 ? { ok: true as const, value: [] as StoredRecord[] } : await reader.listIn("person", "id", ids, { fields: ["organisation"] });
      if (!people.ok) return problemOf(reader, people.failure, "many");
      const inOrganisation = people.value.filter((row) => personOrganisations!.includes(String(row.organisation))).map((row) => row.id);
      sources.push(...sourcesOf(table, base, { field: "id", values: inOrganisation }));
    } else if (table === "person" && personOrganisations !== undefined) {
      sources.push(...sourcesOf(table, base, { field: "organisation", values: personOrganisations }));
    } else {
      sources.push(...sourcesOf(table, base, ids === undefined ? undefined : { field: "id", values: ids }));
    }
  }
  return cardPage(services, reader, sources, bound, values.cursor, pageSize);
}

/**
 * The card rows of the search hits, in the store's hit order. A hit whose row the user's read does not return (hidden,
 * gone, or archived when archived records are left out) is dropped.
 */
async function rowsOfHits(
  reader: RegisterReader, hits: ReadonlyArray<{ table: TableName; id: string }>, includeArchived: boolean,
): Promise<{ ok: true; value: Array<{ table: TableName; row: StoredRecord }> } | { ok: false; failure: ConnectorFailureResult }> {
  const rowsById = new Map<string, StoredRecord>();
  for (const table of ["person", "organisation"] as const) {
    const ids = hits.filter((hit) => hit.table === table).map((hit) => hit.id);
    if (ids.length === 0) continue;
    const read = await reader.listIn(table, "id", ids, { fields: cardFieldsOf(table), includeArchived });
    if (!read.ok) return read;
    for (const row of read.value) rowsById.set(`${table}:${row.id}`, row);
  }
  const rows: Array<{ table: TableName; row: StoredRecord }> = [];
  for (const hit of hits) {
    const row = rowsById.get(`${hit.table}:${hit.id}`);
    if (row !== undefined) rows.push({ table: hit.table, row });
  }
  return { ok: true, value: rows };
}

const SEARCH_PROPERTIES = ["keyword", "kind", "personType", "includeArchived", "pageSize", "cursor"];

/** POST /api/v1/register/stakeholders/search: a keyword search; only hits the user may open, counted on this page. */
export async function searchStakeholdersDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const body = call.body;
  if (body === null || typeof body !== "object" || Array.isArray(body)) return refused("body");
  const unknown = Object.keys(body).find((property) => !SEARCH_PROPERTIES.includes(property));
  if (unknown !== undefined) return refused(unknown.slice(0, 60));
  const { keyword, kind, personType, includeArchived, pageSize: askedSize, cursor } = body as Record<string, unknown>;
  if (typeof keyword !== "string" || keyword.length < 1 || keyword.length > MAX_KEYWORD) return refused("keyword");
  if (kind !== undefined && kind !== "person" && kind !== "organisation") return refused("kind");
  if (personType !== undefined && ((personType !== "external" && personType !== "internal") || kind === "organisation")) return refused("personType");
  if (includeArchived !== undefined && typeof includeArchived !== "boolean") return refused("includeArchived");
  if (askedSize !== undefined && (typeof askedSize !== "number" || !Number.isInteger(askedSize) || askedSize < 1 || askedSize > MAX_PAGE_SIZE)) return refused("pageSize");
  if (cursor !== undefined && (typeof cursor !== "string" || !CURSOR.test(cursor))) return refused("cursor");
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const pageSize = (askedSize as number | undefined) ?? await reader.defaultPageSize();
  // The keyword is bound into the cursor's signature but never written into it (R-09).
  const bound = { door: "register-search", keyword, kind, personType, includeArchived: includeArchived === true, pageSize };
  const skip = cursor === undefined ? undefined : readSearchCursor(services.cursorKey, cursor as string, bound);
  if (cursor !== undefined && skip === undefined) return refused("cursor");

  const wantPeople = kind !== "organisation";
  const wantOrganisations = kind !== "person" && personType === undefined;
  // People are also found by their organisation's name (R-13), so organisations are searched for a person search too.
  const tables: TableName[] = wantPeople ? ["person", "organisation"] : ["organisation"];
  // The store's search takes one field list for every table it searches, and a person field is not an organisation
  // column, so the search returns ids only. Each table's card fields are then read as the user, by id (R-08).
  const found = await searchRecords(reader.request, keyword, { tables, top: pageSize, cursor: skip });
  if (found.status === "failure") return problemOf(reader, found, "many");
  const hitRows = await rowsOfHits(reader, onceEach(found.value.hits), includeArchived === true);
  if (!hitRows.ok) return problemOf(reader, hitRows.failure, "many");
  const hits = hitRows.value;
  const keep = (table: TableName, row: StoredRecord) => (includeArchived === true || row.state !== "archived")
    && (table !== "person" || personType === undefined || (row.personType ?? "external") === personType);

  const page: Array<{ table: TableName; row: StoredRecord }> = [];
  for (const hit of hits) {
    if (hit.table === "person" && wantPeople && keep("person", hit.row)) page.push(hit);
    if (hit.table === "organisation" && wantOrganisations && keep("organisation", hit.row)) page.push(hit);
  }
  // The people of each organisation found, and of its visible units, up to the page size.
  if (wantPeople) {
    const organisationHits = hits.filter((hit) => hit.table === "organisation").map((hit) => hit.row.id);
    for (const organisationId of organisationHits) {
      if (page.length >= pageSize) break;
      const units = await reader.listUnder(organisationId, ["name"], 1);
      // Without the hierarchy query the organisation's own people are still found; nothing hidden is shown either way.
      if (!units.ok && units.failure.error.category !== "unavailable") return problemOf(reader, units.failure, "many");
      const organisations = [organisationId, ...(units.ok ? units.value.rows.map((row) => row.id) : [])];
      const people = await reader.listIn("person", "organisation", organisations, { fields: PERSON_CARD_FIELDS, includeArchived: includeArchived === true });
      if (!people.ok) return problemOf(reader, people.failure, "many");
      for (const row of people.value) {
        if (page.length >= pageSize) break;
        if (keep("person", row) && !page.some((entry) => entry.row.id === row.id)) page.push({ table: "person", row });
      }
    }
  }
  const cards = await cardsOf(reader, page.slice(0, pageSize), newOrganisationCache(), (services.now ?? (() => new Date()))(), whoCanSeeOf(services));
  if (!cards.ok) return problemOf(reader, cards.failure, "many");
  // F-006 leaves the store's cursor out when this page dropped a hidden hit, so "more follow" never hints at one.
  const nextCursor = nextSearchCursor(services.cursorKey, found.value.nextCursor, bound);
  return ok({ cards: cards.value, count: cards.value.length, pageSize, ...(nextCursor === undefined ? {} : { nextCursor }) });
}

const PERSON_PAGE_FIELDS = [...PERSON_CARD_FIELDS, "branch", "workEmail", "workPhone"];
const ORGANISATION_PAGE_FIELDS = [...ORGANISATION_CARD_FIELDS, "group", "organisationType", "earlierName", "nameChangedOn"];

/** An id from the path: a uuid, and the door takes no query string. */
function checkedIdOnly(call: RegisterDoorCall): RegisterDoorOutcome | undefined {
  if (call.route.id === undefined || !UUID.test(call.route.id)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return undefined;
}

const notFound: RegisterDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };

/** The words for who can see a record: this server's, or the fixed fallback when it has none (F-050 FR-017). */
const whoCanSeeOf = (services: RegisterDoorServices): WhoCanSeeResolver => services.whoCanSee ?? (() => WHO_CAN_SEE_FALLBACK);

/**
 * An id from the path and the one optional `view` parameter (F-050 CR-F050-03): `record` (the default) or `card`. Any
 * other value, a second `view` and any other parameter are refused, naming the parameter and never its value.
 */
function checkedIdAndView(call: RegisterDoorCall): { refusal?: RegisterDoorOutcome; view?: "record" | "card" } {
  if (call.route.id === undefined || !UUID.test(call.route.id)) return { refusal: refused("id") };
  for (const parameter of call.query.keys()) if (parameter !== "view") return { refusal: refused(parameter.slice(0, 60)) };
  const asked = call.query.getAll("view");
  if (asked.length > 1 || (asked.length === 1 && asked[0] !== "record" && asked[0] !== "card")) return { refusal: refused("view") };
  return { view: asked[0] === "card" ? "card" : "record" };
}

/**
 * The card view of one person or organisation (F-050 FR-016): the record, its current owner assignments and the nearest
 * organisation the user may open, each read as the user, and nothing else. A restricted record's read is logged by F-006's
 * read, exactly once, and fails closed when the log cannot be written.
 */
async function cardViewDoor(services: RegisterDoorServices, reader: RegisterReader, table: "person" | "organisation", id: string): Promise<RegisterDoorOutcome> {
  const cardFields = table === "person" ? PERSON_CARD_FIELDS : ORGANISATION_CARD_FIELDS;
  const read = await reader.readOne(table, id, [...cardFields, ...(table === "organisation" ? ["organisationType"] : [])]);
  if (!read.ok) return problemOf(reader, read.failure, "one");
  // An archived record is the same 404 as a missing one: a hover card never opens on a record archived since the list loaded.
  if (read.value === undefined || read.value.state === "archived") return notFound;
  const row = read.value;
  const user = await reader.user();

  const cache = newOrganisationCache();
  cache.known.set(row.id, organisationRowOf(row));
  cache.checked.add(row.id);
  const aboveId = table === "person" ? row.organisation : row.parentOrganisation;
  let organisation: OrganisationRef | null = null;
  if (typeof aboveId === "string") {
    const references = await visibleReferencesOf(reader, [aboveId], cache);
    if (!references.ok) return problemOf(reader, references.failure, "one");
    organisation = references.value.get(aboveId) ?? null;
  }

  let primaryOwner = null;
  if (row.personType !== "internal") {
    const assignments = await assignmentsOf(reader, [row.id]);
    if (!assignments.ok) return problemOf(reader, assignments.failure, "one");
    const ownerId = primaryOwnerIdOf(assignments.value.get(row.id) ?? [], (services.now ?? (() => new Date()))());
    if (ownerId !== undefined) {
      const names = await hubUserNamesOf(reader, [ownerId]);
      if (!names.ok) return problemOf(reader, names.failure, "one");
      primaryOwner = names.value(ownerId);
    }
  }

  let organisationType = null;
  let organisationStatus = null;
  if (table === "organisation") {
    const references = await referenceRowsOf(reader, [], [row.organisationType, row.status]);
    if (!references.ok) return problemOf(reader, references.failure, "one");
    organisationType = referenceRefOf(row.organisationType, references.value.categories);
    organisationStatus = referenceRefOf(row.status, references.value.categories);
  }
  return ok(buildCardView(table, row, { user, organisation, primaryOwner, organisationType, organisationStatus, trust: buildTrustFacts(row, whoCanSeeOf(services)) }));
}

/** GET /api/v1/register/people/{id}: one person's page; one the user may not open is the same 404 as a missing one. */
export async function getPersonRecordDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const checked = checkedIdAndView(call);
  if (checked.refusal) return checked.refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  if (checked.view === "card") return cardViewDoor(services, reader, "person", call.route.id!);
  const read = await reader.readOne("person", call.route.id!, PERSON_PAGE_FIELDS);
  if (!read.ok) return problemOf(reader, read.failure, "one");
  if (read.value === undefined) return notFound;
  const row = read.value;
  const user = await reader.user();
  const now = (services.now ?? (() => new Date()))();

  let organisation: OrganisationRef | null = null;
  if (typeof row.organisation === "string") {
    const references = await visibleReferencesOf(reader, [row.organisation], newOrganisationCache());
    if (!references.ok) return problemOf(reader, references.failure, "one");
    organisation = references.value.get(row.organisation) ?? null;
  }
  const contact = await contactOf(reader, [row.id]);
  if (!contact.ok) return problemOf(reader, contact.failure, "one");
  const roleIds = [...new Set(contact.value.links.map((link) => link.role).filter((role): role is string => role !== null))];
  const roles = new Map<string, RoleRow>();
  if (roleIds.length > 0) {
    const read = await reader.listIn("role", "id", roleIds, { fields: ["name", "active"], includeArchived: true });
    if (!read.ok) return problemOf(reader, read.failure, "one");
    for (const role of read.value) roles.set(role.id, { id: role.id, name: typeof role.name === "string" ? role.name : null, active: role.active !== false });
  }
  const artefacts = await artefactsOf(reader, contact.value);
  if (!artefacts.ok) return problemOf(reader, artefacts.failure, "one");

  const internal = row.personType === "internal";
  let owners = ownersSectionOf([], (id) => ({ id, displayName: "" }), now);
  if (!internal) {
    const assignments = await assignmentsOf(reader, [row.id]);
    if (!assignments.ok) return problemOf(reader, assignments.failure, "one");
    const mine = assignments.value.get(row.id) ?? [];
    const names = await hubUserNamesOf(reader, mine.map((assignment) => String(assignment.internalUser)));
    if (!names.ok) return problemOf(reader, names.failure, "one");
    owners = ownersSectionOf(mine, names.value, now);
  }
  return ok(personRecordViewOf({
    user, row, organisation, owners,
    // An internal person's responsible person is their paired hub user, named as the person is (FS-DM-09).
    responsiblePerson: internal && typeof row.hubUser === "string" ? { id: row.hubUser, displayName: personNameOf(row) } : null,
    rolesSeen: rolesSeenOf(contact.value.links, contact.value.interactions, roles),
    linked: linkedListsOf(contact.value.links, artefacts.value),
    trust: buildTrustFacts(row, whoCanSeeOf(services)),
  }));
}

/** GET /api/v1/register/organisations/{id}: one organisation's page, its roll-up over its people and visible units. */
export async function getOrganisationRecordDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const checked = checkedIdAndView(call);
  if (checked.refusal) return checked.refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  if (checked.view === "card") return cardViewDoor(services, reader, "organisation", call.route.id!);
  const read = await reader.readOne("organisation", call.route.id!, ORGANISATION_PAGE_FIELDS);
  if (!read.ok) return problemOf(reader, read.failure, "one");
  if (read.value === undefined) return notFound;
  // Only now, with the organisation found as the user, may a missing hierarchy query be told (CR-F014-01).
  if (services.access.registerStore === undefined) return unavailable;
  const row = read.value;
  const user = await reader.user();
  const now = (services.now ?? (() => new Date()))();

  const cache = newOrganisationCache();
  cache.known.set(row.id, organisationRowOf(row));
  cache.checked.add(row.id);
  let parent: OrganisationRef | null = null;
  if (typeof row.parentOrganisation === "string") {
    const visible = await nearestVisible(organisationReaderOf(reader, cache.known, cache.checked), row.parentOrganisation);
    if (!visible.ok) return problemOf(reader, visible.failure, "one");
    parent = visible.value;
  }
  const references = await referenceRowsOf(reader, [row.group], [row.organisationType, row.status]);
  if (!references.ok) return problemOf(reader, references.failure, "one");

  const rollUp = await rollUpOf(reader, row.id, PAGE_ROLL_UP_UNIT_PAGES);
  if (!rollUp.ok) return rollUp.failure.error.category === "unavailable" ? unavailable : problemOf(reader, rollUp.failure, "one");
  const contact = await contactOf(reader, rollUp.value.people);
  if (!contact.ok) return problemOf(reader, contact.failure, "one");
  const artefacts = await artefactsOf(reader, contact.value);
  if (!artefacts.ok) return problemOf(reader, artefacts.failure, "one");

  const assignments = await assignmentsOf(reader, [row.id]);
  if (!assignments.ok) return problemOf(reader, assignments.failure, "one");
  const mine = assignments.value.get(row.id) ?? [];
  const names = await hubUserNamesOf(reader, mine.map((assignment) => String(assignment.internalUser)));
  if (!names.ok) return problemOf(reader, names.failure, "one");

  return ok(organisationRecordViewOf({
    user, row, parent,
    group: referenceRefOf(row.group, references.value.groups),
    organisationType: referenceRefOf(row.organisationType, references.value.categories),
    organisationStatus: referenceRefOf(row.status, references.value.categories),
    owners: ownersSectionOf(mine, names.value, now),
    lastContact: lastContactOf(contact.value.links, contact.value.interactions),
    linked: linkedListsOf(contact.value.links, artefacts.value),
    rollUpComplete: rollUp.value.complete,
    trust: buildTrustFacts(row, whoCanSeeOf(services)),
  }));
}

/** The pages of 100 the tree reads under its focus; a hierarchy with more is cut and says so (`truncated`). */
const MAX_TREE_PAGES = 20;

/**
 * GET /api/v1/register/organisations/{id}/tree: the visible ancestors and the visible organisations below, at most 500
 * nodes (FR-018). The focus is read first as the user, so a hidden or missing id is the same 404 as on the page door;
 * a visible one with no hierarchy queries answers 503 and no part of a tree (CR-F014-01).
 */
export async function getOrganisationTreeDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const refusal = checkedIdOnly(call);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const read = await reader.readOne("organisation", call.route.id!, ["name", "parentOrganisation"]);
  if (!read.ok) return problemOf(reader, read.failure, "one");
  if (read.value === undefined) return notFound;
  if (!await reader.hierarchyAvailable()) return unavailable;
  const focus = organisationRowOf(read.value);

  const cache = newOrganisationCache();
  cache.known.set(focus.id, focus);
  cache.checked.add(focus.id);
  const organisations = organisationReaderOf(reader, cache.known, cache.checked);
  const above = await visibleAbove(organisations, focus.id);
  if (!above.ok) return above.failure.error.category === "unavailable" ? unavailable : problemOf(reader, above.failure, "one");
  const under = await reader.listUnder(focus.id, ["name", "parentOrganisation"], MAX_TREE_PAGES);
  if (!under.ok) return under.failure.error.category === "unavailable" ? unavailable : problemOf(reader, under.failure, "one");
  // A unit under a level the user may not open hangs under its nearest visible ancestor (FR-020).
  const attached = await reattachBelowHiddenLevels(organisations, focus.id, under.value.rows.map(organisationRowOf));
  if (!attached.ok) return attached.failure.error.category === "unavailable" ? unavailable : problemOf(reader, attached.failure, "one");

  return ok(organisationTreeOf(
    { id: focus.id, name: focus.name }, above.value.map((row) => ({ id: row.id, name: row.name })),
    attached.value.rows, under.value.complete && attached.value.complete,
  ));
}

/** The stakeholder groups and categories an organisation names, each read in one batch. */
async function referenceRowsOf(reader: RegisterReader, groupIds: unknown[], categoryIds: unknown[]) {
  const ids = (values: unknown[]) => values.filter((value): value is string => typeof value === "string");
  const groups = new Map<string, ReferenceRow>();
  const categories = new Map<string, ReferenceRow>();
  if (ids(groupIds).length > 0) {
    const read = await reader.listIn("stakeholder-group", "id", ids(groupIds), { fields: ["name", "active"], includeArchived: true });
    if (!read.ok) return read;
    for (const row of read.value) groups.set(row.id, referenceRowOf(row));
  }
  if (ids(categoryIds).length > 0) {
    const read = await reader.listIn("category", "id", ids(categoryIds), { fields: ["name", "parent", "active"], includeArchived: true });
    if (!read.ok) return read;
    for (const row of read.value) categories.set(row.id, referenceRowOf(row));
  }
  return { ok: true as const, value: { groups, categories } };
}

/** GET /api/v1/register/organisations/{id}/people: the people of the organisation and its visible units. */
export async function listOrganisationPeopleDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  if (call.route.id === undefined || !UUID.test(call.route.id)) return refused("id");
  const { values, refusal } = checkedQuery(call.query, ["includeArchived", "pageSize", "cursor"]);
  if (refusal) return refusal;
  const includeArchived = booleanOf(values.includeArchived);
  if (includeArchived === "refused") return refused("includeArchived");
  const askedSize = pageSizeOfText(values.pageSize);
  if (askedSize === "refused") return refused("pageSize");
  if (values.cursor !== undefined && !CURSOR.test(values.cursor)) return refused("cursor");
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const read = await reader.readOne("organisation", call.route.id, ["name"]);
  if (!read.ok) return problemOf(reader, read.failure, "one");
  if (read.value === undefined) return notFound;
  if (services.access.registerStore === undefined) return unavailable;
  const units = await reader.listUnder(call.route.id, ["name", "parentOrganisation"], MAX_UNIT_PAGES);
  if (!units.ok) return units.failure.error.category === "unavailable" ? unavailable : problemOf(reader, units.failure, "many");
  const pageSize = askedSize ?? await reader.defaultPageSize();
  const organisations = [call.route.id, ...units.value.rows.map((row) => row.id)];
  const bound = { door: "register-organisation-people", id: call.route.id, includeArchived: includeArchived === true, pageSize };
  const sources = sourcesOf("person", { includeArchived: includeArchived === true }, { field: "organisation", values: organisations });
  return cardPage(services, reader, sources, bound, values.cursor, pageSize);
}

/** The refusal for a caller who may not ask for retired values, or undefined when the caller may (the hub administrator). */
async function retiredValuesRefusal(reader: RegisterReader, table: TableName): Promise<RegisterDoorOutcome | undefined> {
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const decision = decideAction(user, "edit", factsOf(table, {}));
  return decision.allowed ? undefined : refusedAndLogged(reader, "listReferenceValues", "edit", table, decision);
}

/** GET /api/v1/register/reference-values/{list}: one page of a list's values, by name. */
export async function listReferenceValuesDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const list = call.route.list ?? "";
  if (!isReferenceList(list)) return refused("list");
  const { values, refusal } = checkedQuery(call.query, ["includeRetired", "side", "pageSize", "cursor"]);
  if (refusal) return refusal;
  const includeRetired = booleanOf(values.includeRetired);
  if (includeRetired === "refused") return refused("includeRetired");
  // F-034 CR-06: `side` filters the role list only; on any other list it is 400 naming side.
  if (values.side !== undefined && (list !== "role" || (values.side !== "stakeholder" && values.side !== "client"))) return refused("side");
  const askedSize = pageSizeOfText(values.pageSize);
  if (askedSize === "refused") return refused("pageSize");
  if (values.cursor !== undefined && !CURSOR.test(values.cursor)) return refused("cursor");
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  // F-034 CR-13 (D-13 item 1): the retired values are the administrator's. The door decides `edit` on the list's `configuration`
  // table, which only the hub administrator holds, so no role is named here; anyone else is 403, logged, with access.denied.
  if (includeRetired === true) {
    const refusalOfRetired = await retiredValuesRefusal(reader, tableOfList(list));
    if (refusalOfRetired !== undefined) return refusalOfRetired;
  }
  const pageSize = askedSize ?? await reader.defaultPageSize();
  const bound = { door: "register-reference-values", list, includeRetired: includeRetired === true, side: values.side ?? "", pageSize };
  let offset = 0;
  if (values.cursor !== undefined) {
    const text = readCursor(services.cursorKey, values.cursor, bound);
    if (text === undefined || !/^\d{1,5}$/.test(text)) return refused("cursor");
    offset = Number(text);
  }
  const table = tableOfList(list);
  const rows = await reader.listAll(table, { fields: fieldsOfList(list) });
  if (!rows.ok) return problemOf(reader, rows.failure, "many");
  const listed = valuesOfList(list, rows.value.rows.map(referenceRowOf), includeRetired === true);
  const all = values.side === undefined ? listed : listed.filter((value) => value.side === values.side);
  const page = all.slice(offset, offset + pageSize);
  const nextOffset = offset + pageSize;
  const nextCursor = nextOffset < all.length ? issueCursor(services.cursorKey, String(nextOffset), bound) : undefined;
  return ok({ values: page, pageSize, ...(nextCursor === undefined ? {} : { nextCursor }) });
}

/**
 * GET /api/v1/register/summary/by-organisation-type (F-051 FR-041, CR-F051-04): counts by organisation type of what the
 * user may open, for Home's charts. It takes no parameter.
 */
export async function countByOrganisationTypeDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  // CR-F025-09 (F-025 FR-008, F-051 T-51-07): the count leaves the list's trace. For a holder of the column profile the list
  // writes one summary entry for its cards that show a status; this door counts the same cards, so it writes the same one
  // entry (field names and a count, no value). Anyone else keeps the entry F-051 wrote, as the list does.
  const holder = await mayReadAssessments(reader);
  return asOpinionRead(reader, "countsByOrganisationType", () => countWith(reader), (body) => (holder ? summaryFor(STATUS_ONLY_FIELDS, cardsCounted(body)) : undefined), true);
}

/** The cards the counts cover: the stakeholders and the organisations the user may open. */
function cardsCounted(body: Record<string, unknown>): number {
  const total = (block: unknown) => (typeof (block as { total?: unknown })?.total === "number" ? (block as { total: number }).total : 0);
  return total(body.stakeholders) + total(body.organisations);
}

async function countWith(reader: RegisterReader): Promise<RegisterDoorOutcome> {
  const counts = await organisationTypeCountsOf(reader);
  if (!counts.ok) return problemOf(reader, counts.failure, "many");
  if (counts.value === "over_limit") return { kind: "problem", problem: { kind: "count_limit_reached" } };
  return ok(counts.value);
}

/** The doors built so far. Every other operation of the route table answers 501 until its task. */
const BUILT_DOORS: Partial<Record<RegisterOperation, RegisterDoor>> = {
  listStakeholders: listStakeholdersDoor,
  searchStakeholders: searchStakeholdersDoor,
  getPersonRecord: getPersonRecordDoor,
  getOrganisationRecord: getOrganisationRecordDoor,
  getOrganisationTree: getOrganisationTreeDoor,
  listOrganisationPeople: listOrganisationPeopleDoor,
  listReferenceValues: listReferenceValuesDoor,
  countsByOrganisationType: countByOrganisationTypeDoor,
  // The write doors answer with the record's page, read again after the change as the user (contract 200/201 body).
  checkDuplicates: checkDuplicatesDoor,
  createPerson: (services, call) => createPersonDoor(services, call, getPersonRecordDoor),
  updatePerson: (services, call) => updatePersonDoor(services, call, getPersonRecordDoor),
  createOrganisation: (services, call) => createOrganisationDoor(services, call, getOrganisationRecordDoor),
  updateOrganisation: (services, call) => updateOrganisationDoor(services, call, getOrganisationRecordDoor),
  // The owner doors answer the owners section from the stakeholder's page, read again after the change.
  changePrimaryOwner: (services, call) => changePrimaryOwnerDoor(services, call, pageDoorOf(call)),
  addSecondaryOwner: (services, call) => addSecondaryOwnerDoor(services, call, pageDoorOf(call)),
  endSecondaryOwner: (services, call) => endSecondaryOwnerDoor(services, call, pageDoorOf(call)),
  archiveStakeholder: archiveStakeholderDoor,
  confirmStakeholder: confirmStakeholderDoor,
  addReferenceValue: addReferenceValueDoor,
  changeReferenceValue: changeReferenceValueDoor,
  reorderReferenceValues: reorderReferenceValuesDoor,
};

/** The page door of the stakeholder an owner door's path names (`{kind}`: people or organisations). */
function pageDoorOf(call: RegisterDoorCall): RegisterDoor {
  return call.route.kind === "organisations" ? getOrganisationRecordDoor : getPersonRecordDoor;
}

/** Serves one register operation. */
export async function serveRegisterDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const door = BUILT_DOORS[call.route.operation];
  return door === undefined ? { kind: "not_built" } : door(services, call);
}
