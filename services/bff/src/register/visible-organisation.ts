// F-014 (FR-008, FR-020, FS-ACC-03, FS-ACC-04; data-model §4; ADR-F014-04): the one place the register shows an
// organisation reference. Every reference goes through here, so a user never sees, by id, name or position, an
// organisation they may not open.
// - nearestVisible: the organisation itself if the user may open it, else the nearest one above it they may open, or
//   null. With the store's hierarchy queries unavailable (outside simulated mode, OI-F014-01) a hidden reference is null.
// - visibleTop: the highest organisation above that the user may open (the spec's "top organisation"), or itself.
// - requestedOrganisation: an organisation id taken from a request, read once as the user. A hidden id and a missing id
//   give the same answer, `unknown`, with the same one store call, and no hierarchy query is ever run on it.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";

/** An organisation row as the reader gives it: its id, its name and its parent's id as stored. */
export interface OrganisationRow {
  id: string;
  name: string;
  /** The stored parent id. It may name an organisation the user may not open, so it is never shown as it is. */
  parentOrganisation: string | null;
}

/** An organisation as a reply may show it (contract OrganisationRef). */
export interface OrganisationRef {
  id: string;
  name: string;
}

export type ReadResult<T> = { ok: true; value: T } | { ok: false; failure: ConnectorFailureResult };

/** The two store reads this module needs, both made as the signed-in user. */
export interface OrganisationReader {
  /** The organisation, or undefined when it is missing or the user may not open it (the store does not say which). */
  readOrganisation(id: string): Promise<ReadResult<OrganisationRow | undefined>>;
  /** The organisations above one that the user may open, in no promised order. */
  listAbove(id: string): Promise<ReadResult<OrganisationRow[]>>;
}

export type RequestedOrganisation = { kind: "found"; organisation: OrganisationRow } | { kind: "unknown" };

const refOf = (row: OrganisationRow): OrganisationRef => ({ id: row.id, name: row.name });

/**
 * The visible ancestors, nearest first. The store promises no order, and a hidden level breaks the chain of parent
 * ids, so the rows fall into runs that each follow their own parent ids. When there is more than one run, each run's
 * lowest row is asked how many visible organisations are above it: the run with the most is the lowest one.
 */
async function nearestFirst(reader: OrganisationReader, rows: readonly OrganisationRow[]): Promise<ReadResult<OrganisationRow[]>> {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const isSomeonesParent = new Set(rows.map((row) => row.parentOrganisation).filter((parent) => parent !== null && byId.has(parent)));
  // Each run, from its lowest row up through the parents the user may open.
  const runs = rows.filter((row) => !isSomeonesParent.has(row.id)).map((lowest) => {
    const run: OrganisationRow[] = [];
    for (let row: OrganisationRow | undefined = lowest; row !== undefined; row = row.parentOrganisation === null ? undefined : byId.get(row.parentOrganisation)) {
      run.push(row);
    }
    return run;
  });
  if (runs.length <= 1) return { ok: true, value: runs[0] ?? [] };
  const depths = new Map<OrganisationRow[], number>();
  for (const run of runs) {
    const above = await reader.listAbove(run[0].id);
    if (!above.ok) return above;
    depths.set(run, above.value.length);
  }
  const lowestRunFirst = [...runs].sort((first, second) => depths.get(second)! - depths.get(first)!);
  return { ok: true, value: lowestRunFirst.flat() };
}

/** The visible organisations above one, nearest first. */
export async function visibleAbove(reader: OrganisationReader, id: string): Promise<ReadResult<OrganisationRow[]>> {
  const above = await reader.listAbove(id);
  if (!above.ok) return above;
  return nearestFirst(reader, above.value);
}

/**
 * The organisation to show for a stored reference: itself when the user may open it, else the nearest visible one
 * above it, else null. With the hierarchy queries unavailable, a reference the user may not open is null.
 */
export async function nearestVisible(reader: OrganisationReader, id: string): Promise<ReadResult<OrganisationRef | null>> {
  const read = await reader.readOrganisation(id);
  if (!read.ok) return read;
  if (read.value !== undefined) return { ok: true, value: refOf(read.value) };
  const above = await visibleAbove(reader, id);
  // Hidden, and the store cannot say what is above it: show nothing rather than guess (fail closed, OI-F014-01).
  if (!above.ok) return above.failure.error.category === "unavailable" ? { ok: true, value: null } : above;
  return { ok: true, value: above.value[0] === undefined ? null : refOf(above.value[0]) };
}

/** The top organisation as the user sees it: the highest visible one above, or the organisation itself. */
export async function visibleTop(reader: OrganisationReader, id: string): Promise<ReadResult<OrganisationRef | null>> {
  const above = await visibleAbove(reader, id);
  if (!above.ok) return above;
  const top = above.value.at(-1);
  if (top !== undefined) return { ok: true, value: refOf(top) };
  const self = await reader.readOrganisation(id);
  if (!self.ok) return self;
  return { ok: true, value: self.value === undefined ? null : refOf(self.value) };
}

/**
 * An organisation id from a request, read once as the user. A hidden id is treated exactly as an unknown one, and
 * nothing more is asked about it, so the reply cannot tell the two apart (data-model §4; threats T-03, T-19).
 */
export async function requestedOrganisation(reader: OrganisationReader, id: string): Promise<ReadResult<RequestedOrganisation>> {
  const read = await reader.readOrganisation(id);
  if (!read.ok) return read;
  return { ok: true, value: read.value === undefined ? { kind: "unknown" } : { kind: "found", organisation: read.value } };
}
