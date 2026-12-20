// T007 (TS-33; FR-040, SYN-KEY-04, SYN-KEY-06, SYN-PRN-04, SYN-PRN-07, SYN-SEED-02, SC-009): the framework answer key
// validates against its schema, names its seeds by path and SHA-256 and the tests that read it, agrees with the records
// seed and the access settings under F-006's rule (read from F-006's access answer key), and is byte-identical when
// made twice from the same inputs.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { accessSettingsOfRows } from "../../data/synthetic/access-settings-seed";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { createFrameworkAnswerKey, type FrameworkAnswerKey } from "../../data/synthetic/framework-answer-key";
import { buildLocalPack } from "../../data/synthetic/generate-pack";
import type { MockSeedItem } from "../../data/synthetic/seed-access";
import { compileJsonSchema } from "../helpers/contract-validator";
import { builtLocalPack } from "../helpers/built-local-pack";
import { PACK_VERSION } from "../helpers/pack-version";

const KEY_FILE = "data/synthetic/answer-key/framework-answer-key.json";
const PACK_CONFIG = "data/synthetic/config/pack.json";
const DIRECTORY_LOG = "data/synthetic/directory/generation-log.json";
const CONTRACTS = "specs/013-record-screens-framework/contracts";
const PAGE_SIZE = 25;
const ARCHIVED = 1;
const ALIAS_USERS = ["SEED-USER-001", "SEED-USER-002", "SEED-USER-003", "SEED-USER-004", "SEED-USER-005"];

// The proving lists as the plan names them (research R-16): table, entity set, id column, and the column of each field.
const LISTS = {
  "LIST-issues": {
    entitySet: "srih_issues", idColumn: "srih_issueid",
    columns: { title: "srih_title", status: "srih_status" } as Record<string, string>,
    searched: ["srih_title", "srih_stateofplay", "srih_description"],
  },
  "LIST-commitments": {
    entitySet: "srih_commitments", idColumn: "srih_commitmentid",
    columns: { title: "srih_title", dueDate: "srih_duedate" } as Record<string, string>,
    searched: ["srih_title", "srih_description", "srih_closurenote"],
  },
};
type ListId = keyof typeof LISTS;
/** The canonical field of each searched column, as `access.hiddenFields` names it. */
const SEARCHED_FIELD: Record<string, string> = {
  srih_title: "title", srih_stateofplay: "stateOfPlay", srih_description: "description", srih_closurenote: "closureNote",
};

const committedKey = (): FrameworkAnswerKey => JSON.parse(readFileSync(KEY_FILE, "utf8")) as FrameworkAnswerKey;
const sha256Of = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const recordsSeedRows = (): MockSeedItem[] => JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")).records as MockSeedItem[];
const hubUserOf = (alias: string) => builtLocalPack().access.aliases.find((entry) => entry.aliasId === alias)?.hubUserId ?? "";
const listOf = (listId: ListId) => committedKey().lists.find((list) => list.listId === listId)!;
const entryOf = (listId: ListId, alias: string) => listOf(listId).users.find((entry) => entry.user === alias)!;

function tableRows(listId: ListId): Map<string, Record<string, unknown>> {
  const { entitySet, idColumn } = LISTS[listId];
  const rows = recordsSeedRows().filter((row) => row.mockSeedForm["@srih.entitySet"] === entitySet);
  return new Map(rows.map((row) => [String(row.mockSeedForm[idColumn]), row.mockSeedForm]));
}

/** The active ids of a list's table that F-006's access answer key says the alias's user may see. */
function activeIdsVisibleTo(listId: ListId, alias: string): string[] {
  const rows = tableRows(listId);
  return builtLocalPack().access.answerKey.accessExpectations.recordVisibility
    .filter((row) => row.hubUserId === hubUserOf(alias) && row.visible && rows.has(row.recordId) && rows.get(row.recordId)?.statecode !== ARCHIVED)
    .map((row) => row.recordId)
    .sort();
}

/**
 * The records store's documented order (F-005 contract, CR-F013-01): null lowest, numbers by size, text lower-cased
 * and compared by character code; then id ascending whatever the direction. Used only to check adjacent pairs.
 */
function isInStoreOrder(first: { id: string; value: unknown }, second: { id: string; value: unknown }, order: "asc" | "desc"): boolean {
  const lower = (value: unknown) => (typeof value === "string" ? value.toLowerCase() : value);
  const [a, b] = order === "asc" ? [lower(first.value), lower(second.value)] : [lower(second.value), lower(first.value)];
  if (a === b) return first.id < second.id;
  if (a === null || a === undefined) return true;
  if (b === null || b === undefined) return false;
  return (a as string | number) < (b as string | number);
}

describe("TS-33 the framework answer key's shape and sources (FR-040)", () => {
  it("fr_040 validates against framework-answer-key.schema.json", () => {
    const validate = compileJsonSchema("framework-answer-key.schema.json", CONTRACTS);
    expect(validate(committedKey()), JSON.stringify(validate.errors)).toBe(true);
  });

  it("syn_key_04 names the records, access settings and identity seeds by path and the SHA-256 of the committed file", () => {
    const { generatedFrom } = committedKey();
    expect(generatedFrom.recordsSeed).toEqual({ path: "data/synthetic/seeds/sys-006.json", sha256: sha256Of("data/synthetic/seeds/sys-006.json") });
    expect(generatedFrom.accessSettingsSeed).toEqual({ path: "data/synthetic/seeds/sys-006.json", sha256: sha256Of("data/synthetic/seeds/sys-006.json") });
    expect(generatedFrom.identitySeed).toEqual({ path: "data/synthetic/seeds/sys-001.json", sha256: sha256Of("data/synthetic/seeds/sys-001.json") });
  });

  it("fr_040 holds the two proving lists, each naming the tests that read it, for the five alias users with business view", () => {
    const key = committedKey();
    expect(key.pageSize).toBe(PAGE_SIZE);
    // F-014 raised the pack to 2.6.0 (DEC-F014-06), F-017 to 2.7.0 (DEC-F017-14), F-019 to 2.8.0 (CR-F019-06), F-050 to 2.9.0 and F-028 to the next minor, 2.10.0 (DEC-F028-01).
    expect(key.packVersion).toBe(PACK_VERSION);
    expect(key.lists.map((list) => [list.listId, list.table, list.defaultSort])).toEqual([
      ["LIST-issues", "issue", { field: "title", order: "asc" }],
      ["LIST-commitments", "commitment", { field: "dueDate", order: "asc" }],
    ]);
    expect(key.lists.every((list) => list.usedBy.includes("TS-10") && list.usedBy.includes("TS-11"))).toBe(true);
    expect(key.lists.map((list) => list.users.map((entry) => entry.user))).toEqual([ALIAS_USERS, ALIAS_USERS]);
  });
});

describe.each(Object.keys(LISTS) as ListId[])("TS-33 %s agrees with the seeds under F-006's rule", (listId) => {
  it.each(ALIAS_USERS)("fr_040 visible: %s sees exactly the active records F-006's key gives, at 25 a page, in default order", (alias) => {
    const entry = entryOf(listId, alias);
    const defaultSort = listOf(listId).defaultSort;
    expect(entry.visible.map((row) => row.id).sort()).toEqual(activeIdsVisibleTo(listId, alias));
    expect(entry.visible.map((row) => row.page)).toEqual(entry.visible.map((_, index) => Math.floor(index / PAGE_SIZE) + 1));
    const defaultOrder = entry.sortedBy.find((sorted) => sorted.field === defaultSort.field && sorted.order === defaultSort.order);
    expect(entry.visible.map((row) => row.id)).toEqual(defaultOrder?.ids);
    // The first of these builds the pack (the helper keeps it); with F-022's items that takes over the 5 s default.
  }, 30_000);

  it.each(ALIAS_USERS)("fr_010 sortedBy: %s has each sortable field in both directions, in the store's order", (alias) => {
    const entry = entryOf(listId, alias);
    const rows = tableRows(listId);
    const fields = Object.keys(LISTS[listId].columns);
    expect(entry.sortedBy.map((sorted) => `${sorted.field} ${sorted.order}`)).toEqual(fields.flatMap((field) => [`${field} asc`, `${field} desc`]));
    for (const sorted of entry.sortedBy) {
      const values = sorted.ids.map((id) => ({ id, value: rows.get(id)?.[LISTS[listId].columns[sorted.field]] ?? null }));
      expect([...sorted.ids].sort(), `${sorted.field} ${sorted.order}`).toEqual(activeIdsVisibleTo(listId, alias));
      const outOfOrder = values.slice(1).filter((value, index) => !isInStoreOrder(values[index], value, sorted.order));
      expect(outOfOrder, `${sorted.field} ${sorted.order}`).toEqual([]);
    }
  });

  it.each(ALIAS_USERS)("fr_019 maskedFields: %s gets the fields F-006's key empties on this table", (alias) => {
    const rows = tableRows(listId);
    const emptied = builtLocalPack().access.answerKey.accessExpectations.recordVisibility
      .filter((row) => row.hubUserId === hubUserOf(alias) && rows.has(row.recordId))
      .flatMap((row) => row.emptyFields.map((field) => field.split(".")[1]));
    expect(entryOf(listId, alias).maskedFields).toEqual([...new Set(emptied)].sort());
  });

  it.each(ALIAS_USERS)("fr_020 mayNotOpen and archived: %s accounts for every record of the table exactly once", (alias) => {
    const entry = entryOf(listId, alias);
    const rows = tableRows(listId);
    const accountedFor = [...entry.visible.map((row) => row.id), ...entry.archivedVisibleWithOption, ...entry.mayNotOpen].sort();
    expect(accountedFor).toEqual([...rows.keys()].sort());
    expect(entry.archivedVisibleWithOption.every((id) => rows.get(id)?.statecode === ARCHIVED)).toBe(true);
    const activeRefused = entry.mayNotOpen.filter((id) => rows.get(id)?.statecode !== ARCHIVED);
    const visibleInF006 = new Set(activeIdsVisibleTo(listId, alias));
    expect(activeRefused.filter((id) => visibleInF006.has(id))).toEqual([]);
  });

  it.each(ALIAS_USERS)("fr_012 searchHits: %s gets, per planned term, exactly the visible active records whose searched text holds the term", (alias) => {
    const entry = entryOf(listId, alias);
    const rows = tableRows(listId);
    const table = listOf(listId).table;
    const terms = committedKey().searchTerms.filter((term) => term.table === table);
    expect(Object.keys(entry.searchHits).sort()).toEqual(terms.map((term) => term.termId).sort());
    // A column `access.hiddenFields` names is never searched, for any user (F-005 RS-10 as changed).
    const hidden = accessSettingsOfRows(recordsSeedRows())["access.hiddenFields"];
    const searched = LISTS[listId].searched.filter((column) => !hidden.includes(`${table}.${SEARCHED_FIELD[column]}`));
    for (const term of terms) {
      const holdsTerm = (id: string) => searched.some((column) => String(rows.get(id)?.[column] ?? "").toLowerCase().includes(term.term.toLowerCase()));
      expect([...entry.searchHits[term.termId]].sort(), term.termId).toEqual(entry.visible.map((row) => row.id).filter(holdsTerm).sort());
    }
  });
});

describe("TS-33 masked fields in the key (FR-040, FR-041, SC-003; PR feedback 1 B7)", () => {
  it("fr_041 the user without the column profile (SEED-USER-005) has issue.description masked on the issues list", () => {
    expect(entryOf("LIST-issues", "SEED-USER-005").maskedFields).toEqual(["description"]);
  });

  it("fr_041 every alias user who holds the column profile has no masked field", () => {
    const holders = builtLocalPack().access.aliases.filter((alias) => alias.aliasId !== "SEED-USER-005" && ALIAS_USERS.includes(alias.aliasId));
    for (const list of committedKey().lists) {
      for (const holder of holders) expect(list.users.find((entry) => entry.user === holder.aliasId)?.maskedFields, `${list.listId} ${holder.aliasId}`).toEqual([]);
    }
  });

  it("fr_041 the build stops, naming the check, when no entry of the key has a masked field", () => {
    const inputs = builtLocalPack().framework.inputs;
    const nothingEmptied = inputs.recordVisibility.map((row) => ({ ...row, emptyFields: [] }));
    expect(() => createFrameworkAnswerKey({ ...inputs, recordVisibility: nothingEmptied })).toThrow("framework-no-masked-field");
  });
});

describe("TS-33 planned search terms (FR-041)", () => {
  it("fr_041 numbers 3 to 6 terms TERM-001 upward, one hidden-only for some alias user, one with a quote or asterisk", () => {
    const terms = committedKey().searchTerms;
    expect(terms.map((term) => term.termId)).toEqual(terms.map((_, index) => `TERM-${String(index + 1).padStart(3, "0")}`));
    expect(terms.length).toBeGreaterThanOrEqual(3);
    expect(terms.length).toBeLessThanOrEqual(6);
    expect(terms.some((term) => term.matchesOnlyHiddenFor.length > 0)).toBe(true);
    expect(terms.some((term) => /["*]/.test(term.term))).toBe(true);
  });

  it("fr_041 a hidden-only term gives the named alias users no hits in that table's list", () => {
    const key = committedKey();
    const hiddenOnly = key.searchTerms.filter((term) => term.matchesOnlyHiddenFor.length > 0);
    const hitsForNamedUsers = hiddenOnly.flatMap((term) => key.lists.filter((list) => list.table === term.table)
      .flatMap((list) => list.users.filter((entry) => term.matchesOnlyHiddenFor.includes(entry.user)).flatMap((entry) => entry.searchHits[term.termId])));
    expect(hitsForNamedUsers).toEqual([]);
  });
});

describe("TS-33 the same configuration and seed give the same key (SYN-PRN-07, SC-009)", () => {
  it("syn_prn_07 two runs of the builder on the same inputs are byte-identical", () => {
    const inputs = builtLocalPack().framework.inputs;
    const first = `${canonicalJson(createFrameworkAnswerKey(inputs))}\n`;
    const second = `${canonicalJson(createFrameworkAnswerKey(inputs))}\n`;
    expect(second).toBe(first);
  });

  it("syn_prn_07 a build with the committed configuration, seed and directory log gives the committed file byte for byte", () => {
    // `npm run generate` reads the committed directory log, so the identity seed keeps its generation id; a build
    // that reads the same log is the same configuration and seed (F-004 FR-033).
    const built = buildLocalPack({ fixedSeed: "2026-12-01", configPath: PACK_CONFIG, directory: { logPath: DIRECTORY_LOG } });
    expect(`${canonicalJson(built.framework.answerKey)}\n`).toBe(readFileSync(KEY_FILE, "utf8"));
  }, 120_000);
});
