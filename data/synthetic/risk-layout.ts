// F-023 T016, T017 (FR-026): data/synthetic/config/risk-plan.json resolved to concrete rows: which seeded user owns
// each risk, which ids it has, what its history, links and related records are. The item generator writes these rows to
// the records seed and the answer key works out its expectations from the same layout, so neither reads the other.
import { readFileSync } from "node:fs";
import { userSeesRecord } from "./access-answer-key";
import { hubDaysBeforeT, hubRowId } from "./hub-records";
import { RETIRED_ROLE_ID } from "./register-items";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

export const RISK_PLAN_PATH = "data/synthetic/config/risk-plan.json";

export type Level = "elt" | "board";
export type ColourLevel = "green" | "amber" | "red";
export interface Band { id: string; name: string; colourLevel?: ColourLevel }
export interface Cell { likelihood: number; consequence: number; band: string | null }
export interface Matrix { bands: Band[]; cells: Cell[] }
export type ConfigurationId = "synthetic" | "cell-moved" | "colour-changed" | "band-without-level" | "cell-unset";

export interface Profile { holds: string[]; clearance: Partial<Record<string, Sensitivity>> }
interface PlannedHistory { entryType: "set" | "clear"; level: Level; by: string; daysBeforeT: number; note?: string }
interface PlannedRisk {
  caseId: string; title: string; actions: string; scope: string; sensitivity: Sensitivity; likelihood: number; consequence: number;
  category: string; owner: string; earlierOwner?: string; status?: "closed"; archivedBy?: string; history: PlannedHistory[];
}
export interface RiskPlan {
  testUserProfiles: Record<string, Profile>;
  categories: { parent: string; values: Array<{ key: string; name: string; active: boolean }> };
  matrix: {
    bands: Band[];
    bandsByLikelihoodThenConsequence: string[][];
    testConfigurations: {
      "cell-moved": { likelihood: number; consequence: number; band: string };
      "colour-changed": { band: string; colourLevel: ColourLevel };
      "band-without-level": { band: string };
      "cell-unset": { likelihood: number; consequence: number };
    };
  };
  contactLists: Record<Level, string[]>;
  emptyContactListLevel: Level;
  canaryPhrase: string;
  matrixRisks: Array<{ title: string; actions: string }>;
  namedRisks: PlannedRisk[];
  links: Array<{ linkCaseId: string; risk: string; person: number; role: string }>;
  relations: Array<{ risk: string; table: "issue" | "interaction"; record: number }>;
}

export const loadRiskPlan = (): RiskPlan => JSON.parse(readFileSync(RISK_PLAN_PATH, "utf8")) as RiskPlan;

export interface LaidHistory { id: string; entryType: "set" | "clear"; level: Level; byId: string; on: string; daysBeforeT: number; note: string | null }
export interface LaidEvent { id: string; level: Level; flaggedById: string; flaggedOn: string; daysBeforeT: number; recipients: string[]; notNotifiedCount: number }
export interface LaidLink { id: string; number: number; linkCaseId: string; personId: string; roleId: string; scope: string; sensitivity: Sensitivity; daysBeforeT: number }
export interface LaidRelation { id: string; number: number; table: "issue" | "interaction"; recordId: string; recordScope: string; recordSensitivity: Sensitivity }
export interface LaidRisk {
  caseId: string; number: number; id: string; title: string; description: string; actions: string;
  likelihood: number; consequence: number; rating: number; status: "open" | "closed"; archived: boolean; archivedById: string | null;
  categoryId: string | null; ownerId: string; scope: string; sensitivity: Sensitivity;
  escalation: { level: Level; byId: string; on: string } | null;
  history: LaidHistory[]; events: LaidEvent[]; links: LaidLink[]; relations: LaidRelation[];
}
export interface RiskLayout {
  plan: RiskPlan;
  risks: LaidRisk[];
  categories: Array<{ number: number; id: string; key: string; name: string; active: boolean; parentId: string | null }>;
  /** The hub user id of each test user profile of the plan. */
  userIds: Record<string, string>;
  contacts: Record<Level, string[]>;
  matrices: Record<ConfigurationId, Matrix>;
  roleIds: Record<string, string>;
}

/** Risk rows are numbered from 7001, clear of every earlier feature's rows. */
const FIRST = 7001;
/** Link rows share one table with F-016's, which are numbered from 7001, so the risk links have their own range. */
const FIRST_LINK = 9001;
const SCOPES = ["network", "retail-facing"] as const;
const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const higherOf = (first: Sensitivity, second: Sensitivity) => (LEVELS.indexOf(first) >= LEVELS.indexOf(second) ? first : second);
// The stakeholder roles are rows 1 to 4 of hub-records.ts and the client role is row 5.
const ROLE_NUMBER: Record<string, number> = { Owner: 1, "Policy setter": 2, Regulator: 3, "Customer / developer": 4, Distributor: 5 };

/** The seeded hub user a profile names: exactly those roles and clearances, the lowest hub user id that fits. */
export function userFitting(profile: Profile, users: readonly SeededHubUserEntry[], name: string): SeededHubUserEntry {
  const same = (first: readonly string[], second: readonly string[]) => [...first].sort().join() === [...second].sort().join();
  const entries = (clearance: Profile["clearance"]) => Object.entries(clearance).map(([scope, level]) => `${scope}:${level}`);
  const [found] = users
    .filter((user) => same(user.roles, profile.holds) && same(entries(user.clearance), entries(profile.clearance)))
    .sort((first, second) => first.hubUserId.localeCompare(second.hubUserId));
  if (!found) throw new Error(`risk-plan-no-seeded-user ${name}`);
  return found;
}

function matricesOf(plan: RiskPlan): Record<ConfigurationId, Matrix> {
  const { bands, bandsByLikelihoodThenConsequence: grid, testConfigurations: tests } = plan.matrix;
  const synthetic: Matrix = {
    bands,
    cells: grid.flatMap((row, l) => row.map((band, c) => ({ likelihood: l + 1, consequence: c + 1, band }))),
  };
  const withCell = (at: { likelihood: number; consequence: number }, band: string | null): Matrix => ({
    bands,
    cells: synthetic.cells.map((cell) => (cell.likelihood === at.likelihood && cell.consequence === at.consequence ? { ...cell, band } : cell)),
  });
  const withBand = (id: string, change: (band: Band) => Band): Matrix => ({
    cells: synthetic.cells,
    bands: bands.map((band) => (band.id === id ? change(band) : band)),
  });
  return {
    synthetic,
    "cell-moved": withCell(tests["cell-moved"], tests["cell-moved"].band),
    "colour-changed": withBand(tests["colour-changed"].band, (band) => ({ ...band, colourLevel: tests["colour-changed"].colourLevel })),
    "band-without-level": withBand(tests["band-without-level"].band, ({ id, name }) => ({ id, name })),
    "cell-unset": withCell(tests["cell-unset"], null),
  };
}

function categoriesOf(plan: RiskPlan): RiskLayout["categories"] {
  const parentId = hubRowId("category", FIRST);
  const parent = { number: FIRST, id: parentId, key: "parent", name: plan.categories.parent, active: true, parentId: null };
  return [parent, ...plan.categories.values.map((value, index) => {
    const number = FIRST + index + 1;
    return { number, id: hubRowId("category", number), parentId, ...value };
  })];
}

/** The 25 matrix risks: one per cell, taking turns through both scopes, the three levels and the active categories. */
function plannedMatrixRisks(plan: RiskPlan): PlannedRisk[] {
  const active = plan.categories.values.filter((value) => value.active).map((value) => value.key);
  return plan.matrixRisks.map((risk, index) => {
    const scope = SCOPES[index % SCOPES.length];
    return {
      ...risk, caseId: `RSK-2-${index + 1}`, scope, sensitivity: LEVELS[index % LEVELS.length],
      likelihood: Math.floor(index / 5) + 1, consequence: (index % 5) + 1, category: active[index % active.length],
      owner: scope === "network" ? "engagerOwner" : "retailOwner", history: [],
    };
  });
}

/** The records a link or relation points at are hub-records.ts rows 1 to 8: their scope and level by row number. */
const hubRecordPlacement = (row: number): { scope: string; sensitivity: Sensitivity } => (row >= 7
  ? { scope: SCOPES[row - 7], sensitivity: "general" }
  : { scope: SCOPES[Math.floor((row - 1) / LEVELS.length)], sensitivity: LEVELS[(row - 1) % LEVELS.length] });

export function layoutRisks(users: readonly SeededHubUserEntry[], plan: RiskPlan = loadRiskPlan()): RiskLayout {
  const userIds = Object.fromEntries(Object.entries(plan.testUserProfiles).map(([name, profile]) => [name, userFitting(profile, users, name).hubUserId]));
  const userById = new Map(users.map((user) => [user.hubUserId, user]));
  const categories = categoriesOf(plan);
  const contacts = { elt: plan.contactLists.elt.map((name) => userIds[name]), board: plan.contactLists.board.map((name) => userIds[name]) };
  const roleIds: Record<string, string> = { retired: RETIRED_ROLE_ID };
  for (const [name, number] of Object.entries(ROLE_NUMBER)) roleIds[name] = hubRowId("role", number);

  // Running numbers for the rows that hang from a risk.
  const next = { history: FIRST, event: FIRST, link: FIRST_LINK, relation: FIRST };

  const risks = [...plannedMatrixRisks(plan), ...plan.namedRisks].map((planned, index): LaidRisk => {
    const number = FIRST + index;
    const history = planned.history.map((entry): LaidHistory => ({
      id: hubRowId("risk-escalation", next.history++), entryType: entry.entryType, level: entry.level, byId: userIds[entry.by],
      on: hubDaysBeforeT(entry.daysBeforeT), daysBeforeT: entry.daysBeforeT, note: entry.note ?? null,
    }));
    const mayOpen = (hubUserId: string) => userSeesRecord(userById.get(hubUserId)!, "srih_risks", planned.scope, planned.sensitivity);
    const events = history.filter((entry) => entry.entryType === "set").map((entry): LaidEvent => {
      const recipients = contacts[entry.level].filter(mayOpen);
      return {
        id: hubRowId("escalation-event", next.event++), level: entry.level, flaggedById: entry.byId, flaggedOn: entry.on,
        daysBeforeT: entry.daysBeforeT, recipients, notNotifiedCount: contacts[entry.level].length - recipients.length,
      };
    });
    const links = plan.links.filter((link) => link.risk === planned.caseId).map((link): LaidLink => {
      const person = hubRecordPlacement(link.person);
      const linkNumber = next.link++;
      return {
        id: hubRowId("link", linkNumber), number: linkNumber, linkCaseId: link.linkCaseId, personId: hubRowId("person", link.person), roleId: roleIds[link.role],
        // A link is as strict as both its ends (RS-03).
        scope: person.scope === planned.scope ? planned.scope : "network-and-retail-facing",
        sensitivity: higherOf(person.sensitivity, planned.sensitivity), daysBeforeT: 14,
      };
    });
    const relations = plan.relations.filter((relation) => relation.risk === planned.caseId).map((relation): LaidRelation => {
      const record = hubRecordPlacement(relation.record);
      const relationNumber = next.relation++;
      return {
        id: hubRowId("risk-relation", relationNumber), number: relationNumber, table: relation.table,
        recordId: hubRowId(relation.table, relation.record), recordScope: record.scope, recordSensitivity: record.sensitivity,
      };
    });
    // The flag is on when the last history line set it.
    const last = history.at(-1);
    const matrixText = `${planned.title}. This is a synthetic risk to the relationship.`;
    return {
      caseId: planned.caseId, number, id: hubRowId("risk", number), title: planned.title,
      description: planned.caseId === "RSK-CANARY" ? `${matrixText} ${plan.canaryPhrase} is a planted marker.` : matrixText,
      actions: planned.actions, likelihood: planned.likelihood, consequence: planned.consequence, rating: planned.likelihood * planned.consequence,
      status: planned.status ?? "open", archived: planned.archivedBy !== undefined,
      archivedById: planned.archivedBy ? userIds[planned.archivedBy] : null,
      categoryId: categories.find((category) => category.key === planned.category)!.id,
      ownerId: userIds[planned.owner], scope: planned.scope, sensitivity: planned.sensitivity,
      escalation: last?.entryType === "set" ? { level: last.level, byId: last.byId, on: last.on } : null,
      history, events, links, relations,
    };
  });

  return { plan, risks, categories, userIds, contacts, matrices: matricesOf(plan), roleIds };
}
