// F-003 pack validation entry point for FR-004, FR-006 and FR-010, with the F-008 additions checks (FR-036, FR-037).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { mockSeedFileNames } from "./seed-files";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import type { ConnectorAnswerKeyEntry, FaultFixture, PackAdditions } from "./pack-additions-types";
import { reconcileCatalogueSeeds } from "./reconcile-seeds";
import { validatePackSafety } from "./validate-safety";
import type { SyntheticDataPack } from "./types";
import { auditEventCountFor } from "./audit-items";
import { HELD_AT_REVIEWED_VERSION } from "./held-seeds";

const ADDITIONS_SCHEMA_PATH = "specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json";
const SECURITY_MONITORING_CONTRACT_PATH = "specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml";
// The schema points at the contract by a relative address, so the contract is registered under the address it resolves to.
const SECURITY_MONITORING_CONTRACT_ADDRESS = "https://srih.invalid/contracts/f008/security-monitoring-mock.openapi.yaml";
const ADDITION_ITEM_PREFIXES = /^(AUDIT|DOC-LABEL|SEC-IN|ELEV-IN)-/;

const EXPECTED_STAFF_ACCOUNTS = 8;
const EXPECTED_SUPPORT_ADMINS_WITHOUT_SCOPE = 2;
const GENERATION_PLAN_PATH = "data/synthetic/config/local-generation-plan.json";
const SYS_010_CONNECTOR_ID = "CON-12";
const EXPECTED_FIXTURES_PER_MOCK = 2;
const MOCKS = ["sys-010", "sys-011", "sys-012"] as const;

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

/** Puts the F-008 additions back together from the files the generator wrote (the shape of pack-additions.schema.json). */
export function readPackAdditions(packDirectory: string): PackAdditions {
  const packSide = readJson<Pick<PackAdditions, "packId" | "packVersion" | "staffAccounts" | "auditEventItems" | "documentLabelItems">>(
    join(packDirectory, "pack-additions.json"),
  );
  const securityFile = readJson<Pick<PackAdditions, "securityEventInputs">>("data/synthetic/inputs/sys-011-events.json");
  const requestFile = readJson<Pick<PackAdditions, "elevationScenarioInputs">>("data/synthetic/inputs/sys-012-requests.json");
  const answerKey = readJson<Array<{ itemId: string }>>("data/synthetic/answer-key/answer-key.json");
  return {
    ...packSide,
    securityEventInputs: securityFile.securityEventInputs,
    elevationScenarioInputs: requestFile.elevationScenarioInputs,
    faultFixtures: readJson<FaultFixture[]>("data/synthetic/answer-key/faults.json"),
    answerKeyEntries: answerKey.filter((entry) => ADDITION_ITEM_PREFIXES.test(entry.itemId)) as ConnectorAnswerKeyEntry[],
  };
}

function schemaProblems(additions: PackAdditions): string[] {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  ajv.addSchema(parse(readFileSync(SECURITY_MONITORING_CONTRACT_PATH, "utf8")), SECURITY_MONITORING_CONTRACT_ADDRESS);
  const validate = ajv.compile(readJson<object>(ADDITIONS_SCHEMA_PATH));
  if (validate(additions)) return [];
  return (validate.errors ?? []).slice(0, 5).map((error) => `pack additions schema: ${error.instancePath} ${error.message}`);
}

function countProblems(additions: PackAdditions): string[] {
  const problems: string[] = [];
  const expectCount = (found: number, expected: number, what: string): void => {
    if (found !== expected) problems.push(`expected ${expected} ${what}, found ${found}`);
  };
  // One label for each routed document, and the audit events follow from the document count (research R-14 rule).
  expectCount(additions.auditEventItems.length, auditEventCountFor(additions.documentLabelItems.length), `audit events for ${additions.documentLabelItems.length} routed documents`);
  expectCount(additions.staffAccounts.length, EXPECTED_STAFF_ACCOUNTS, "staff accounts");
  const supportAdminsWithoutScope = additions.staffAccounts.filter(
    (account) => account.persona === "support_admin" && account.scope === "none",
  );
  expectCount(supportAdminsWithoutScope.length, EXPECTED_SUPPORT_ADMINS_WITHOUT_SCOPE, "UST support administrators with no scope");
  // The access plants are pack items placed by the F-048 rule, not part of the additions: `validatePack` checks them.
  const plantsInAdditions = [...additions.auditEventItems, ...additions.documentLabelItems].filter((item) => item.accessPlant);
  expectCount(plantsInAdditions.length, 0, "access plants among the ordinary audit events and labels");
  for (const mock of MOCKS) {
    const fixtures = additions.faultFixtures.filter((fixture) => fixture.mock === mock);
    expectCount(fixtures.length, EXPECTED_FIXTURES_PER_MOCK, `fault fixtures for ${mock}`);
  }
  return problems;
}

function markingProblems(additions: PackAdditions): string[] {
  const marked = [...additions.staffAccounts, ...additions.auditEventItems, ...additions.documentLabelItems];
  const unmarked = marked.filter((item) => item.simulatedMarking !== true);
  return unmarked.length > 0 ? [`${unmarked.length} added items are not marked as simulated data`] : [];
}

/** Checks the F-008 additions: counts, simulated markings, the safety rules and the pack-additions schema. */
export function validatePackAdditions(additions: PackAdditions): string[] {
  const safety = validatePackSafety({ items: [...additions.auditEventItems, ...additions.documentLabelItems] });
  return [
    ...countProblems(additions),
    ...markingProblems(additions),
    ...safety.reasons,
    ...schemaProblems(additions),
  ];
}

/**
 * The SYS-010 seed holds the access plants the pack's generation plan names for CON-12, no more and no fewer
 * (SIM-MCK-15; the F-005 pack rule, convergence feedback 1 decision 7).
 */
function sys010PlantProblems(pack: SyntheticDataPack): string[] {
  const plan = readJson<{ accessPlantSpread: Record<string, number> }>(GENERATION_PLAN_PATH);
  const planned = plan.accessPlantSpread[SYS_010_CONNECTOR_ID] ?? 0;
  const found = pack.items.filter((item) => item.plant?.plantKind === "access" && item.seedTargets.includes("SYS-010")).length;
  return found === planned ? [] : [`expected ${planned} access plants for SYS-010, found ${found}`];
}

const CHANGE_RECORDS_PATH = "data/synthetic/seeds/sys-001-changes.json";
const CHANGE_RECORDS_SCHEMA = "specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json";

/** F-009: the change records match their contract and the pack's version (FR-019, FR-024). */
function changeRecordsProblems(packVersion: string): string[] {
  if (!existsSync(CHANGE_RECORDS_PATH)) return ["missing change records: sys-001-changes.json"];
  const records = readJson<{ packVersion?: string }>(CHANGE_RECORDS_PATH);
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
  addFormats(ajv);
  if (!ajv.compile(readJson<object>(CHANGE_RECORDS_SCHEMA))(records)) return ["change records do not match their contract"];
  // The change records are held at their reviewed generation (held-seeds.ts).
  const expected = HELD_AT_REVIEWED_VERSION["sys-001-changes"] ?? packVersion;
  return records.packVersion === expected ? [] : [`change records are at ${records.packVersion}, held at ${expected}`];
}

/** Validates a generated pack and catalogue reconciliation. */
export function validatePack(packPath: string, cataloguePath: string): { isValid: boolean; reasons: string[] } {
  if (!existsSync(packPath)) return { isValid: false, reasons: ["pack path is missing"] };
  const pack = JSON.parse(readFileSync(packPath, "utf8")) as SyntheticDataPack;
  const safety = validatePackSafety(pack);
  // The catalogue targets' mock seeds only. F-009's change records sit beside them but are the identity mock's run-time
  // input, not a seed of their own target, so they are checked against their own contract below.
  const seedPaths = existsSync("data/synthetic/seeds")
    ? mockSeedFileNames("data/synthetic/seeds").map((name) => `data/synthetic/seeds/${name}`)
    : [];
  const reconciliation = reconcileCatalogueSeeds(cataloguePath, seedPaths);
  const reasons = [...safety.reasons, ...sys010PlantProblems(pack), ...changeRecordsProblems(pack.packVersion)];
  if (!reconciliation.isReconciled) reasons.push(`missing seeds: ${reconciliation.missingTargets.join(", ")}`);
  if (reconciliation.mismatchedTargets.length > 0) {
    reasons.push(`mismatched seeds: ${reconciliation.mismatchedTargets.join(", ")}`);
  }
  if (pack.review.status !== "pending" && pack.review.status !== "approved") reasons.push("invalid pack review status");
  const additionsFolder = packPath.slice(0, packPath.lastIndexOf("/"));
  if (existsSync(join(additionsFolder, "pack-additions.json"))) {
    reasons.push(...validatePackAdditions(readPackAdditions(additionsFolder)));
  } else {
    reasons.push("pack additions are missing");
  }
  return { isValid: reasons.length === 0, reasons };
}

const args = process.argv.slice(2);
if (process.argv[1]?.endsWith("validate-pack.ts")) {
  const packFile = `${args[args.indexOf("--pack") + 1]}/pack.json`;
  const cataloguePath = args[args.indexOf("--catalogue") + 1];
  const result = validatePack(packFile, cataloguePath);
  if (!result.isValid) {
    process.stderr.write(`Pack validation failed: ${result.reasons.join("; ")}\n`);
    process.exit(1);
  }
  process.stdout.write("Pack validation passed; showcase remains pending\n");
}
