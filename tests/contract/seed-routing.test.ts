// Seed routing tests for FR-002 and FR-007 (TS-02, TS-07, SYN-CHK-15, SYN-CHK-17, SYN-SEED-01, -02, -04, SYN-VER-01).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { checkStructure } from "../../data/synthetic/check-structure";
import { builtLocalPack } from "../helpers/built-local-pack";
import { compileMessagingSchema } from "../helpers/con-22-contract-fields";
import { SEED_SCHEMA_PATH, schemaProblems } from "../helpers/documents-schemas";
import { loadContractFile, validateAgainstSchema } from "../support/contract-shape";
import { deriveOutlookSeedRecords, isOutlookTarget, loadOutlookSeedContext } from "../../data/synthetic/mail-calendar-forms";
import { saasSeedForms } from "../../data/synthetic/saas-items";
import { TEAMS_TARGET, deriveTeamsSeedRecords } from "../../data/synthetic/teams-items";

const F039_SEED_PROFILE_PATH = "specs/039-dynamics-365-power-apps/contracts/f039-seed.schema.json";

/** F-039's profile, compiled with Ajv 2020 (it uses `$defs` and `oneOf`, which `checkStructure` does not read). */
function f039SeedProfile() {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile(JSON.parse(readFileSync(F039_SEED_PROFILE_PATH, "utf8")) as object);
}

const MAIL_SEED_SCHEMA_PATH = "specs/017-outlook-mail-and-calendar/contracts/mail-seed.schema.json";
const CALENDAR_SEED_SCHEMA_PATH = "specs/017-outlook-mail-and-calendar/contracts/calendar-seed.schema.json";
const NOTES_SEED_SCHEMA_PATH = "specs/033-migration-import-and-knowledge/contracts/notes-seed.schema.json";
const WORKBOOKS_SEED_SCHEMA_PATH = "specs/033-migration-import-and-knowledge/contracts/workbooks-seed.schema.json";

const seedSchema = JSON.parse(readFileSync("specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json", "utf8")) as Record<string, unknown>;
// The flows seed (SYS-007) adds the flows list and the flow-run fields, so its contract extends F-003's (F-012).
const flowsSeedSchema = loadContractFile("specs/012-background-service-and-scheduled/contracts/flows-seed.schema.json");
// The identity seed (SYS-001) adds the identity fields of the directory records, so its contract extends F-003's (F-004).
const identitySeedSchema = loadContractFile("specs/004-sign-in-with-entra/contracts/identity-seed.schema.json");
// The audit and labels seed (SYS-010) adds the audit-event and label fields to each record, so its contract extends F-003's (F-008).
const auditLabelsSeedSchema = JSON.parse(readFileSync("specs/008-audit-labels-security-monitoring/contracts/audit-labels-seed.schema.json", "utf8")) as Record<string, unknown>;
const { pack, plants, seeds } = builtLocalPack();
const isFixture = (record: { mockSeedForm: Record<string, unknown> }) => typeof record.mockSeedForm.faultFixtureId === "string";

/** The contract check for one seed: the unchanged F-003 contract, or the contract or profile that extends it for that system. */
function schemaCheckFor(targetSysId: string): (written: unknown) => unknown[] {
  if (targetSysId === "SYS-007") return (written) => validateAgainstSchema(flowsSeedSchema, written, flowsSeedSchema);
  if (targetSysId === "SYS-001") return (written) => validateAgainstSchema(identitySeedSchema, written, identitySeedSchema);
  if (targetSysId === "SYS-010") return (written) => checkStructure(auditLabelsSeedSchema, written);
  // F-007: the documents seed has its own profile of the F-003 contract (data-model §6).
  if (targetSysId === "SYS-004") return schemaProblems(SEED_SCHEMA_PATH);
  // F-017: the mail and calendar seeds have their own profiles of the F-003 contract (data-model §8).
  if (targetSysId === "SYS-002") return schemaProblems(MAIL_SEED_SCHEMA_PATH);
  if (targetSysId === "SYS-021") return schemaProblems(CALENDAR_SEED_SCHEMA_PATH);
  // F-040: the messaging seed has its own profile (it names each record's kind). Compiled with Ajv 2020, because
  // checkStructure ignores `unevaluatedProperties`.
  if (targetSysId === "SYS-020") {
    const validate = compileMessagingSchema("messaging-seed.schema.json");
    return (written) => (validate(written) ? [] : [...(validate.errors ?? [])]);
  }
  // F-039: the Dynamics 365, portal and Power App seeds have their own profile (it names each record's kind).
  if (["SYS-015", "SYS-019", "SYS-024"].includes(targetSysId)) {
    const validate = f039SeedProfile();
    return (written) => (validate(written) ? [] : [...(validate.errors ?? [])]);
  }
  // F-033: the notes seed (SYS-005) and the workbooks seed (SYS-022) have their own profiles of the F-003 contract.
  if (targetSysId === "SYS-005") return schemaProblems(NOTES_SEED_SCHEMA_PATH);
  if (targetSysId === "SYS-022") return schemaProblems(WORKBOOKS_SEED_SCHEMA_PATH);
  return (written) => checkStructure(seedSchema, written);
}

/** F-040: of the items routed to SYS-020 only the messages become records; the six source records are in no seed. */
function routedItems(targetSysId: string) {
  return pack.items.filter((item) => item.seedTargets.includes(targetSysId) && item.kind !== "hub-event-record");
}

describe("SYN-SEED-01 24 seeds from the catalogue", () => {
  it("builds 24 seeds and none for SYS-011 or SYS-012", () => {
    expect(seeds).toHaveLength(24);
    expect(seeds.map((seed) => seed.targetSysId)).not.toContain("SYS-011");
    expect(seeds.map((seed) => seed.targetSysId)).not.toContain("SYS-012");
  });

  it("passes its seed contract (the unchanged F-003 one; for SYS-007, SYS-001, SYS-010 and SYS-004, the contracts that extend it) and names the pack and its version", () => {
    for (const seed of seeds) {
      const written = JSON.parse(JSON.stringify(seed)) as unknown;
      const errors = schemaCheckFor(seed.targetSysId)(written);
      expect(errors, seed.seedName).toEqual([]);
      expect(seed).toMatchObject({ packId: pack.packId, packVersion: pack.packVersion });
    }
  });
});

describe("FR-007 each seed holds the items routed to it", () => {
  it("holds non-fixture records equal to the items whose seedTargets name its system", () => {
    for (const seed of seeds) {
      const routed = routedItems(seed.targetSysId);
      // F-017: a mail or calendar seed holds one copy per owner of each routed message or meeting (`SRC-006-U003`).
      const expected = (isOutlookTarget(seed.targetSysId)
        ? deriveOutlookSeedRecords(seed.targetSysId, routed, loadOutlookSeedContext()).map((record) => record.itemId)
        : routed.map((item) => item.itemId)).sort();
      // F-032: the Teams seed (SYS-003) also holds the notifications derived from the pack's records (teams-items.ts),
      // so it must hold the derived notifications and the routed plant, nothing else.
      if (seed.targetSysId === TEAMS_TARGET) {
        const teamsIds = deriveTeamsSeedRecords(pack.items).filter((record) => !isFixture(record)).map((record) => record.itemId).sort();
        expect(seed.records.filter((record) => !isFixture(record)).map((record) => record.itemId).sort(), seed.seedName).toEqual(teamsIds);
        expect(teamsIds).toEqual(expect.arrayContaining(expected));
        continue;
      }
      const found = seed.records.filter((record) => !isFixture(record)).map((record) => record.itemId).sort();
      // F-027: the reports seed (SYS-008) is built by script from the records seed, so it holds the routed items
      // (the ACCESS-018 plant) and the report rows besides; the report rows are checked in reports-seed*.test.ts.
      if (seed.targetSysId === "SYS-008") { expect(found, seed.seedName).toEqual(expect.arrayContaining(expected)); continue; }
      expect(found, seed.seedName).toEqual(expected);
    }
  });

  it("holds exactly one duplicate and one malformed fixture in each seed: 48 in all", () => {
    let total = 0;
    for (const seed of seeds) {
      const faults = seed.records.filter(isFixture).map((record) => record.mockSeedForm.fault).sort();
      expect(faults, seed.seedName).toEqual(["duplicate", "malformed"]);
      total += faults.length;
    }
    expect(total).toBe(48);
    const listed = new Set(plants.faultFixtures.map((fixture) => fixture.fixtureId));
    const found = seeds.flatMap((seed) => seed.records.filter(isFixture).map((record) => record.mockSeedForm.faultFixtureId));
    expect(new Set(found)).toEqual(listed);
  });

  // F-019 CR-F019-03: the assistant's question set has 65 questions (data-model section 7), five of them write attempts.
  // F-028 CR-F028-03 adds 14 (data-model section 9.1), so 79 in all.
  // F-022 CR-F022-12 adds AQ-F022-01 to AQ-F022-08 (the message library questions), so 87 in all.
  // F-029 (T010, CR-F029-08) adds AQ-F029-01 to AQ-F029-05 to SYS-009 (92 in all) and widens the SYS-018 question set from the five
  // write attempts to the 20 items of the assistant interface (the five write attempts are still in it: W-001 to W-005).
  it("keeps the SYS-009 question set (92 questions) and gives SYS-018 its 20 items, the five write attempts among them", () => {
    const assistant = seeds.find((seed) => seed.targetSysId === "SYS-009");
    expect(assistant?.questionSet).toHaveLength(92);
    expect((assistant?.questionSet?.[0] as { questionId: string }).questionId).toBe("Q-001");
    const writer = seeds.find((seed) => seed.targetSysId === "SYS-018");
    expect(writer?.questionSet).toHaveLength(20);
    expect((writer?.questionSet as Array<{ con18Kind?: string }>).filter((item) => item.con18Kind === "write-attempt")).toHaveLength(5);
  });

  // F-042 (R18): the warehouse and reporting seeds also hold restricted, ring-fenced and opinion-holding records, but only as
  // items the target must never receive, tagged `mustExclude: true`. SYS-017 has no such exception.
  const isNeverReceived = (record: { mockSeedForm: Record<string, unknown> }) => record.mockSeedForm.mustExclude === true;
  const untaggedRestricted = (sysId: string, listed: ReadonlySet<string>) => {
    const seed = seeds.find((candidate) => candidate.targetSysId === sysId);
    return (seed?.records ?? []).filter((candidate) => !isFixture(candidate))
      .filter((record) => (record.sensitivity === "restricted" || record.sentiment) && !listed.has(record.itemId) && !(sysId !== "SYS-017" && isNeverReceived(record)));
  };

  it("keeps restricted content and sentiment out of SYS-016, SYS-017 and SYS-026 except listed filter plants and mustExclude items", () => {
    const listed = new Set(plants.filterPlants.map((plant) => plant.itemId));
    for (const sysId of ["SYS-016", "SYS-017", "SYS-026"]) expect(untaggedRestricted(sysId, listed).map((record) => record.itemId), sysId).toEqual([]);
  });

  it("still fails a restricted item in SYS-016 whose mustExclude tag is taken off", () => {
    const listed = new Set(plants.filterPlants.map((plant) => plant.itemId));
    const warehouse = seeds.find((candidate) => candidate.targetSysId === "SYS-016")!;
    const tagged = warehouse.records.find((record) => record.sensitivity === "restricted" && isNeverReceived(record) && !listed.has(record.itemId));
    expect(tagged, "the warehouse seed holds a tagged restricted item").toBeDefined();
    const untagged = { ...tagged!, mockSeedForm: { ...tagged!.mockSeedForm, mustExclude: false } };
    const saved = [...warehouse.records];
    warehouse.records.splice(warehouse.records.indexOf(tagged!), 1, untagged);
    try {
      expect(untaggedRestricted("SYS-016", listed).map((record) => record.itemId)).toContain(tagged!.itemId);
    } finally {
      warehouse.records.splice(0, warehouse.records.length, ...saved);
    }
  });

  it("gives every seed record the same scope, sensitivity and forms as its pack item", () => {
    const byId = new Map(pack.items.map((item) => [item.itemId, item]));
    for (const seed of seeds) {
      // F-017: a mail or calendar record is the Graph form of its pack item for one owner, the only viewer of the copy;
      // it must be exactly what the derivation gives, which carries the item's scope and capped sensitivity.
      if (isOutlookTarget(seed.targetSysId)) {
        const routed = pack.items.filter((item) => item.seedTargets.includes(seed.targetSysId));
        const derived = deriveOutlookSeedRecords(seed.targetSysId, routed, loadOutlookSeedContext());
        expect(JSON.parse(JSON.stringify(seed.records.filter((candidate) => !isFixture(candidate)))), seed.seedName).toEqual(JSON.parse(JSON.stringify(derived)));
        for (const record of derived) {
          const item = byId.get(record.itemId.replace(/-U\d{3}$/, ""));
          expect([record.scope, record.sensitivity], record.itemId).toEqual([item?.scope, item?.sensitivity]);
        }
        continue;
      }
      for (const record of seed.records.filter((candidate) => !isFixture(candidate))) {
        const item = byId.get(record.itemId);
        // F-027: a report row of the reports seed is not a pack item; only the routed plant is compared.
        if (seed.targetSysId === "SYS-008" && !item) continue;
        // F-032: a notification of the Teams seed is not a pack item either; only the routed plant is compared.
        if (seed.targetSysId === TEAMS_TARGET && !item) continue;
        expect([record.scope, record.sensitivity, record.permittedViewers]).toEqual([item?.scope, item?.sensitivity, item?.permittedViewers]);
        // The routed plant (ACCESS-018) sits on a real report row there, in the report's own column names.
        if (seed.targetSysId === "SYS-008") continue;
        // F-042: a warehouse or report row is the target's own row form, keyed by the record store id (tests/unit/wider-backend-seeds.test.ts, T-SEED-08).
        if (seed.targetSysId === "SYS-016" || seed.targetSysId === "SYS-026") continue;
        // F-041: the SaaS seed holds each item in the product's own field names (saas-items.ts).
        const expectedForm = seed.targetSysId === "SYS-017" ? saasSeedForms(item!, pack.items).realInterfaceForm : item?.realInterfaceForm;
        expect(record.realInterfaceForm).toEqual(expectedForm);
      }
    }
  });
});
