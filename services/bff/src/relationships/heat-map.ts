// F-025 T074 (FR-013, FS-PRI-04): the heat map's rows and cells. The heat map counts people, not organisations: an
// organisation's row has one cell for each relationship status, and each cell is the number of its people with that
// status. A person is counted in their current organisation only. An organisation's own assessment is not counted. An
// organisation with no person the user may open has no row, so the grid never shows more than the user may see.
import type { RelationshipStatus } from "./relationship-status";

/** The columns, in the order the contract fixes. */
export const HEAT_COLUMNS = ["strong", "steady", "cooling", "at-risk", "not-assessed"] as const satisfies readonly RelationshipStatus[];
export type HeatColumn = (typeof HEAT_COLUMNS)[number];

export interface HeatOrganisation { id: string; name: string }
/** A person the user may open, with their current organisation (null when none) and relationship status. */
export interface HeatPerson { id: string; name: string; organisation: string | null; status: HeatColumn }
export interface HeatRowOf { organisation: HeatOrganisation; cells: Array<{ column: HeatColumn; count: number }> }

const byName = (a: { name: string; id: string }, b: { name: string; id: string }) => a.name.localeCompare(b.name, "en-AU") || a.id.localeCompare(b.id);

/** The people a row counts: those of an organisation the user may open. */
function countedPeople(organisations: readonly HeatOrganisation[], people: readonly HeatPerson[]): Map<string, HeatPerson[]> {
  const known = new Set(organisations.map((organisation) => organisation.id));
  const byOrganisation = new Map<string, HeatPerson[]>();
  for (const one of people) {
    if (one.organisation === null || !known.has(one.organisation)) continue;
    byOrganisation.set(one.organisation, [...(byOrganisation.get(one.organisation) ?? []), one]);
  }
  return byOrganisation;
}

/** One row for each organisation that has at least one person, in name order. */
export function heatRowsOf(organisations: readonly HeatOrganisation[], people: readonly HeatPerson[]): HeatRowOf[] {
  const counted = countedPeople(organisations, people);
  return organisations
    .filter((organisation) => counted.has(organisation.id))
    .sort(byName)
    .map((organisation) => ({
      organisation,
      cells: HEAT_COLUMNS.map((column) => ({ column, count: counted.get(organisation.id)!.filter((one) => one.status === column).length })),
    }));
}

/** The people one cell counts, by name then id: exactly as many as the cell's count. */
export function peopleInCell(organisations: readonly HeatOrganisation[], people: readonly HeatPerson[], organisationId: string, column: HeatColumn): HeatPerson[] {
  return (countedPeople(organisations, people).get(organisationId) ?? []).filter((one) => one.status === column).sort(byName);
}
