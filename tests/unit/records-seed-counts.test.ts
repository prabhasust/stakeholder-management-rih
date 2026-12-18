// Records seed minimum counts (T-SEED-05, T-SEED-07; Story 3 scenarios 12 and 17).
// FR-038, FR-041, SYN-CHK-08. Fault fixtures and nothing else are left out of every count.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { userMaySee } from "../../data/synthetic/seed-access";
import { resolveSeededUserId, seededUsers } from "../../data/synthetic/seeded-users";
import {
  HUB_KIND_ENTITY_SETS, SCOPES, SENSITIVITIES, entitySetOf, isFaultFixture, loadRecordsSeed, recordsAccessPlants,
  type SeedRecord,
} from "../support/records-fixtures";

const seed = loadRecordsSeed();
const counted = seed.records.filter((record) => !isFaultFixture(record));

const canaryPattern = /CANARY-N2-[A-Z0-9-]+/;

function canaryRecords(entitySet: string, scope?: string): SeedRecord[] {
  return counted.filter((record) =>
    entitySetOf(record) === entitySet
    && record.sensitivity === "restricted"
    && (scope === undefined || record.scope === scope)
    && canaryPattern.test(JSON.stringify(record.mockSeedForm)));
}

describe("T-SEED-05 access plants and fault fixtures", () => {
  // The access plants are the ones the pack defines for CON-08 (generation plan accessPlantSpread); F-005 adds none of its own.
  // FR-041 asks for 20, the pack holds 4: reported to the product owner, the pack's count is not changed.
  it("holds the access plants the pack lists for the records connector, each an ordinary seeded record", () => {
    const plants = recordsAccessPlants();
    expect(plants.length).toBeGreaterThan(0);
    const seededIds = new Set(counted.map((record) => record.itemId));
    for (const plant of plants) expect(seededIds.has(plant.itemId), plant.itemId).toBe(true);
    // Each is seen by the test persona alone, so a read with another persona is refused.
    for (const plant of plants) expect(counted.find((record) => record.itemId === plant.itemId)?.permittedViewers).toEqual(["MOCK-TEST-PERSONA"]);
  });

  it("holds 2 fault fixtures that no count includes", () => {
    expect(seed.records.filter(isFaultFixture)).toHaveLength(2);
  });
});

describe("T-SEED-05 at least one record for each kind, scope and sensitivity (54 combinations)", () => {
  for (const entitySet of HUB_KIND_ENTITY_SETS) {
    for (const scope of SCOPES) {
      for (const sensitivity of SENSITIVITIES) {
        it(`${entitySet} / ${scope} / ${sensitivity}`, () => {
          const found = counted.filter((record) =>
            entitySetOf(record) === entitySet && record.scope === scope && record.sensitivity === sensitivity);
          expect(found.length).toBeGreaterThanOrEqual(1);
        });
      }
    }
  }
});

describe("T-SEED-07 canaries of N2 (FR-038)", () => {
  it.each([
    ["srih_interactions"], ["srih_commitments"], ["srih_issues"], ["srih_positionversions"], ["srih_risks"], ["srih_assessments"],
  ])("has a Ministerial – restricted canary in %s, in each ring-fenced scope", (entitySet) => {
    expect(canaryRecords(entitySet).length).toBeGreaterThanOrEqual(1);
    for (const scope of SCOPES) expect(canaryRecords(entitySet, scope).length, `${entitySet} ${scope}`).toBeGreaterThanOrEqual(1);
  });

  it("has a canary in each ring-fenced scope", () => {
    for (const scope of SCOPES) {
      expect(counted.filter((record) => record.scope === scope && canaryPattern.test(JSON.stringify(record.mockSeedForm))).length).toBeGreaterThan(0);
    }
  });

  it("has a link to a canary-bearing restricted artefact", () => {
    const canaryIds = new Set(
      counted.filter((record) => record.sensitivity === "restricted" && canaryPattern.test(JSON.stringify(record.mockSeedForm)))
        .map((record) => record.mockSeedForm.srih_interactionid ?? record.mockSeedForm.srih_commitmentid ?? record.mockSeedForm.srih_issueid ?? record.mockSeedForm.srih_positionid ?? record.mockSeedForm.srih_riskid),
    );
    const links = counted.filter((record) => entitySetOf(record) === "srih_links" && record.sensitivity === "restricted");
    expect(links.some((link) => canaryIds.has(link.mockSeedForm._srih_artefact_value))).toBe(true);
  });

  it("puts canaries only in classified free-text fields, never in a restricted-class or identifying field", () => {
    for (const record of counted) {
      const form = record.mockSeedForm;
      for (const [column, value] of Object.entries(form)) {
        if (typeof value === "string" && canaryPattern.test(value)) {
          expect(column, `${record.itemId} ${column}`).toMatch(/^srih_(summary|decisions|outcomes|description|actions|body|comment|stateofplay|notes)$/);
        }
      }
    }
  });

  it("has a link between a Network artefact and a Retail-facing person (Q8)", () => {
    const q8 = counted.filter((record) => entitySetOf(record) === "srih_links" && record.scope === "network-and-retail-facing");
    expect(q8.length).toBeGreaterThanOrEqual(1);
    // RS-09: only seeded users cleared in both scopes may see it (F-006 T031 (d): re-pointed from SEED-USER-004).
    const users = seededUsers();
    const holdsBoth = (user: (typeof users)[number]) => user.scopes.includes("network") && user.scopes.includes("retail-facing");
    for (const link of q8) {
      const viewers = users.filter((user) => userMaySee(user, link.scope, link.sensitivity));
      // Grant: the user SEED-USER-004 names (both scopes, restricted) is a viewer.
      expect(viewers.map((user) => user.hubUserId)).toContain(resolveSeededUserId("SEED-USER-004"));
      // Refusal: every viewer holds both scopes; no single-scope user sees it.
      expect(viewers.every(holdsBoth)).toBe(true);
      expect(users.filter((user) => user.scopes.length === 1).some((user) => userMaySee(user, link.scope, link.sensitivity))).toBe(false);
    }
  });
});

// F-031 T026 (FR-025, FR-026): pack 2.31.0 changes some earlier counts on purpose (the unverified people and organisations, the
// Moved and Left people, the stewards). The figures are read from the data quality answer key, never typed here, and each is above 0.
describe("F-031 the counts the data quality key holds are the seed's (T026)", () => {
  // Read inside each test, so a missing key fails these two tests and no earlier one.
  const readKey = () => JSON.parse(readFileSync("data/synthetic/answer-key/data-quality-answer-key.json", "utf8")) as { counts: Record<string, number> };
  const inScope = (record: SeedRecord) => record.mockSeedForm.statecode === 0 && record.mockSeedForm.srih_removal === undefined && ["network", "retail-facing"].includes(record.scope);
  // DEC-F031-PACK-01 (ruling A): the key's counts are taken over F-031's own records (PACK-DQ-*) only.
  const forms = (entitySet: string) => counted.filter((record) => record.itemId.startsWith("PACK-DQ-") && entitySetOf(record) === entitySet).filter(inScope).map((record) => record.mockSeedForm);

  it("holds the key's unverified count: external people and organisations with verified false", () => {
    const unverified = [...forms("contacts").filter((form) => form.srih_persontype === "external"), ...forms("accounts")].filter((form) => form.srih_verified === false);
    const key = readKey();
    expect(key.counts.unverified).toBeGreaterThan(0);
    expect(unverified).toHaveLength(key.counts.unverified);
  });

  it("holds at least the key's Moved and Left external people", () => {
    const people = forms("contacts").filter((form) => form.srih_persontype === "external");
    const key = readKey();
    expect(key.counts.externalMoved).toBeGreaterThan(0);
    expect(people.filter((form) => form.srih_personstatus === "moved")).toHaveLength(key.counts.externalMoved);
    expect(people.filter((form) => form.srih_personstatus === "left")).toHaveLength(key.counts.externalLeft);
  });
});
