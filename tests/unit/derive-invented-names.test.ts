// T140 (FR-033, FR-024; DG-07): the invented name list is derived by script from the F-048 name lists, never written by a person.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { InventedNamesError, deriveInventedNames, writeInventedNames } from "../../data/synthetic/directory/derive-invented-names";

const NAME_LISTS = "data/synthetic/persons/name-lists.json";
const PACK_CONFIG = "data/synthetic/config/pack.json";
const SCHEMA = "specs/004-sign-in-with-entra/contracts/invented-names.schema.json";

const folder = () => mkdtempSync(join(tmpdir(), "srih-invented-names-"));

/** A name-list file in the F-048 shape with the given names in its one group. */
function writeLists(givenNames: string[], familyNames: string[]): string {
  const path = join(folder(), "name-lists.json");
  writeFileSync(path, JSON.stringify({ groups: { "test-group": { givenNames, familyNames } } }));
  return path;
}

const numbered = (count: number, prefix: string) => Array.from({ length: count }, (_, index) => `${prefix}${String.fromCharCode(97 + (index % 26))}${String.fromCharCode(97 + Math.floor(index / 26))}`);

describe("deriving the invented name list", () => {
  it("gives byte-identical files when it runs twice", () => {
    const first = join(folder(), "invented-names.json");
    const second = join(folder(), "invented-names.json");
    writeInventedNames({ namePools: NAME_LISTS, packConfig: PACK_CONFIG, output: first });
    writeInventedNames({ namePools: NAME_LISTS, packConfig: PACK_CONFIG, output: second });
    expect(readFileSync(first).equals(readFileSync(second))).toBe(true);
  });

  it("writes a list that passes contracts/invented-names.schema.json", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA, "utf8")) as object);
    const list = deriveInventedNames({ namePools: NAME_LISTS, packConfig: PACK_CONFIG });
    expect(validate(list), JSON.stringify(validate.errors)).toBe(true);
    expect(list.givenNames.length).toBeGreaterThanOrEqual(70);
    expect(list.familyNames.length).toBeGreaterThanOrEqual(70);
    expect(list.suppliedByRole).toBe("synthetic-data-maintainer");
  });

  it("holds only names that are in an F-048 name list", () => {
    const pools = (JSON.parse(readFileSync(NAME_LISTS, "utf8")) as { groups: Record<string, { givenNames: string[]; familyNames: string[] }> }).groups;
    const givenSource = new Set(Object.values(pools).flatMap((group) => group.givenNames));
    const familySource = new Set(Object.values(pools).flatMap((group) => group.familyNames));
    const list = deriveInventedNames({ namePools: NAME_LISTS, packConfig: PACK_CONFIG });
    for (const name of list.givenNames) expect(givenSource.has(name), name).toBe(true);
    for (const name of list.familyNames) expect(familySource.has(name), name).toBe(true);
  });

  it("keeps a name that is in the source list and has the allowed shape, and leaves out one that has not", () => {
    const lists = writeLists([...numbered(70, "Gi"), "O'Neil", "x"], [...numbered(70, "Fa"), "Van Der Berg"]);
    const list = deriveInventedNames({ namePools: lists, packConfig: PACK_CONFIG });
    expect(list.givenNames).toHaveLength(70);
    expect(list.givenNames).not.toContain("O'Neil");
    expect(list.familyNames).not.toContain("Van Der Berg");
  });

  it("stops with a plain message and writes no file when a source list has fewer than 70 names of either kind", () => {
    for (const lists of [writeLists(numbered(69, "Gi"), numbered(80, "Fa")), writeLists(numbered(80, "Gi"), numbered(69, "Fa"))]) {
      const output = join(folder(), "invented-names.json");
      expect(() => writeInventedNames({ namePools: lists, packConfig: PACK_CONFIG, output })).toThrow(InventedNamesError);
      expect(() => writeInventedNames({ namePools: lists, packConfig: PACK_CONFIG, output })).toThrow(/at least 70/);
      expect(existsSync(output)).toBe(false);
    }
  });

  it("refuses to write under governance/", () => {
    const output = "governance/invented-names-test-output.json";
    expect(() => writeInventedNames({ namePools: NAME_LISTS, packConfig: PACK_CONFIG, output })).toThrow(/governance/);
    expect(existsSync(output)).toBe(false);
  });
});
