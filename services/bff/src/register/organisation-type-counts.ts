// F-051 (FR-041; ADR-F051-03, DEC-F051-14): how many stakeholders and organisations the user may open there are of each
// organisation type, for Home's two charts. It walks the same F-006 read the list door uses, as the signed-in user, up
// to a cap, so nothing is counted that the user could not list. The answer names no record.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { rowsOfList } from "./reference-values";
import { STORE_PAGE_SIZE, type RegisterReader } from "./register-reads";
import { referenceRowOf } from "./stakeholder-cards";
import type { ReadResult } from "./visible-organisation";

export const COUNT_CAP_SETTING = "register.countRecordCap";
/** The most rows of one kind the walk reads; also the value used when the setting is absent or not 1 to 5,000. */
const MAX_COUNT_CAP = 5000;
/** The contract's limit on groups: the size of the organisation-type reference list. */
const MAX_GROUPS = 50;
const NO_TYPE_NAME = "No type set";

export interface CountGroup { organisationType: { id: string; name: string } | null; count: number }
export interface CountBlock { total: number; groups: CountGroup[] }
export interface OrganisationTypeCounts { stakeholders: CountBlock; organisations: CountBlock }

/** The counts, or "over_limit" when there are too many records to count: a partial number is never given. */
export type CountsRead = ReadResult<OrganisationTypeCounts | "over_limit">;

export function capOfSetting(text: string | undefined): number {
  const cap = text !== undefined && /^\d{1,4}$/.test(text) ? Number(text) : 0;
  return cap >= 1 && cap <= MAX_COUNT_CAP ? cap : MAX_COUNT_CAP;
}

/** Every row of one kind the user may open (archived left out, as the list does), or "over_limit". */
async function walk(reader: RegisterReader, table: "person" | "organisation", fields: string[], cap: number): Promise<ReadResult<StoredRecord[] | "over_limit">> {
  const read = await reader.listAll(table, { fields }, Math.ceil(cap / STORE_PAGE_SIZE));
  if (!read.ok) return read;
  const overLimit = !read.value.complete || read.value.rows.length > cap;
  return { ok: true, value: overLimit ? "over_limit" : read.value.rows };
}

/** Groups by type, largest first then by name. `null` is a record with no type the user can read. */
export function countBlockOf(typeIds: ReadonlyArray<string | null>, typeNames: ReadonlyMap<string, string>): CountBlock {
  const counts = new Map<string | null, number>();
  for (const id of typeIds) {
    const known = id !== null && typeNames.has(id) ? id : null;
    counts.set(known, (counts.get(known) ?? 0) + 1);
  }
  const nameOf = (group: CountGroup) => group.organisationType?.name ?? NO_TYPE_NAME;
  const groups = [...counts].map(([id, count]): CountGroup => (
    { organisationType: id === null ? null : { id, name: typeNames.get(id)! }, count }
  ));
  groups.sort((first, second) => second.count - first.count || nameOf(first).localeCompare(nameOf(second)));
  return { total: typeIds.length, groups };
}

const textOrNull = (value: unknown): string | null => (typeof value === "string" ? value : null);

export async function organisationTypeCountsOf(reader: RegisterReader): Promise<CountsRead> {
  // People first: a user whose role may not open the register is refused before anything else is read.
  await reader.user();
  const cap = capOfSetting(await reader.settingText(COUNT_CAP_SETTING));
  const people = await walk(reader, "person", ["organisation"], cap);
  if (!people.ok || people.value === "over_limit") return people as CountsRead;
  const organisations = await walk(reader, "organisation", ["organisationType"], cap);
  if (!organisations.ok || organisations.value === "over_limit") return organisations as CountsRead;

  // A person's organisation may be archived, so it is not among the ones counted. One the user may not open is not
  // returned here either, and that person is counted under "No type set".
  const typeOfOrganisation = new Map(organisations.value.map((row) => [row.id, textOrNull(row.organisationType)]));
  const others = people.value.map((row) => textOrNull(row.organisation))
    .filter((id): id is string => id !== null && !typeOfOrganisation.has(id));
  const archived = await reader.listIn("organisation", "id", others, { fields: ["organisationType"], includeArchived: true });
  if (!archived.ok) return archived;
  for (const row of archived.value) typeOfOrganisation.set(row.id, textOrNull(row.organisationType));

  const categories = await reader.listAll("category", { fields: ["name", "parent", "active"], includeArchived: true });
  if (!categories.ok) return categories;
  const typeNames = new Map(rowsOfList("organisation-type", categories.value.rows.map(referenceRowOf))
    .map((row) => [row.id, row.name ?? ""]));

  const stakeholders = countBlockOf(people.value.map((row) => typeOfOrganisation.get(String(row.organisation)) ?? null), typeNames);
  const organisationBlock = countBlockOf(organisations.value.map((row) => textOrNull(row.organisationType)), typeNames);
  const tooManyTypes = stakeholders.groups.length > MAX_GROUPS || organisationBlock.groups.length > MAX_GROUPS;
  return { ok: true, value: tooManyTypes ? "over_limit" : { stakeholders, organisations: organisationBlock } };
}
