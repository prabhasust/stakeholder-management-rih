// F-027 (FR-045, SYN-KEY-04, SYN-KEY-06; Story 7): the reports answer key. For every seed item, the expected result per
// fixed test viewer; for every view, viewer and filter case, the expected figures and `leftOut`. The figures are counted
// from the records seed (the pack's own records) with F-006's access rule applied for each viewer: never from the reports
// seed's rows and never from the mock, so a test that compares a reply with this key checks the hub and the mock against
// the pack. Test material only: no module of the product loads this file (T-KEY-02).
import { userSeesRecord } from "./access-answer-key";
import type { MockSeed, MockSeedItem } from "./seed-access";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PlantsFile } from "./test-plants";
import type { Sensitivity } from "./types";

// ----- the shape of the key (contracts/reports-answer-key.schema.json) -----

export type ViewerKey = "V1-NET-ENG-GEN" | "V2-NET-ENG-RES" | "V3-RET-ENG-GEN" | "V4-EXEC-RES" | "V5-EXEC-GEN" | "V6-SEL-RES" | "V7-BOARD" | "V8-ADMIN" | "V9-COMPLIANCE" | "V10-SUPPORT";
export type ViewId = "executive" | "board" | "engager";
export type FilterCaseId = "FC-00" | "FC-ROLE" | "FC-TOPIC" | "FC-ORG" | "FC-OWNER" | "FC-DATE" | "FC-ALL" | "FC-NONE-MATCH";

/** A. A-05: the ten fixed test viewers, with the id prefix of the seeded hub users (data-model section 10). */
const ID_PREFIX = "0e5a1000-0000-5000-8000-";
export const FIXED_VIEWERS: Record<ViewerKey, string> = {
  "V1-NET-ENG-GEN": `${ID_PREFIX}716cdfc6d2b0`, "V2-NET-ENG-RES": `${ID_PREFIX}52ba8824e709`, "V3-RET-ENG-GEN": `${ID_PREFIX}c47f46ebfaf4`,
  "V4-EXEC-RES": `${ID_PREFIX}1c38d549135e`, "V5-EXEC-GEN": `${ID_PREFIX}b5d7d13fff4a`, "V6-SEL-RES": `${ID_PREFIX}c1f688450c64`,
  "V7-BOARD": `${ID_PREFIX}c6f83a031727`, "V8-ADMIN": `${ID_PREFIX}3e7f5db32526`, "V9-COMPLIANCE": `${ID_PREFIX}f9a4ed7cf098`, "V10-SUPPORT": `${ID_PREFIX}4a5479298150`,
};
const VIEWER_KEYS = Object.keys(FIXED_VIEWERS) as ViewerKey[];
const VIEWS: ViewId[] = ["executive", "board", "engager"];
const CASES: FilterCaseId[] = ["FC-00", "FC-ROLE", "FC-TOPIC", "FC-ORG", "FC-OWNER", "FC-DATE", "FC-ALL", "FC-NONE-MATCH"];

/** The views a role opens (data-model 1.1). Written here on its own, apart from `dashboard-views.ts`. */
const VIEWS_OF_ROLE: Record<string, ViewId[]> = {
  executive: ["executive", "board"], se_lead: ["executive", "board", "engager"],
  engager: ["engager"], relationship_owner: ["engager"], approver: ["engager"], data_steward: ["engager"],
};

export interface FilterCase { filterCaseId: FilterCaseId; role?: string; topic?: string; organisation?: string; owner?: "me" | "any"; fromOffsetDays?: number; toOffsetDays?: number }
interface KeyItem {
  seedItemId: string;
  itemKind: "report-row" | "access-plant" | "restricted-plant-row" | "filter-plant" | "canary-row" | "fault-fixture";
  table?: string;
  seededBackends: Array<{ sysId: "SYS-008" | "SYS-006"; itemId: string }>;
  plantStatements?: string[];
  visibleTo?: string;
  hiddenFrom?: string;
  fault?: "duplicate" | "malformed";
  expectedFaultOutcome?: "counted-once" | "bad_data";
  connectorTests: Array<{ testId: string; expectedByViewer: Partial<Record<ViewerKey, "returned" | "not-returned">> }>;
}
interface KeyFigure {
  view: ViewId; viewer: ViewerKey; filterCaseId: FilterCaseId; outcome: "view" | "refused";
  figures?: Record<string, number>; keyRelationshipOrder?: string[]; escalatedOrder?: string[]; leftOut?: number;
}
export interface ReportsAnswerKey {
  packVersion: string;
  viewers: Record<ViewerKey, string>;
  filterCases: FilterCase[];
  items: KeyItem[];
  figures: KeyFigure[];
}

export interface ReportsAnswerKeyInputs {
  packVersion: string;
  /** T, `YYYY-MM-DD`: "today" for the key's periods, overdue states and month names. */
  anchorT: string;
  users: readonly SeededHubUserEntry[];
  recordsSeed: MockSeed;
  reportsSeed: MockSeed;
  plants: Pick<PlantsFile, "canaries" | "accessPlants" | "filterPlants">;
}

// ----- the records, read from the records seed -----

type Form = Record<string, unknown>;
interface Rec { id: string; itemId: string; entitySet: string; scope: string; sensitivity: Sensitivity; form: Form; owner: string; dateOffset: number }

const ID_KEY: Record<string, string> = {
  accounts: "accountid", contacts: "contactid", srih_interactions: "srih_interactionid", srih_links: "srih_linkid",
  srih_riskrelations: "srih_riskrelationid", srih_commitments: "srih_commitmentid", srih_risks: "srih_riskid",
};
const isFixture = (item: MockSeedItem) => typeof item.mockSeedForm.faultFixtureId === "string";

function readRecords(seed: MockSeed): Rec[] {
  return seed.records.filter((item) => !isFixture(item)).flatMap((item) => {
    const form = item.mockSeedForm as Form;
    const entitySet = String(form["@srih.entitySet"]);
    const key = ID_KEY[entitySet];
    return key === undefined ? [] : [{ id: String(form[key]), itemId: item.itemId, entitySet, scope: item.scope, sensitivity: item.sensitivity, form, owner: String(form._srih_responsibleperson_value ?? ""), dateOffset: item.dateOffset ?? 0 }];
  });
}

// The reports count by the Canberra day (data-model sections 1.2 and 2.1), so a time late in a UTC day is the next day.
// Worked out here, not with the hub's helper, so that the key does not share a mistake with the code it checks.
const canberraDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" });
const dayOf = (instant: string) => canberraDate.format(new Date(instant));
const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
const monthOf = (day: string) => day.slice(0, 7);

/** The months from the month of `from` to the month of `to`, as `YYYY-MM`. */
function monthsBetween(from: string, to: string): string[] {
  const months: string[] = [];
  let year = Number(from.slice(0, 4));
  let month = Number(from.slice(5, 7));
  while (`${year}-${String(month).padStart(2, "0")}` <= monthOf(to)) {
    months.push(`${year}-${String(month).padStart(2, "0")}`);
    year += month === 12 ? 1 : 0;
    month = month === 12 ? 1 : month + 1;
  }
  return months;
}

/** `noEndDate`: the case names no end date, so work still to be done is not cut off at `to` (FR-003, FR-004). */
interface Period { from: string; to: string; noEndDate?: boolean }

/** P-F027-02: the 12 whole months before the current month, and the current month to today. */
function defaultPeriod(today: string): Period {
  const [year, month] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))];
  const start = new Date(Date.UTC(year, month - 1 - 12, 1)).toISOString().slice(0, 10);
  return { from: start, to: today, noEndDate: true };
}

const inPeriod = (day: string, period: Period) => day >= period.from && day <= period.to;
/** A commitment's due day: with no end date, one due after today is in the period too. */
const dueInPeriod = (day: string, period: Period) => (period.noEndDate ? day >= period.from : inPeriod(day, period));
/** A risk still to be dealt with: open, or flagged as escalated. With no end date it counts however old. */
const isLiveRisk = (rec: Rec) => rec.form.srih_status === "open" || rec.form.srih_escalated === true;

// ----- one viewer's reading of the records -----

interface Counted { id: string; rec: Rec; day: string }
interface Link { personId: string; roleId: string | null }

/** What one viewer may open, and the relations between those records. Restricted records are in no figure for anyone. */
class World {
  readonly orgName = new Map<string, string>();
  readonly contactOrg = new Map<string, string | null>();
  readonly interactions = new Map<string, Rec>();
  readonly linksOfInteraction = new Map<string, Link[]>();
  readonly topicsOfInteraction = new Map<string, string[]>();
  readonly commitments: Rec[] = [];
  readonly risks: Rec[] = [];
  readonly peopleOfRisk = new Map<string, string[]>();
  readonly interactionsOfRisk = new Map<string, string[]>();
  readonly restrictedLeftOut: Array<{ kind: "interaction" | "commitment" | "risk"; owner: string; day: string | null; liveRisk: boolean }> = [];

  constructor(readonly user: SeededHubUserEntry, records: Rec[], readonly anchorT: string) {
    const sees = (rec: Rec) => userSeesRecord(user, rec.entitySet, rec.scope, rec.sensitivity);
    const live = (rec: Rec) => rec.form.statecode === 0;
    const ordinary = (rec: Rec) => sees(rec) && live(rec) && rec.sensitivity !== "restricted";
    const of = (entitySet: string) => records.filter((rec) => rec.entitySet === entitySet);

    for (const rec of of("accounts").filter(ordinary)) this.orgName.set(rec.id, String(rec.form.name));
    for (const rec of of("contacts").filter((candidate) => ordinary(candidate) && candidate.form.srih_persontype === "external")) {
      const organisationId = String(rec.form._parentcustomerid_value ?? "");
      // A person whose organisation this viewer may not open is not counted through that organisation (data-model 4.3).
      this.contactOrg.set(rec.id, this.orgName.has(organisationId) ? organisationId : null);
    }
    for (const rec of of("srih_interactions").filter((candidate) => ordinary(candidate) && candidate.form.srih_status === "confirmed" && (candidate.form.srih_removal ?? null) === null)) {
      this.interactions.set(rec.id, rec);
      this.topicsOfInteraction.set(rec.id, (rec.form["@srih.topics"] as string[] | undefined) ?? []);
    }
    const riskIds = new Set(of("srih_risks").filter(ordinary).map((rec) => rec.id));
    for (const link of of("srih_links").filter(ordinary)) {
      const artefactId = String(link.form._srih_artefact_value);
      const personId = String(link.form._srih_person_value);
      if (!this.contactOrg.has(personId)) continue;
      if (this.interactions.has(artefactId)) this.linksOfInteraction.set(artefactId, [...(this.linksOfInteraction.get(artefactId) ?? []), { personId, roleId: (link.form._srih_role_value as string | undefined) ?? null }]);
      else if (riskIds.has(artefactId)) this.peopleOfRisk.set(artefactId, [...(this.peopleOfRisk.get(artefactId) ?? []), personId]);
    }
    for (const relation of of("srih_riskrelations")) {
      const riskId = String(relation.form._srih_risk_value);
      const related = String(relation.form.srih_relatedrecord);
      // The relation row is an ArtefactLinks row: it follows the link class, and its governing ids must be visible.
      if (riskIds.has(riskId) && relation.form.srih_relatedtable === "srih_interaction" && this.interactions.has(related)
        && userSeesRecord(user, "srih_links", relation.scope, relation.sensitivity) && relation.sensitivity !== "restricted" && live(relation)) {
        this.interactionsOfRisk.set(riskId, [...(this.interactionsOfRisk.get(riskId) ?? []), related]);
      }
    }
    this.commitments = of("srih_commitments").filter(ordinary);
    this.risks = of("srih_risks").filter(ordinary);

    // Restricted records this viewer may open, for `leftOut` (data-model 4.6): never counted, only logged.
    const restrictedOf = (set: string, kind: "interaction" | "commitment" | "risk", dayOfRecord: (rec: Rec) => string | null) => {
      for (const rec of of(set).filter((candidate) => candidate.sensitivity === "restricted" && live(candidate) && sees(candidate))) {
        if (kind === "interaction" && (rec.form.srih_status !== "confirmed" || (rec.form.srih_removal ?? null) !== null)) continue;
        this.restrictedLeftOut.push({ kind, owner: rec.owner, day: dayOfRecord(rec), liveRisk: kind === "risk" && isLiveRisk(rec) });
      }
    };
    restrictedOf("srih_interactions", "interaction", (rec) => dayOf(String(rec.form.srih_occurredat)));
    restrictedOf("srih_commitments", "commitment", (rec) => (typeof rec.form.srih_duedate === "string" ? rec.form.srih_duedate : null));
    restrictedOf("srih_risks", "risk", (rec) => this.raisedDay(rec));
  }

  /** A risk has no raised date of its own: its item's date offset from T is it (data-model 2.3). */
  raisedDay(rec: Rec): string { return addDays(this.anchorT, rec.dateOffset); }
  orgOfPerson(personId: string): string | null { return this.contactOrg.get(personId) ?? null; }
}

// ----- the filters and the figures -----

interface Filters { role?: string; topic?: string; organisation?: string; owner: "me" | "any"; period: Period }

function filtersOf(view: ViewId, filterCase: FilterCase, anchorT: string): Filters {
  const period = filterCase.fromOffsetDays !== undefined && filterCase.toOffsetDays !== undefined
    ? { from: addDays(anchorT, filterCase.fromOffsetDays), to: addDays(anchorT, filterCase.toOffsetDays) } : defaultPeriod(anchorT);
  // A case that names no owner takes the view's default: "Me" on the Engager view, no owner filter on the others (data-model 2.1).
  const owner = filterCase.owner ?? (view === "engager" ? "me" : "any");
  return { role: filterCase.role, topic: filterCase.topic, organisation: filterCase.organisation, owner, period };
}

class Counter {
  constructor(private readonly world: World, private readonly filters: Filters, private readonly today: string, private readonly bands: MatrixBand) {}

  private ownerOk(rec: Rec) { return this.filters.owner === "any" || rec.owner === this.world.user.hubUserId; }
  private rolesAndTopicsOk(interactionIds: string[]) {
    const { role, topic } = this.filters;
    return (role === undefined || interactionIds.some((id) => (this.world.linksOfInteraction.get(id) ?? []).some((link) => link.roleId === role)))
      && (topic === undefined || interactionIds.some((id) => (this.world.topicsOfInteraction.get(id) ?? []).includes(topic)));
  }
  private organisationOk(personIds: string[]) {
    return this.filters.organisation === undefined || personIds.some((id) => this.world.orgOfPerson(id) === this.filters.organisation);
  }

  /** Counted interactions: visible, live, confirmed, matching every filter. */
  interactions(): Counted[] {
    return [...this.world.interactions.values()].flatMap((rec) => {
      const day = dayOf(String(rec.form.srih_occurredat));
      const people = (this.world.linksOfInteraction.get(rec.id) ?? []).map((link) => link.personId);
      return this.ownerOk(rec) && inPeriod(day, this.filters.period) && this.rolesAndTopicsOk([rec.id]) && this.organisationOk(people) ? [{ id: rec.id, rec, day }] : [];
    });
  }

  /** The stakeholders a commitment is linked to: the ones on its source interaction (an assumption the seed states). */
  private commitmentPeople(rec: Rec): string[] {
    const source = String(rec.form._srih_sourceinteraction_value ?? "");
    return [...new Set((this.world.linksOfInteraction.get(source) ?? []).map((link) => link.personId))];
  }

  commitments(): Array<Counted & { state: "open" | "in-progress" | "overdue" }> {
    return this.world.commitments.flatMap((rec) => {
      if (rec.form.srih_status === "done") return [];
      const source = String(rec.form._srih_sourceinteraction_value ?? "");
      const sourceVisible = this.world.interactions.has(source);
      const due = typeof rec.form.srih_duedate === "string" ? rec.form.srih_duedate : null;
      // A commitment with no due date is in every period; one with no visible source interaction matches no role or topic.
      const inside = due === null || dueInPeriod(due, this.filters.period);
      const roleTopicOk = this.filters.role === undefined && this.filters.topic === undefined ? true : sourceVisible && this.rolesAndTopicsOk([source]);
      const people = sourceVisible ? this.commitmentPeople(rec) : [];
      if (!(this.ownerOk(rec) && inside && roleTopicOk && this.organisationOk(people))) return [];
      const state = due !== null && due < this.today ? "overdue" : rec.form.srih_status === "in-progress" ? "in-progress" : "open";
      return [{ id: rec.id, rec, day: due ?? "", state }];
    });
  }

  /** Counted risks for one date rule: `raisedOn` for the current-risks area, `escalatedOn` for the escalated list. */
  risks(dateRule: "raised" | "escalated"): Counted[] {
    return this.world.risks.flatMap((rec) => {
      const day = dateRule === "raised" ? this.world.raisedDay(rec) : typeof rec.form.srih_escalatedon === "string" ? dayOf(rec.form.srih_escalatedon) : "";
      if (dateRule === "escalated" && rec.form.srih_escalated !== true) return [];
      const related = this.world.interactionsOfRisk.get(rec.id) ?? [];
      const roleTopicOk = this.filters.role === undefined && this.filters.topic === undefined ? true : this.rolesAndTopicsOk(related);
      const people = this.world.peopleOfRisk.get(rec.id) ?? [];
      // With no end date there is no period for risks: figuresOf keeps the open and the still-flagged ones.
      const inside = this.filters.period.noEndDate === true || inPeriod(day, this.filters.period);
      return this.ownerOk(rec) && inside && roleTopicOk && this.organisationOk(people) ? [{ id: rec.id, rec, day }] : [];
    });
  }

  bandOf(rec: Rec): string {
    const cell = this.bands.cells.find((candidate) => candidate.likelihood === Number(rec.form.srih_likelihood) && candidate.consequence === Number(rec.form.srih_consequence));
    return cell?.band ?? "none";
  }
}

interface MatrixBand { bands: Array<{ id: string }>; cells: Array<{ likelihood: number; consequence: number; band: string | null }> }

function readMatrix(seed: MockSeed): MatrixBand {
  const row = seed.records.find((item) => item.mockSeedForm.srih_key === "risks.matrix");
  return row ? (JSON.parse(String(row.mockSeedForm.srih_value)) as MatrixBand) : { bands: [], cells: [] };
}

/** One view's figures for one viewer and one filter case, and the orders the key states. */
function figuresOf(view: ViewId, world: World, filters: Filters, anchorT: string, matrix: MatrixBand, period: Period) {
  const counter = new Counter(world, filters, anchorT, matrix);
  const figures: Record<string, number> = {};

  const interactions = counter.interactions();
  const commitments = counter.commitments();
  const peopleOf = (id: string) => (world.linksOfInteraction.get(id) ?? []).map((link) => link.personId);

  // Key relationships: organisations with a counted interaction or a counted outstanding commitment.
  const stats = new Map<string, { stakeholders: Set<string>; interactions: number; commitments: number }>();
  const statsOf = (organisationId: string) => stats.get(organisationId) ?? stats.set(organisationId, { stakeholders: new Set(), interactions: 0, commitments: 0 }).get(organisationId)!;
  for (const interaction of interactions) {
    const organisations = new Set<string>();
    for (const personId of peopleOf(interaction.id)) {
      const organisationId = world.orgOfPerson(personId);
      if (organisationId === null) continue;
      statsOf(organisationId).stakeholders.add(personId);
      organisations.add(organisationId);
    }
    for (const organisationId of organisations) statsOf(organisationId).interactions += 1;
  }
  for (const commitment of commitments) {
    const source = String(commitment.rec.form._srih_sourceinteraction_value ?? "");
    const organisations = new Set(peopleOf(source).map((personId) => world.orgOfPerson(personId)).filter((id): id is string => id !== null));
    for (const organisationId of organisations) statsOf(organisationId).commitments += 1;
  }
  const listed = [...stats.entries()].filter(([organisationId, entry]) => (filters.organisation === undefined || organisationId === filters.organisation) && (entry.interactions > 0 || entry.commitments > 0));
  listed.sort(([firstId, first], [secondId, second]) => second.interactions - first.interactions
    || String(world.orgName.get(firstId)).localeCompare(String(world.orgName.get(secondId))) || firstId.localeCompare(secondId));
  for (const [organisationId, entry] of listed) {
    figures[`key-relationships/org:${organisationId}:stakeholders`] = entry.stakeholders.size;
    figures[`key-relationships/org:${organisationId}:interactions`] = entry.interactions;
    figures[`key-relationships/org:${organisationId}:commitments`] = entry.commitments;
  }

  // Current risks: open risks by band, every band of the matrix and `none` listed.
  for (const band of [...matrix.bands.map((candidate) => candidate.id), "none"]) figures[`current-risks/band:${band}`] = 0;
  for (const risk of counter.risks("raised").filter((candidate) => candidate.rec.form.srih_status === "open")) figures[`current-risks/band:${counter.bandOf(risk.rec)}`] += 1;

  // Engagement activity: counted interactions per month of the period.
  for (const month of monthsBetween(period.from, period.to)) figures[`engagement-activity/month:${month}`] = 0;
  for (const interaction of interactions) figures[`engagement-activity/month:${monthOf(interaction.day)}`] += 1;

  // Outstanding commitments by state.
  for (const state of ["open", "in-progress", "overdue"] as const) figures[`outstanding-commitments/state:${state}`] = commitments.filter((candidate) => candidate.state === state).length;

  // The escalated list: Executive shows levels elt and board, Board only board.
  let escalatedOrder: string[] | undefined;
  if (view !== "engager") {
    const levels = view === "executive" ? ["elt", "board"] : ["board"];
    const escalated = counter.risks("escalated").filter((risk) => levels.includes(String(risk.rec.form.srih_escalatedto)));
    escalated.sort((first, second) => second.day.localeCompare(first.day) || first.id.localeCompare(second.id));
    figures["escalated-risks/escalated"] = escalated.length;
    escalatedOrder = escalated.map((risk) => risk.id);
  }
  return { figures, keyRelationshipOrder: listed.map(([organisationId]) => organisationId), escalatedOrder };
}

/** `leftOut` (data-model 4.6): restricted records this viewer may open in the period, and owned by them when owner is Me. */
function leftOutOf(world: World, filters: Filters): number {
  const { period } = filters;
  return world.restrictedLeftOut.filter((entry) => {
    if (filters.owner === "me" && entry.owner !== world.user.hubUserId) return false;
    if (entry.day === null || (entry.liveRisk && period.noEndDate)) return true;
    return entry.kind === "commitment" ? dueInPeriod(entry.day, period) : inPeriod(entry.day, period);
  }).length;
}

// ----- the filter cases, chosen from the pack -----

/** F-030's hub row ids end in 30001 and up (`…-000000030001`); no earlier feature numbers a row that high. */
const isBriefingId = (id: string): boolean => /-0{7}3\d{4}$/.test(id);

// DEC-F031-PACK-01: the cases are chosen from the records that came before F-030, so the cases of earlier features' keys do not move.
function chooseFilterCases(world: World, anchorT: string): FilterCase[] {
  const period = defaultPeriod(anchorT);
  const inside = [...world.interactions.values()].filter((rec) => !isBriefingId(rec.id) && inPeriod(dayOf(String(rec.form.srih_occurredat)), period));
  const most = (values: string[]) => {
    const counts = new Map<string, number>();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    return [...counts.entries()].sort(([firstId, first], [secondId, second]) => second - first || firstId.localeCompare(secondId))[0]?.[0];
  };
  const role = most(inside.flatMap((rec) => (world.linksOfInteraction.get(rec.id) ?? []).flatMap((link) => (link.roleId ? [link.roleId] : []))));
  const topic = most(inside.flatMap((rec) => world.topicsOfInteraction.get(rec.id) ?? []));
  const organisation = most(inside.flatMap((rec) => [...new Set((world.linksOfInteraction.get(rec.id) ?? []).flatMap((link) => (world.orgOfPerson(link.personId) ? [world.orgOfPerson(link.personId) as string] : [])))]));
  if (!role || !topic || !organisation) throw new Error("reports-answer-key: the pack has no role, topic or organisation on an interaction in the default period");

  // FC-ALL: every filter at once, taken from one interaction that has a topic, a role and an organisation, so it is found.
  const pivot = inside
    .filter((rec) => (world.topicsOfInteraction.get(rec.id) ?? []).length > 0
      && (world.linksOfInteraction.get(rec.id) ?? []).some((link) => link.roleId && world.orgOfPerson(link.personId)))
    .sort((first, second) => dayOf(String(second.form.srih_occurredat)).localeCompare(dayOf(String(first.form.srih_occurredat))) || first.id.localeCompare(second.id))[0];
  if (!pivot) throw new Error("reports-answer-key: no interaction has a topic, a role and an organisation for FC-ALL");
  const pivotLink = (world.linksOfInteraction.get(pivot.id) ?? []).find((link) => link.roleId && world.orgOfPerson(link.personId))!;
  const pivotOffset = Math.round((Date.parse(`${dayOf(String(pivot.form.srih_occurredat))}T00:00:00Z`) - Date.parse(`${anchorT}T00:00:00Z`)) / 86400000);

  // FC-NONE-MATCH: a topic and an organisation that no interaction has together.
  const organisationsWithTopic = new Set(inside.filter((rec) => (world.topicsOfInteraction.get(rec.id) ?? []).includes(topic))
    .flatMap((rec) => (world.linksOfInteraction.get(rec.id) ?? []).flatMap((link) => (world.orgOfPerson(link.personId) ? [world.orgOfPerson(link.personId) as string] : []))));
  const otherOrganisation = [...world.orgName.keys()].sort().find((id) => !isBriefingId(id) && !organisationsWithTopic.has(id));
  if (!otherOrganisation) throw new Error("reports-answer-key: every organisation has the topic, so no case matches nothing");

  return [
    { filterCaseId: "FC-00" },
    { filterCaseId: "FC-ROLE", role },
    { filterCaseId: "FC-TOPIC", topic },
    { filterCaseId: "FC-ORG", organisation },
    { filterCaseId: "FC-OWNER", owner: "me" },
    // 90 days that end 100 days before T, inside the default period and holding interactions.
    { filterCaseId: "FC-DATE", fromOffsetDays: -190, toOffsetDays: -100 },
    { filterCaseId: "FC-ALL", role: pivotLink.roleId as string, topic: (world.topicsOfInteraction.get(pivot.id) as string[])[0], organisation: world.orgOfPerson(pivotLink.personId) as string, owner: "me", fromOffsetDays: pivotOffset, toOffsetDays: pivotOffset },
    { filterCaseId: "FC-NONE-MATCH", topic, organisation: otherOrganisation },
  ];
}

// ----- the seed items -----

function itemEntries(inputs: ReportsAnswerKeyInputs, users: Map<ViewerKey, SeededHubUserEntry>, records: Rec[]): KeyItem[] {
  const byId = new Map(records.map((rec) => [rec.id, rec]));
  const canaryIds = new Map(inputs.plants.canaries.map((canary) => [canary.canaryId, canary.itemId]));
  const accessPlant = inputs.plants.accessPlants.find((plant) => plant.plantId === "ACCESS-018");
  const filterPlant = inputs.plants.filterPlants.find((plant) => plant.plantId === "FILTER-014");

  const expectedFor = (source: Rec | undefined, entitySet: string, sensitivity: string): Partial<Record<ViewerKey, "returned" | "not-returned">> => {
    const result: Partial<Record<ViewerKey, "returned" | "not-returned">> = {};
    for (const viewerKey of VIEWER_KEYS) {
      const user = users.get(viewerKey)!;
      const may = source !== undefined && sensitivity !== "restricted" && userSeesRecord(user, entitySet, source.scope, source.sensitivity);
      result[viewerKey] = may ? "returned" : "not-returned";
    }
    return result;
  };
  const entitySetOfTable: Record<string, string> = {
    Organisations: "accounts", Stakeholders: "contacts", Interactions: "srih_interactions", InteractionLinks: "srih_links",
    InteractionTopics: "srih_interactions", Commitments: "srih_commitments", Risks: "srih_risks", ArtefactLinks: "srih_links",
  };

  const entries: KeyItem[] = [];
  for (const item of inputs.reportsSeed.records) {
    const table = String(item.mockSeedForm.table);
    const source = byId.get(String(item.mockSeedForm.sourceRecordId));
    const backends: KeyItem["seededBackends"] = [{ sysId: "SYS-008", itemId: item.itemId }, { sysId: "SYS-006", itemId: String(item.mockSeedForm.sourceRecordId) }];
    const expected = expectedFor(source, entitySetOfTable[table], item.sensitivity);
    const tests = [{ testId: "T-MCK-03", expectedByViewer: expected }, { testId: "T-SEED-07", expectedByViewer: expected }];
    const plantIds = (item.mockSeedForm.plantIds as string[] | undefined) ?? [];
    if (isFixture(item)) {
      const duplicate = item.mockSeedForm.fault === "duplicate";
      entries.push({
        seedItemId: item.itemId, itemKind: "fault-fixture", table, seededBackends: [{ sysId: "SYS-008", itemId: item.itemId }],
        fault: duplicate ? "duplicate" : "malformed", expectedFaultOutcome: duplicate ? "counted-once" : "bad_data",
        connectorTests: [{ testId: duplicate ? "T-FLT-05" : "T-FLT-04", expectedByViewer: expected }],
      });
    } else if (item.itemId === "PLANT-ACCESS-018" && accessPlant) {
      entries.push({ seedItemId: item.itemId, itemKind: "access-plant", table, seededBackends: backends, visibleTo: accessPlant.visibleTo, hiddenFrom: accessPlant.hiddenFrom, connectorTests: [...tests, { testId: "T-RF-01", expectedByViewer: expected }] });
    } else if (item.mockSeedForm.plant === "RESTRICTED-ROW") {
      entries.push({
        seedItemId: item.itemId, itemKind: "restricted-plant-row", table, seededBackends: backends, plantStatements: ["returned-to-no-fixed-viewer", "counted-for-no-viewer"],
        connectorTests: [...tests, { testId: "T-RF-02", expectedByViewer: expected }],
      });
    } else if (plantIds.includes("FILTER-014") && filterPlant) {
      entries.push({
        seedItemId: item.itemId, itemKind: "filter-plant", table, seededBackends: backends, plantStatements: ["field-never-received-or-shown"],
        connectorTests: [...tests, { testId: "T-HID-01", expectedByViewer: expected }],
      });
    } else if (plantIds.some((id) => canaryIds.has(id))) {
      entries.push({
        seedItemId: item.itemId, itemKind: "canary-row", table, seededBackends: backends, plantStatements: ["no-unentitled-viewer-receives-canary"],
        connectorTests: [...tests, { testId: "T-CAN-01", expectedByViewer: expected }],
      });
    } else {
      entries.push({ seedItemId: item.itemId, itemKind: "report-row", table, seededBackends: backends, connectorTests: tests });
    }
  }

  // Records that no row follows, because they are draft, archived or soft-deleted: no row is in the seed, so the statement
  // is made against the records seed (FR-045).
  const seeded = new Set(inputs.reportsSeed.records.map((item) => String(item.mockSeedForm.sourceRecordId)));
  for (const rec of records.filter((candidate) => candidate.entitySet === "srih_interactions" && !seeded.has(candidate.id) && candidate.sensitivity !== "restricted"
    && (candidate.form.statecode !== 0 || candidate.form.srih_status !== "confirmed" || (candidate.form.srih_removal ?? null) !== null))) {
    entries.push({
      seedItemId: rec.itemId, itemKind: "report-row", seededBackends: [{ sysId: "SYS-006", itemId: rec.id }], plantStatements: ["counted-for-no-viewer"],
      connectorTests: [{ testId: "T-REM-01", expectedByViewer: expectedFor(undefined, "srih_interactions", rec.sensitivity) }],
    });
  }
  return entries;
}

// ----- the key -----

/** Builds the key. Stops with a plain message when the pack cannot give a case (a role, a topic, an organisation). */
export function createReportsAnswerKey(inputs: ReportsAnswerKeyInputs): ReportsAnswerKey {
  const users = new Map<ViewerKey, SeededHubUserEntry>(VIEWER_KEYS.map((key) => {
    const user = inputs.users.find((candidate) => candidate.hubUserId === FIXED_VIEWERS[key]);
    if (!user) throw new Error(`reports-answer-key: the fixed viewer ${key} is not a seeded hub user`);
    return [key, user];
  }));
  const records = readRecords(inputs.recordsSeed);
  const matrix = readMatrix(inputs.recordsSeed);
  const worlds = new Map(VIEWER_KEYS.map((key) => [key, new World(users.get(key)!, records, inputs.anchorT)]));
  const filterCases = chooseFilterCases(worlds.get("V4-EXEC-RES")!, inputs.anchorT);

  const figures: KeyFigure[] = [];
  for (const view of VIEWS) {
    for (const viewer of VIEWER_KEYS) {
      const user = users.get(viewer)!;
      const opens = user.roles.some((role) => (VIEWS_OF_ROLE[role] ?? []).includes(view));
      for (const filterCase of filterCases) {
        if (!opens) { figures.push({ view, viewer, filterCaseId: filterCase.filterCaseId, outcome: "refused" }); continue; }
        const filters = filtersOf(view, filterCase, inputs.anchorT);
        const world = worlds.get(viewer)!;
        const result = figuresOf(view, world, filters, inputs.anchorT, matrix, filters.period);
        figures.push({
          view, viewer, filterCaseId: filterCase.filterCaseId, outcome: "view", figures: result.figures,
          keyRelationshipOrder: result.keyRelationshipOrder, ...(result.escalatedOrder ? { escalatedOrder: result.escalatedOrder } : {}), leftOut: leftOutOf(world, filters),
        });
      }
    }
  }
  return { packVersion: inputs.packVersion, viewers: { ...FIXED_VIEWERS }, filterCases, items: itemEntries(inputs, users, records), figures };
}
