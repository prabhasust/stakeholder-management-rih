// F-026 (FR-002, FR-005, FR-006, FR-010; data-model.md sections 5, 7 and 8, DEC-F026-01): which items a request's
// filters keep. Every read is made as the signed-in user, so a hidden person, organisation, link, role or item can never
// make a match. A filter value the user may not see is dropped exactly as one that does not exist: the reply is the same
// except for `droppedFilters` (FR-006), and the dropped value is never named.
import { rollUpOf } from "../register/roll-up";
import type { RegisterReader } from "../register/register-reads";
import { personNameOf, type HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";
import type { RoleRef } from "../risks/risk-reference";
import type { AccountabilityQuery, AccountabilityStatusFilter, StakeholderKind } from "../api/accountability-query";
import { ownersInOrder } from "./accountability-order";
import { ACCOUNTABILITY_READ_FIELDS, ITEM_TYPES, ownerNamesOf, readVisibleItems, type ItemsRead } from "./accountability-reads";
import type { AccountabilityItem } from "./accountability-rules";

/** The ids and pages of the store reads (data-model section 8): 100 per call, at most 10 pages, 3 unit pages. */
const IDS_PER_CALL = 100;
const UNIT_PAGES = 3;

/**
 * F-021 CR-F021-12 for the link reads: a link's artefact is used only as an item id, and the item is then read as the
 * user with its own check. The id of a draft interaction finds no issue, commitment or risk, so the second check need
 * not read each artefact as an interaction (one store call per link).
 */
const ITEM_IDS_ONLY = { artefactsAreCommitmentIds: true };

/**
 * Whether an item meets the status filter. `all-open` (the default) keeps every open item; `open`, `in-progress` and
 * `overdue` keep the items of that board column; `due-soon` the commitments due soon; `closed` every closed item,
 * Cancelled included; `all` every item.
 */
export function meetsStatus(item: AccountabilityItem, status: AccountabilityStatusFilter): boolean {
  switch (status) {
    case "all-open": return item.open;
    case "open": case "in-progress": case "overdue": return item.boardColumn === status;
    case "due-soon": return item.dueState === "due-soon";
    case "closed": return !item.open;
    case "all": return true;
  }
}

/**
 * Whether an item belongs in the board table (arrange=column). With the default status (`all-open`) a `column`
 * replaces the status; with any other status both apply. So "Show all <n> in the table" opens exactly the n items its
 * column holds under the same status (data-model section 5).
 */
export function meetsColumnView(item: AccountabilityItem, query: Pick<AccountabilityQuery, "status" | "column">): boolean {
  if (query.column === undefined) return meetsStatus(item, query.status);
  if (item.boardColumn !== query.column) return false;
  return query.status === "all-open" || meetsStatus(item, query.status);
}

/** The filters that were applied, named as the user may see them; a dropped one is not here. */
export interface AppliedFilters {
  owner?: HubUserRef;
  stakeholder?: { id: string; kind: StakeholderKind; displayName: string };
  role?: RoleRef;
}

/** The items that meet the owner, stakeholder and role filters, before status. */
export interface FilteredItems {
  items: AccountabilityItem[];
  complete: boolean;
  droppedFilters: number;
  applied: AppliedFilters;
  /** The name of every owner of the items read, as F-014 names hub users. */
  nameOf: (hubUserId: string) => HubUserRef;
}

// ------------------------------------------------------------------------------------------------- the stakeholder

interface StakeholderLinks { ref: NonNullable<AppliedFilters["stakeholder"]>; itemIds: string[]; complete: boolean }

/**
 * The items linked to the stakeholder, from the links the user may open: a person's own links, or, for an organisation,
 * the links of every person of F-014's roll-up. `undefined` when the user may not open the stakeholder or it does not exist.
 */
async function stakeholderLinks(reader: RegisterReader, id: string, kind: StakeholderKind): Promise<ReadResult<StakeholderLinks | undefined>> {
  const stakeholder = await reader.readOne(kind, id, kind === "person" ? ["fullName", "givenName", "familyName"] : ["name"]);
  if (!stakeholder.ok) return stakeholder;
  if (stakeholder.value === undefined) return { ok: true, value: undefined };
  const displayName = kind === "person" ? personNameOf(stakeholder.value) : String(stakeholder.value.name ?? "");
  const ref = { id, kind, displayName };

  if (kind === "person") {
    const links = await reader.listAll("link", { where: { person: id }, fields: ACCOUNTABILITY_READ_FIELDS.link }, undefined, ITEM_IDS_ONLY);
    if (!links.ok) return links;
    return { ok: true, value: { ref, itemIds: links.value.rows.map((link) => String(link.artefact)), complete: links.value.complete } };
  }
  const rollUp = await rollUpOf(reader, id, UNIT_PAGES);
  if (!rollUp.ok) return rollUp;
  if (rollUp.value.people.length === 0) return { ok: true, value: { ref, itemIds: [], complete: rollUp.value.complete } };
  const links = await reader.listIn("link", "person", rollUp.value.people, { fields: ACCOUNTABILITY_READ_FIELDS.link }, ITEM_IDS_ONLY);
  if (!links.ok) return links;
  return { ok: true, value: { ref, itemIds: links.value.map((link) => String(link.artefact)), complete: rollUp.value.complete } };
}

// ------------------------------------------------------------------------------------------------------- the role

/** The role, active or retired; `undefined` when the id is not a role. */
async function roleOf(reader: RegisterReader, id: string): Promise<ReadResult<RoleRef | undefined>> {
  const read = await reader.readOne("role", id, ["name", "side", "active"]);
  if (!read.ok || read.value === undefined) return read.ok ? { ok: true, value: undefined } : read;
  const row = read.value;
  return { ok: true, value: { id, name: String(row.name ?? ""), retired: row.active === false, side: row.side === "client" ? "client" : "stakeholder" } };
}

/** The items with at least one link in the role that the user may open, as F-023's `withRole`: 1 link call per 100 items. */
async function withRole(reader: RegisterReader, items: readonly AccountabilityItem[], roleId: string): Promise<ReadResult<{ items: AccountabilityItem[]; complete: boolean }>> {
  const linked = new Set<string>();
  let complete = true;
  for (let start = 0; start < items.length; start += IDS_PER_CALL) {
    const ids = items.slice(start, start + IDS_PER_CALL).map((item) => item.id);
    const links = await reader.listAll("link", { where: { role: roleId }, whereIn: { field: "artefact", values: ids }, fields: ["artefact"] }, undefined, ITEM_IDS_ONLY);
    if (!links.ok) return links;
    for (const link of links.value.rows) linked.add(String(link.artefact));
    complete &&= links.value.complete;
  }
  return { ok: true, value: { items: items.filter((item) => linked.has(item.id)), complete } };
}

// ------------------------------------------------------------------------------------------------------ the owner

/**
 * The items of this owner that the user may see (data-model section 7). Used only when a stakeholder filter means not
 * every item was read, so the owner is judged over every visible item, as the owner choices are.
 */
async function visibleItemsOwnedBy(reader: RegisterReader, ownerId: string, today: string): Promise<ReadResult<AccountabilityItem[]>> {
  const ids: string[] = [];
  for (const type of ITEM_TYPES) {
    const read = await reader.listAll(type, { where: { responsiblePerson: ownerId }, fields: ["responsiblePerson"] });
    if (!read.ok) return read;
    ids.push(...read.value.rows.map((row) => row.id));
  }
  if (ids.length === 0) return { ok: true, value: [] };
  const shown = await readVisibleItems(reader, today, ids);
  return shown.ok ? { ok: true, value: shown.value.items } : shown;
}

// ------------------------------------------------------------------------------------------------- every filter

/**
 * The items that meet the owner, stakeholder and role filters of the query (status is applied by the door), with how
 * many filters were dropped and how the applied ones are named.
 */
export async function filteredItems(reader: RegisterReader, today: string, query: AccountabilityQuery): Promise<ReadResult<FilteredItems>> {
  let droppedFilters = 0;
  const applied: AppliedFilters = {};

  // The stakeholder first: when it is applied, only its linked items are read (data-model section 8).
  let linked: StakeholderLinks | undefined;
  if (query.stakeholder !== undefined) {
    const found = await stakeholderLinks(reader, query.stakeholder.id, query.stakeholder.kind);
    if (!found.ok) return found;
    linked = found.value;
    if (linked === undefined) droppedFilters += 1;
    else applied.stakeholder = linked.ref;
  }
  const read: ReadResult<ItemsRead> = linked === undefined
    ? await readVisibleItems(reader, today)
    : await readVisibleItems(reader, today, [...new Set(linked.itemIds)]);
  if (!read.ok) return read;
  let items = read.value.items;
  let complete = read.value.complete && (linked?.complete ?? true);

  const names = await ownerNamesOf(reader, items);
  if (!names.ok) return names;

  if (query.owner !== undefined) {
    const choices = ownersInOrder(items.flatMap((item) => (item.ownerId === null ? [] : [item.ownerId])), (id) => names.value(id).displayName);
    const ownerId = query.owner;
    if (choices.includes(ownerId)) applied.owner = names.value(ownerId);
    else if (linked !== undefined) {
      // The owner has no item linked to the stakeholder; it is still a choice if it owns any item the user may see.
      const owned = await visibleItemsOwnedBy(reader, ownerId, today);
      if (!owned.ok) return owned;
      const ownedNames = owned.value.length === 0 ? undefined : await ownerNamesOf(reader, owned.value);
      if (ownedNames !== undefined && !ownedNames.ok) return ownedNames;
      if (ownedNames !== undefined) applied.owner = ownedNames.value(ownerId);
    }
    if (applied.owner === undefined) droppedFilters += 1;
    else items = items.filter((item) => item.ownerId === ownerId);
  }

  if (query.role !== undefined) {
    const role = await roleOf(reader, query.role);
    if (!role.ok) return role;
    if (role.value === undefined) droppedFilters += 1;
    else {
      const matched = await withRole(reader, items, role.value.id);
      if (!matched.ok) return matched;
      items = matched.value.items;
      complete &&= matched.value.complete;
      applied.role = role.value;
    }
  }
  return { ok: true, value: { items, complete, droppedFilters, applied, nameOf: names.value } };
}
