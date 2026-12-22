// What F-015 (pack 2.30.0, FR-018) adds to the pack and the records seed, so a check an earlier feature wrote before F-015
// can leave out exactly those items and nothing else, as tests/support/f033-earlier-rows.ts does for F-033. Every other item
// and row is still checked as it was.
//
// The role lens items are the last ones in the pack, starting at the placeholder client role `PACK-ROL-<firstNumber>`, the first
// item role-lens-items.ts makes; tests/unit/role-lens-pack.test.ts reads them the same way. They are of four kinds: that role,
// interactions, role suggestions and links (77 links, many on records and people earlier features seeded, by design: FR-018).
// Test-only: nothing under services/, apps/, mocks/ or connectors/ loads this file.
import { readFileSync } from "node:fs";
import { rowIdOf } from "../../data/synthetic/hub-records";
import { ROLE_LENS_PLAN_PATH } from "../../data/synthetic/role-lens-items";
import { isF031Item } from "./f031-pack-items";
import { isF039Item } from "./f039-pack-items";
import { isF045Item } from "./f045-added-rows";

const PACK_PATH = "data/synthetic/generated/pack.json";
const RECORDS_SEED_PATH = "data/synthetic/seeds/sys-006.json";
/** The four kinds of item F-015 adds: its placeholder role, interactions, role suggestions and links. */
const ROLE_LENS_ITEM_ID = /^PACK-(ROL|INT|AIS|LNK)-\d+$/;
/** The items F-042 adds after them: the 300 reference rows and the test items. */
const F042_ITEM_ID = /^(REF-(PRJ|SITE)-\d+|PACK-REF-9\d{4})$/;
/** The tables of those rows, in the order they are taken out of a run: the rows that point at others first. */
const REMOVAL_ORDER = ["srih_aisuggestions", "srih_links", "srih_interactions", "srih_roles"];

interface Item { itemId: string }
interface SeedRecord { itemId: string; mockSeedForm: Record<string, unknown> }
export interface RoleLensRow { itemId: string; entitySet: string; id: string; form: Record<string, unknown> }

/** Where F-015's items start in a list of pack items, or -1 when the list holds none. */
export function firstRoleLensIndex(items: readonly Item[]): number {
  const { firstNumber } = JSON.parse(readFileSync(ROLE_LENS_PLAN_PATH, "utf8")) as { firstNumber: number };
  return items.findIndex((item) => item.itemId === `PACK-ROL-${firstNumber}`);
}

/**
 * F-015's items in `items`: every item from its placeholder role on, less the items F-031 and F-045 append after it. Throws when
 * there are none, or when any other item follows them. F-045 (T035) appends its own items, starting with PACK-ITEM-720003, and its
 * four links PACK-LNK-80001 to 80004 match the id pattern, so they are set aside by id (isF045Item), not by pattern.
 */
export function roleLensItemsAtEnd<T extends Item>(items: readonly T[]): T[] {
  const start = firstRoleLensIndex(items);
  if (start < 0) throw new Error("f015-role-lens-rows: the list holds no role lens items");
  // F-031 appends its items (the named list of tests/support/f031-pack-items.ts) after F-015's, F-042 (pack 2.33.0) puts its
  // reference rows and test items after F-031's (generate-pack.ts), F-039 (pack 2.34.0) its own after F-042's
  // (tests/support/f039-pack-items.ts), and F-045 (pack 2.37.0) appends its policy watch items after F-039's, last of all. All four
  // are left out here by id (F-045's four links match the role lens id pattern, so a run that stopped at the first stranger would
  // not be enough); any other stranger is still an error.
  const added = items.slice(start).filter((item) => !isF031Item(item.itemId) && !F042_ITEM_ID.test(item.itemId) && !isF039Item(item.itemId) && !isF045Item(item.itemId));
  const stranger = added.find((item) => !ROLE_LENS_ITEM_ID.test(item.itemId));
  if (stranger !== undefined) throw new Error(`f015-role-lens-rows: ${stranger.itemId} follows the role lens items`);
  return added;
}

let itemIds: ReadonlySet<string> | undefined;
/** The item ids F-015 adds, read once from the committed pack. */
export function roleLensItemIds(): ReadonlySet<string> {
  itemIds ??= new Set(roleLensItemsAtEnd((JSON.parse(readFileSync(PACK_PATH, "utf8")) as { items: Item[] }).items).map((item) => item.itemId));
  return itemIds;
}

export const isRoleLensItem = (itemId: string): boolean => roleLensItemIds().has(itemId);

let seedRows: RoleLensRow[] | undefined;
/** The rows F-015 adds to the records seed, each with its table and row id (lower case). */
export function roleLensSeedRows(): readonly RoleLensRow[] {
  seedRows ??= (JSON.parse(readFileSync(RECORDS_SEED_PATH, "utf8")) as { records: SeedRecord[] }).records
    .filter((record) => isRoleLensItem(record.itemId))
    .map((record) => ({
      itemId: record.itemId, entitySet: String(record.mockSeedForm["@srih.entitySet"]),
      id: String(rowIdOf(record.mockSeedForm)).toLowerCase(), form: record.mockSeedForm,
    }));
  return seedRows;
}

/** The ids of the interactions F-015 adds (its drafts and its confirmed captured email). */
export const roleLensInteractionIds = (): ReadonlySet<string> =>
  new Set(roleLensSeedRows().filter((row) => row.entitySet === "srih_interactions").map((row) => row.id));

/** The item ids of the role suggestions F-015 seeds; each follows its draft (RS-20, RS-31), which the earlier checks do not model. */
export const roleLensSuggestionItemIds = (): ReadonlySet<string> =>
  new Set(roleLensSeedRows().filter((row) => row.entitySet === "srih_aisuggestions").map((row) => row.itemId));

/**
 * The item ids of F-015's rows that follow one of its drafts (RS-20, RS-31): its role suggestions and the links on its drafts. Such
 * a row is seen by the draft owner alone, and by nobody when the owner may not open the person (RL-CAPTURE-LINKED-HIDDEN and
 * RL-DRAFT-HIDDEN-ROLELESS, FR-012, FR-014 S2); F-015 tests check who sees each one.
 */
export function roleLensDraftRowItemIds(): ReadonlySet<string> {
  const drafts = new Set(roleLensSeedRows().filter((row) => row.entitySet === "srih_interactions" && row.form.srih_status === "draft").map((row) => row.id));
  const onDraft = (row: RoleLensRow) => row.entitySet === "srih_links" && drafts.has(String(row.form._srih_artefact_value).toLowerCase());
  return new Set([...roleLensSuggestionItemIds(), ...roleLensSeedRows().filter(onDraft).map((row) => row.itemId)]);
}

/**
 * Takes F-015's rows out of a started records run, so an earlier feature's check sees the rows it was written for. A reset of
 * the run brings them back, so a test that resets calls this again after the reset.
 */
export function removeRoleLensRows(records: { removeRow(entitySet: string, id: string): void }): void {
  for (const entitySet of REMOVAL_ORDER) {
    for (const row of roleLensSeedRows().filter((candidate) => candidate.entitySet === entitySet)) records.removeRow(entitySet, row.id);
  }
}
