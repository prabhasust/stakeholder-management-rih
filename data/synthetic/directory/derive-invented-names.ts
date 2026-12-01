// Derives the invented name list the directory generator uses from the F-048 name lists (FR-033, DG-07).
// No person writes this file and no name is made up here: a name is in the output only if it is in an F-048 list.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { canonicalJson } from "../canonical-json";

export interface InventedNames {
  listVersion: string;
  suppliedByRole: "synthetic-data-maintainer";
  suppliedOn: string;
  givenNames: string[];
  familyNames: string[];
}

export interface DeriveOptions {
  namePools: string;
  packConfig: string;
}

/** A refusal with a plain message. It never quotes a name. */
export class InventedNamesError extends Error {}

const MIN_NAMES = 70;
const MAX_NAMES = 500;
// The shape the schema allows: a capital and lower-case letters only, so an address built from it is simple.
const ALLOWED_SHAPE = /^[A-Z][a-z]{1,23}$/;

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

/** Sorted, so the same lists always give the same file, and thinned evenly if there are more than the schema allows. */
function pick(names: Iterable<string>, kind: string): string[] {
  const usable = [...new Set([...names].filter((name) => ALLOWED_SHAPE.test(name)))].sort();
  if (usable.length < MIN_NAMES) {
    throw new InventedNamesError(`The directory needs at least ${MIN_NAMES} ${kind} names of the allowed shape and the F-048 name lists give fewer. Nothing was written.`);
  }
  if (usable.length <= MAX_NAMES) return usable;
  return Array.from({ length: MAX_NAMES }, (_, index) => usable[Math.floor((index * usable.length) / MAX_NAMES)]);
}

/** Builds the list in memory. Writes nothing. */
export function deriveInventedNames(options: DeriveOptions): InventedNames {
  const pools = readJson<{ groups: Record<string, { givenNames: string[]; familyNames: string[] }> }>(options.namePools).groups;
  const groups = Object.values(pools);
  return {
    listVersion: "1.0.0",
    suppliedByRole: "synthetic-data-maintainer",
    // The pack's fixed date, not today's, so the file is the same whenever it is made.
    suppliedOn: readJson<{ calendarAnchorT: string }>(options.packConfig).calendarAnchorT,
    givenNames: pick(groups.flatMap((group) => group.givenNames), "given"),
    familyNames: pick(groups.flatMap((group) => group.familyNames), "family"),
  };
}

/** Derives the list and writes it. A refusal happens before the file is touched. */
export function writeInventedNames(options: DeriveOptions & { output: string }): void {
  if (relative(resolve("governance"), resolve(options.output)).startsWith("..") === false) {
    throw new InventedNamesError("The name list is never written under governance/.");
  }
  const list = deriveInventedNames(options);
  mkdirSync(dirname(options.output), { recursive: true });
  writeFileSync(options.output, `${canonicalJson(list)}\n`, "utf8");
}

if (process.argv[1]?.endsWith("derive-invented-names.ts")) {
  try {
    writeInventedNames({
      namePools: "data/synthetic/persons/name-lists.json",
      packConfig: "data/synthetic/config/pack.json",
      output: "data/synthetic/config/invented-names.json",
    });
  } catch (error) {
    process.stderr.write(`derive-invented-names: ${error instanceof InventedNamesError ? error.message : "unexpected error"}\n`);
    process.exitCode = 1;
  }
}
