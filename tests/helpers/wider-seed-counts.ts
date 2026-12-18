// What the three F-042 seeds (sys-016, sys-025, sys-026) must hold, worked out from the pack (FR-026, T-SEED-06).
// Nothing here is typed in from the seeds: the expected ids and the "never to be received" marks come from the pack's own
// items and plants, so a generator that gets a rule wrong cannot make its own test pass (P10).
import { readFileSync } from "node:fs";
import type { PlantsFile } from "../../data/synthetic/test-plants";
import type { PackItem } from "../../data/synthetic/types";

/** The seed records as the tests read them: only the fields they look at. */
export interface SeedRecordLike {
  itemId: string;
  scope: string;
  sensitivity: string;
  sentiment?: string | null;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
}
export interface SeedLike {
  targetSysId: string;
  records: SeedRecordLike[];
}

/** Test items are seeded through the generator for the answer key (data-model section 8). They are named, never counted. */
export const TEST_ITEM_PREFIX = "TESTITEM-";
export const OWN_G_COMMITMENT_ID = "TESTITEM-OWN-G-COMMITMENT";
export const eightClassItemId = (sysId: string): string => `TESTITEM-EIGHT-CLASS-${sysId}`;

const HUB_KINDS = ["interaction", "commitment", "risk"];
const SEED_SCOPES = ["network", "retail-facing"];

export const isTestItem = (itemId: string): boolean => itemId.startsWith(TEST_ITEM_PREFIX);
export const isFixture = (record: SeedRecordLike): boolean => typeof record.mockSeedForm.faultFixtureId === "string";

/** The records of a seed that FR-026 counts: no fault fixture and no named test item. */
export function countedRecords(seed: SeedLike): SeedRecordLike[] {
  return seed.records.filter((record) => !isFixture(record) && !isTestItem(record.itemId));
}

function plantItemIds(plants: PlantsFile, conId: string): string[] {
  return plants.filterPlants.filter((plant) => plant.targetConId === conId).map((plant) => plant.itemId);
}

/**
 * Item ids whose HUB RECORD (the row of the records seed, `sys-006`) holds an opinion value. The pack item may carry a sentiment
 * the hub record does not (12 interactions are "mixed", which the hub record leaves empty): the connector reads the hub record,
 * so only a record that holds the value is one the target must never receive.
 */
const OPINION_COLUMNS = ["srih_sentiment", "srih_notes", "srih_stakeholderviews"];
let hubOpinionIds: Set<string> | undefined;
function hubRecordHoldsOpinion(itemId: string): boolean {
  hubOpinionIds ??= new Set(
    (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ itemId: string; mockSeedForm: Record<string, unknown> }> }).records
      .filter((record) => OPINION_COLUMNS.some((column) => record.mockSeedForm[column] != null && record.mockSeedForm[column] !== ""))
      .map((record) => record.itemId),
  );
  return hubOpinionIds.has(itemId);
}

/** True when the target must never receive the item: restricted, ring-fenced, holding an opinion value, or a plant. */
function neverReceived(item: PackItem, plantIds: ReadonlySet<string>): boolean {
  return item.sensitivity === "restricted" || item.scope === "retail-facing" || (Boolean(item.sentiment) && hubRecordHoldsOpinion(item.itemId)) || plantIds.has(item.itemId);
}

/** The ids each seed must hold, with the ids that must carry `mustExclude: true`. */
export function expectedHubSeed(
  items: readonly PackItem[], plants: PlantsFile, sysId: "SYS-016" | "SYS-026",
): { ids: string[]; mustExclude: Set<string> } {
  const plantIds = new Set(plantItemIds(plants, sysId === "SYS-016" ? "CON-24" : "CON-26"));
  const kinds = sysId === "SYS-016" ? HUB_KINDS : ["commitment", "risk"];
  // The reporting seed leaves restricted records out altogether; the warehouse seed holds them as items to exclude (FR-026).
  const levelOk = (item: PackItem) => sysId === "SYS-016" || item.sensitivity !== "restricted";
  const rows = items.filter((item) => kinds.includes(item.kind) && SEED_SCOPES.includes(item.scope) && levelOk(item) && !isTestItem(item.itemId));
  const planted = items.filter((item) => plantIds.has(item.itemId));
  const all = [...rows, ...planted];
  return { ids: all.map((item) => item.itemId), mustExclude: new Set(all.filter((item) => neverReceived(item, plantIds)).map((item) => item.itemId)) };
}

/** Every way the three seeds disagree with FR-026 and the assumptions A-02, A-06 and A-08. Empty means they agree. */
export function widerSeedProblems(items: readonly PackItem[], plants: PlantsFile, seeds: readonly SeedLike[]): string[] {
  const problems: string[] = [];
  const seedOf = (sysId: string) => seeds.find((seed) => seed.targetSysId === sysId);
  for (const sysId of ["SYS-016", "SYS-026"] as const) {
    const seed = seedOf(sysId);
    if (!seed) { problems.push(`${sysId}: no seed`); continue; }
    const expected = expectedHubSeed(items, plants, sysId);
    const found = countedRecords(seed);
    if (found.length !== expected.ids.length) problems.push(`${sysId}: ${found.length} records, the pack gives ${expected.ids.length}`);
    for (const id of expected.ids) if (!found.some((record) => record.itemId === id)) problems.push(`${sysId}: missing ${id}`);
    for (const record of found) {
      if (!expected.ids.includes(record.itemId)) problems.push(`${sysId}: ${record.itemId} is not in the pack for this seed`);
      if (!SEED_SCOPES.includes(record.scope)) problems.push(`${sysId}: ${record.itemId} is in scope ${record.scope} (A-08)`);
      const marked = record.mockSeedForm.mustExclude === true;
      if (marked !== expected.mustExclude.has(record.itemId)) problems.push(`${sysId}: ${record.itemId} mustExclude is ${marked}`);
    }
    if (seed.records.filter(isFixture).length !== 2) problems.push(`${sysId}: not 2 fault fixtures`);
  }
  const reference = seedOf("SYS-025");
  if (!reference) return [...problems, "SYS-025: no seed"];
  const rows = countedRecords(reference);
  const table = (name: string) => rows.filter((row) => row.realInterfaceForm.table === name);
  if (rows.length !== 300) problems.push(`SYS-025: ${rows.length} reference rows, not 300`);
  if (table("projects").length !== 60 || table("sites").length !== 240) problems.push("SYS-025: not 60 projects and 240 sites");
  const count = (test: (row: SeedRecordLike) => boolean) => rows.filter(test).length;
  if (count((row) => row.scope === "retail-facing") < 15) problems.push("SYS-025: fewer than 15 Retail-facing only rows (A-06)");
  if (count((row) => row.sensitivity === "sensitive") < 15) problems.push("SYS-025: fewer than 15 Sensitive rows (A-06)");
  if (count((row) => row.realInterfaceForm.retired === true) < 10) problems.push("SYS-025: fewer than 10 retired rows (A-06)");
  for (const name of ["projects", "sites"]) {
    const part = table(name);
    if (!part.some((row) => row.scope === "retail-facing")) problems.push(`SYS-025 ${name}: no Retail-facing only row`);
    if (!part.some((row) => row.sensitivity === "sensitive")) problems.push(`SYS-025 ${name}: no Sensitive row`);
    if (!part.some((row) => row.realInterfaceForm.retired === true)) problems.push(`SYS-025 ${name}: no retired row`);
  }
  if (reference.records.filter(isFixture).length !== 2) problems.push("SYS-025: not 2 fault fixtures");
  return problems;
}
