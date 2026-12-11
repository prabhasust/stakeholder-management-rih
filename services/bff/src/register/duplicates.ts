// F-014 (FR-008, FR-009, FR-020, A-08; data-model §4; threats T-03, T-04): the likely duplicates of a person or an
// organisation about to be saved, among the records the signed-in user may open.
// - People: the same work email; or the same full name and the same top organisation, units included, worked out over
//   the organisations the user may open (`visibleTop`).
// - Organisations: the same name.
// - Letter case and surrounding spaces are ignored.
// Every read is the user's own (register-reads.ts, through F-006), so a record the user may not open is never a
// candidate. The reply is built only from the matches found, so it is the same whether or not a hidden record matched.
// An organisation sent that the user may not open is treated as an unknown id: no name matching is done for it, and
// no hierarchy query is run on it (`requestedOrganisation`).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
import { searchRecords } from "../access/access-reads";
import { onceEach, organisationReaderOf, type RegisterReader } from "./register-reads";
import { requestedOrganisation, visibleTop, type OrganisationRow, type ReadResult } from "./visible-organisation";

export interface DuplicateInput {
  kind: "person" | "organisation";
  /** The record being changed, left out of its own matches. */
  exceptId?: string;
  fullName?: string;
  workEmail?: string;
  organisation?: string;
  name?: string;
}

/**
 * Rows a caller read once, so that many checks need no search each (F-033 NFR-PERF-10: the check step matches up to 50 rows a call).
 * Each list is every row the user may open, read as the user, so matching in memory finds what the search would, and no more.
 * A list that is missing, or was cut short by the read limit, is left out and the search is used as before. `known`, `checked` and
 * `tops` carry what one check learned about organisations to the next.
 */
export interface DuplicateCache {
  people?: StoredRecord[];
  organisations?: StoredRecord[];
  known: Map<string, OrganisationRow>;
  checked: Set<string>;
  tops: Map<string, string | null>;
}

export const emptyDuplicateCache = (): DuplicateCache => ({ known: new Map(), checked: new Set(), tops: new Map() });

export type DuplicateReason = "same-work-email" | "same-name-and-organisation" | "same-organisation-name";

export interface DuplicateMatch {
  id: string;
  kind: "person" | "organisation";
  displayName: string;
  reason: DuplicateReason;
}

/** The most matches a reply holds (contract `maxItems`). */
export const MAX_MATCHES = 20;
/** The store's search takes a keyword of 1 to 100 characters; a longer text cannot be searched for. */
const MAX_KEYWORD = 100;
const SEARCH_TOP = 100;

/** Text as it is compared: surrounding spaces removed, letter case ignored (FR-008, **Proposal**). */
export function normalised(text: unknown): string {
  return typeof text === "string" ? text.trim().toLocaleLowerCase("en-AU") : "";
}

type Read<T> = ReadResult<T>;

/** The rows of one table that the store's search finds for a text, read as the user with the fields wanted. */
async function rowsFoundFor(reader: RegisterReader, table: TableName, text: string, fields: string[]): Promise<Read<StoredRecord[]>> {
  const keyword = text.trim();
  if (keyword === "" || keyword.length > MAX_KEYWORD) return { ok: true, value: [] };
  const found = await searchRecords(reader.request, keyword, { tables: [table], top: SEARCH_TOP });
  if (found.status === "failure") return { ok: false, failure: found };
  const ids = onceEach(found.value.hits.filter((hit) => hit.table === table)).map((hit) => hit.id);
  if (ids.length === 0) return { ok: true, value: [] };
  return reader.listIn(table, "id", ids, { fields });
}

const nameOf = (row: StoredRecord, field: string) => (typeof row[field] === "string" ? String(row[field]) : "");

/** The likely duplicates of a person: same work email, or same name under the same visible top organisation. */
async function personMatches(reader: RegisterReader, input: DuplicateInput, cache?: DuplicateCache): Promise<Read<DuplicateMatch[]>> {
  const fields = ["fullName", "workEmail", "organisation"];
  const matches = new Map<string, DuplicateMatch>();
  const add = (row: StoredRecord, reason: DuplicateReason) => {
    if (row.id === input.exceptId || matches.has(row.id)) return;
    matches.set(row.id, { id: row.id, kind: "person", displayName: nameOf(row, "fullName"), reason });
  };

  const email = normalised(input.workEmail);
  if (email !== "") {
    // With the people already read, the exact comparison below is all the search would add.
    const byEmail = cache?.people ? { ok: true as const, value: cache.people } : await rowsFoundFor(reader, "person", input.workEmail!, fields);
    if (!byEmail.ok) return byEmail;
    for (const row of byEmail.value) if (normalised(row.workEmail) === email) add(row, "same-work-email");
  }

  const fullName = normalised(input.fullName);
  if (fullName !== "" && input.organisation !== undefined) {
    // The organisation sent is read as the user first. Hidden and unknown are the same: no name matching at all.
    const organisations = organisationReaderOf(reader, cache?.known ?? new Map<string, OrganisationRow>(), cache?.checked ?? new Set<string>());
    const requested = await requestedOrganisation(organisations, input.organisation);
    if (!requested.ok) return requested;
    if (requested.value.kind === "found") {
      const byName = cache?.people ? { ok: true as const, value: cache.people } : await rowsFoundFor(reader, "person", input.fullName!, fields);
      if (!byName.ok) return byName;
      const sameName = byName.value.filter((row) => normalised(row.fullName) === fullName && !matches.has(row.id) && row.id !== input.exceptId);
      if (sameName.length > 0) {
        const tops = cache?.tops ?? new Map<string, string | null>();
        const topOf = async (organisationId: string): Promise<Read<string | null>> => {
          if (tops.has(organisationId)) return { ok: true, value: tops.get(organisationId)! };
          const top = await visibleTop(organisations, organisationId);
          if (!top.ok) return top;
          tops.set(organisationId, top.value?.id ?? null);
          return { ok: true, value: top.value?.id ?? null };
        };
        const inputTop = await topOf(input.organisation);
        if (!inputTop.ok) return inputTop;
        for (const row of sameName) {
          if (typeof row.organisation !== "string") continue;
          const top = await topOf(row.organisation);
          if (!top.ok) return top;
          if (inputTop.value !== null && top.value === inputTop.value) add(row, "same-name-and-organisation");
        }
      }
    }
  }
  return { ok: true, value: [...matches.values()] };
}

/** The likely duplicates of an organisation: the same name. */
async function organisationMatches(reader: RegisterReader, input: DuplicateInput, cache?: DuplicateCache): Promise<Read<DuplicateMatch[]>> {
  const name = normalised(input.name);
  if (name === "") return { ok: true, value: [] };
  const found = cache?.organisations ? { ok: true as const, value: cache.organisations } : await rowsFoundFor(reader, "organisation", input.name!, ["name"]);
  if (!found.ok) return found;
  return {
    ok: true,
    value: found.value
      .filter((row) => normalised(row.name) === name && row.id !== input.exceptId)
      .map((row) => ({ id: row.id, kind: "organisation" as const, displayName: nameOf(row, "name"), reason: "same-organisation-name" as const })),
  };
}

/** The likely duplicates the user may open, in a fixed order (by id), at most 20. */
export async function likelyDuplicates(reader: RegisterReader, input: DuplicateInput, cache?: DuplicateCache): Promise<Read<DuplicateMatch[]>> {
  const found = input.kind === "person" ? await personMatches(reader, input, cache) : await organisationMatches(reader, input, cache);
  if (!found.ok) return found;
  // A fixed order, so two replies with the same matches are the same bytes.
  const sorted = [...found.value].sort((first, second) => first.id.localeCompare(second.id));
  return { ok: true, value: sorted.slice(0, MAX_MATCHES) };
}
