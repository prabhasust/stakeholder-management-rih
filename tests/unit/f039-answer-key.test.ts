// T-KEY-01, T-KEY-02, T-CAT-02 (F-039 FR-032; SYN-KEY-04, SYN-KEY-06; DEC-F039-09): the answer key holds one entry for each new
// item and each fault fixture, built against the catalogue version it was made for, in the shape of f039-seed.schema.json.
import "../support/offline-setup";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { builtLocalPack } from "../helpers/built-local-pack";

const SCHEMA_PATH = "specs/039-dynamics-365-power-apps/contracts/f039-seed.schema.json";
const SEEDS = ["sys-015", "sys-019", "sys-024"];

interface KeyEntry {
  itemId: string;
  seededBackends?: string[];
  catalogueVersion?: string;
  asCatalogued?: Record<string, string>;
  withTestOnlyCatalogueView?: { leftOut?: string[]; visibleTo?: string[]; notVisibleTo?: string[] };
  faultTests?: Record<string, string>;
}

const built = builtLocalPack();
const seedRecords = SEEDS.flatMap((name) => built.seeds.find((seed) => seed.seedName === name)?.records ?? []);
const ids = new Set(seedRecords.map((record) => record.itemId));
// The key is its own file, `data/synthetic/answer-key/f039-answer-key.json`, so its entries hold exactly the profile's properties.
const entries = built.f039.answerKey as unknown as KeyEntry[];

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const schema = JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as { $defs: Record<string, unknown>; $id: string };
ajv.addSchema(schema);
const validateEntry = ajv.compile({ $ref: `${schema.$id}#/$defs/AnswerKeyEntry` });

describe("t_key_01 one entry for each new item and each fault fixture", () => {
  it("has an entry for each of the 100 items and the 6 fixtures", () => {
    expect(seedRecords).toHaveLength(52 + 22 + 32);
    expect(entries.map((entry) => entry.itemId).sort()).toEqual([...ids].sort());
  });

  it("is written to data/synthetic/answer-key/f039-answer-key.json as the build made it", () => {
    const onDisk = JSON.parse(readFileSync("data/synthetic/answer-key/f039-answer-key.json", "utf8")) as KeyEntry[];
    expect(onDisk).toEqual(entries);
  });

  it("gives every entry the five blocks of data-model section 9", () => {
    for (const entry of entries) {
      expect(entry.seededBackends?.length).toBeGreaterThan(0);
      expect(entry.asCatalogued).toBeDefined();
      expect(entry.withTestOnlyCatalogueView).toBeDefined();
      expect(entry.faultTests).toBeDefined();
    }
  });

  it("says what the catalogue as it stands gives: CON-19 and CON-21 are refused for location, CON-20 holds back or refuses", () => {
    // A fault fixture is not a pack item: it has no catalogue result of its own, only the fault it carries.
    for (const entry of entries.filter((candidate) => !candidate.itemId.startsWith("FAULT-"))) {
      const results = entry.asCatalogued ?? {};
      if (entry.seededBackends?.includes("SYS-015")) expect(results["T-IT69"]).toBe("forbidden:location_not_approved");
      if (entry.seededBackends?.includes("SYS-019")) expect(results["T-IT117"]).toBe("forbidden:location_not_approved");
      if (entry.seededBackends?.includes("SYS-024")) expect(["allowed:held_back", "refused:not_allowed"]).toContain(results["T-IT116"]);
    }
  });

  it("lists restricted and opinion as left out of every power-app-call entry", () => {
    const calls = entries.filter((entry) => entry.seededBackends?.includes("SYS-024") && !entry.itemId.startsWith("FAULT-"));
    expect(calls).toHaveLength(20);
    for (const call of calls) expect(call.withTestOnlyCatalogueView?.leftOut).toEqual(["restricted", "opinion"]);
  });

  it("names a user who can see no Dynamics 365 record: no item lists that user in visibleTo", () => {
    const contacts = entries.filter((entry) => entry.seededBackends?.includes("SYS-015") && !entry.itemId.startsWith("FAULT-"));
    const hidden = new Set(contacts.flatMap((entry) => entry.withTestOnlyCatalogueView?.notVisibleTo ?? []));
    const visible = new Set(contacts.flatMap((entry) => entry.withTestOnlyCatalogueView?.visibleTo ?? []));
    const noneSees = [...hidden].filter((user) => !visible.has(user));
    expect(noneSees.length).toBeGreaterThanOrEqual(1);
  });
});

describe("t_key_02 the entries fit the profile, with no undeclared property", () => {
  it("validates every entry against $defs/AnswerKeyEntry", () => {
    for (const entry of entries) {
      const ok = validateEntry(entry);
      expect(ok, JSON.stringify(validateEntry.errors)).toBe(true);
    }
  });

  it("refuses an entry with an undeclared property", () => {
    expect(validateEntry({ ...(entries[0] as KeyEntry), unexpected: true })).toBe(false);
  });
});

describe("t_cat_02 the key is made for the catalogue as it stands", () => {
  it("has the catalogue's version in every entry", () => {
    const catalogue = parse(readFileSync("governance/semantics/integration-catalogue.yaml", "utf8")) as { version: string | number };
    for (const entry of entries) expect(entry.catalogueVersion).toBe(String(catalogue.version));
  });
});
