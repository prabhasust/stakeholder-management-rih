// F-025 T067, T075, T081 (FR-009 to FR-015, FR-019; data-model.md section 4): the relationship views, worked out from
// rows read as the user. Each function returns what the contract's view holds; a caller without the column profile never
// reaches here (the door answers `assessmentAccess: false` first) except for needs attention, which reads no status for
// them. No score is ever returned: the weighted sum only orders.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { assignmentsOf, contactOf, hubUserNamesOf, lastContactByPerson } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import type { HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";
import { heatRowsOf, peopleInCell, type HeatColumn, type HeatPerson } from "./heat-map";
import { latestAssessmentOf } from "./latest-assessment";
import { mapPointsOf } from "./map-points";
import { needsAttentionOf, type AttentionCandidate, type AttentionSettings } from "./needs-attention";
import { inPriorityOrder, type PriorityWeights } from "./priority-order";
import { allAssessments } from "./relationship-reads";
import type { AssessedStatus } from "./relationship-settings";
import { groupedByStakeholder, stampOf } from "./relationship-status";
import { ownersOf, readStakeholderSet, type StakeholderFilters, type StakeholderRow, type StakeholderSet } from "./stakeholder-set";

const SCORES = ["power", "proximity", "interest", "urgency"] as const;
const numberOf = (value: unknown): number => (typeof value === "number" ? value : 0);

/** The contract's StakeholderRef. */
export const refOf = (row: StakeholderRow) => ({ kind: row.kind, id: row.id, name: row.name, sensitivity: row.sensitivity });

/** The latest assessment of each stakeholder that has one. */
function latestOf(rows: readonly StoredRecord[]): Map<string, StoredRecord> {
  const latest = new Map<string, StoredRecord>();
  for (const [stakeholder, group] of groupedByStakeholder(rows)) {
    const one = latestAssessmentOf(group.map((row) => ({ ...stampOf(row), row })));
    if (one !== null) latest.set(stakeholder, one.row);
  }
  return latest;
}

export interface Ranked {
  id: string;
  name: string;
  kind: "person" | "organisation";
  sensitivity: StakeholderRow["sensitivity"];
  organisationId: string | null;
  status: AssessedStatus;
  assessedOn: string;
  power: number; proximity: number; interest: number; urgency: number;
  position: number;
}

export interface PriorityFilters extends StakeholderFilters { relationshipStatus?: AssessedStatus; power?: number; interest?: number }

/**
 * Assessed stakeholders in priority order, each with its place in the whole filtered order. `complete` is false when a
 * read hit its 1,000-row cap. Only stakeholders with at least one assessment are listed (FR-011).
 */
export async function rankedStakeholders(
  reader: RegisterReader, filters: PriorityFilters, weights: PriorityWeights, now: Date,
): Promise<ReadResult<{ ranked: Ranked[]; set: StakeholderSet; complete: boolean }>> {
  const set = await readStakeholderSet(reader, filters, now);
  if (!set.ok) return set;
  const assessments = await allAssessments(reader);
  if (!assessments.ok) return assessments;
  const latest = latestOf(assessments.value.rows);
  const scored = [...set.value.people, ...set.value.organisations].flatMap((row) => {
    const one = latest.get(row.id);
    if (one === undefined) return [];
    const status = one.statusRating as AssessedStatus;
    if (filters.relationshipStatus !== undefined && status !== filters.relationshipStatus) return [];
    const [power, proximity, interest, urgency] = SCORES.map((score) => numberOf(one[score]));
    if (filters.power !== undefined && power !== filters.power) return [];
    if (filters.interest !== undefined && interest !== filters.interest) return [];
    return [{ ...row, status, assessedOn: String(one.assessedOn ?? ""), power, proximity, interest, urgency }];
  });
  const ranked: Ranked[] = inPriorityOrder(weights, scored);
  return { ok: true, value: { ranked, set: set.value, complete: set.value.complete && assessments.value.complete } };
}

/** Primary owners of some stakeholders, as the contract's HubUserRef (null when none). */
export async function primaryOwnersOf(reader: RegisterReader, stakeholderIds: readonly string[], now: Date): Promise<ReadResult<Map<string, HubUserRef | null>>> {
  const assignments = await assignmentsOf(reader, stakeholderIds);
  if (!assignments.ok) return assignments;
  const primary = new Map<string, string | undefined>();
  for (const id of stakeholderIds) {
    const current = (assignments.value.get(id) ?? []).filter((row) => row.assignmentType === "primary-owner" && typeof row.internalUser === "string"
      && (typeof row.end !== "string" || Date.parse(row.end) > now.getTime()));
    current.sort((a, b) => String(b.start ?? "").localeCompare(String(a.start ?? "")) || a.id.localeCompare(b.id));
    primary.set(id, current[0] === undefined ? undefined : String(current[0].internalUser));
  }
  const names = await hubUserNamesOf(reader, [...primary.values()].filter((id): id is string => id !== undefined));
  if (!names.ok) return names;
  return { ok: true, value: new Map(stakeholderIds.map((id) => [id, primary.get(id) === undefined ? null : names.value(primary.get(id)!)])) };
}

/** The page's rows of the priority list. */
export async function priorityRowsOf(reader: RegisterReader, page: readonly Ranked[], set: StakeholderSet, now: Date): Promise<ReadResult<unknown[]>> {
  const owners = await primaryOwnersOf(reader, page.map((one) => one.id), now);
  if (!owners.ok) return owners;
  const organisations = new Map(set.organisations.map((organisation) => [organisation.id, organisation]));
  return {
    ok: true,
    value: page.map((one) => {
      const organisation = one.organisationId === null ? undefined : organisations.get(one.organisationId);
      return {
        position: one.position,
        stakeholder: refOf(one),
        organisation: organisation === undefined ? null : { id: organisation.id, name: organisation.name },
        relationshipStatus: one.status,
        primaryOwner: owners.value.get(one.id) ?? null,
        latestAssessedOn: one.assessedOn,
      };
    }),
  };
}

/** The map: one point for each place, the first 20 members in priority order, no score. */
export function mapView(ranked: readonly Ranked[]) {
  return mapPointsOf(ranked.map((one) => ({ ...one, relationshipStatus: one.status }))).map((point) => ({
    power: point.power, interest: point.interest, urgencyStep: point.urgencyStep, count: point.count,
    members: point.members.map((member) => ({ stakeholder: refOf(member), relationshipStatus: member.status, urgency: member.urgency, position: member.position })),
  }));
}

/** People with their status (not-assessed when they have none), and the organisations that have any, for the heat map. */
export async function heatPeopleOf(
  reader: RegisterReader, filters: StakeholderFilters, now: Date,
): Promise<ReadResult<{ people: HeatPerson[]; personRows: StakeholderRow[]; organisations: StakeholderRow[]; complete: boolean }>> {
  const set = await readStakeholderSet(reader, filters, now, false);
  if (!set.ok) return set;
  const assessments = await allAssessments(reader);
  if (!assessments.ok) return assessments;
  const latest = latestOf(assessments.value.rows);
  const people = set.value.people.map((person): HeatPerson => ({
    id: person.id, name: person.name, organisation: person.organisationId,
    status: (latest.get(person.id)?.statusRating as AssessedStatus | undefined) ?? "not-assessed",
  }));
  return { ok: true, value: { people, personRows: set.value.people, organisations: set.value.organisations, complete: set.value.complete && assessments.value.complete } };
}

export function heatRowsView(organisations: readonly StakeholderRow[], people: readonly HeatPerson[]) {
  return heatRowsOf(organisations, people).map((row) => ({
    organisation: refOf(organisations.find((organisation) => organisation.id === row.organisation.id)!),
    cells: row.cells,
  }));
}

export function cellPeopleOf(set: { organisations: readonly StakeholderRow[]; people: readonly HeatPerson[] }, personRows: readonly StakeholderRow[], organisationId: string, column: HeatColumn) {
  const byId = new Map(personRows.map((row) => [row.id, row]));
  return peopleInCell(set.organisations, set.people, organisationId, column).map((one) => refOf(byId.get(one.id)!));
}

/** The needs-attention items, in order, for the caller. `holder` says whether the caller may see assessment status. */
export async function attentionOf(
  reader: RegisterReader, holder: boolean, settings: AttentionSettings, callerId: string, now: Date,
): Promise<ReadResult<{ items: ReturnType<typeof needsAttentionOf>; complete: boolean; rows: Map<string, StakeholderRow> }>> {
  const set = await readStakeholderSet(reader, {}, now);
  if (!set.ok) return set;
  const everyone = [...set.value.people, ...set.value.organisations];
  const contact = await contactOf(reader, set.value.people.map((person) => person.id));
  if (!contact.ok) return contact;
  const lastByPerson = lastContactByPerson(contact.value);
  const lastByOrganisation = new Map<string, string>();
  for (const person of set.value.people) {
    const last = lastByPerson.get(person.id);
    if (last && person.organisationId !== null && last > (lastByOrganisation.get(person.organisationId) ?? "")) lastByOrganisation.set(person.organisationId, last);
  }
  const assignments = await assignmentsOf(reader, everyone.map((one) => one.id));
  if (!assignments.ok) return assignments;
  let latest = new Map<string, StoredRecord>();
  let complete = set.value.complete;
  if (holder) {
    const assessments = await allAssessments(reader);
    if (!assessments.ok) return assessments;
    latest = latestOf(assessments.value.rows);
    complete = complete && assessments.value.complete;
  }
  const candidates = everyone.map((one): AttentionCandidate => ({
    id: one.id, name: one.name, kind: one.kind, sensitivity: one.sensitivity,
    lastContact: (one.kind === "person" ? lastByPerson.get(one.id) : lastByOrganisation.get(one.id)) ?? null,
    status: holder ? ((latest.get(one.id)?.statusRating as AssessedStatus | undefined) ?? "not-assessed") : null,
    owned: ownersOf(assignments.value.get(one.id) ?? [], now).includes(callerId),
  }));
  return { ok: true, value: { items: needsAttentionOf(candidates, settings, now), complete, rows: new Map(everyone.map((one) => [one.id, one])) } };
}
