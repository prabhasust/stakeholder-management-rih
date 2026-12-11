// T-CTR-00: the F-037 contract files parse before any other work (FR-019, FR-022, SIM-CON-03, SIM-MCK-01).
// Both mock contracts load through F-002's loader; the seed and settings schemas compile; the seed schema accepts one
// good record of each kind and each fault fixture and refuses each with one added field (a closed form, FR-025).
// These files were approved at G3, so the test passes when written: the added-field cases are its proof.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";

const CONTRACTS = "specs/037-public-feeds-and-consultation/contracts";
const FEEDS_CONTRACT = `${CONTRACTS}/public-feeds-mock.openapi.yaml`;
const PORTAL_CONTRACT = `${CONTRACTS}/consultation-portal-mock.openapi.yaml`;
const SEED_SCHEMA_PATH = `${CONTRACTS}/public-sources-seed.schema.json`;
const SETTINGS_SCHEMA_PATH = `${CONTRACTS}/public-sources-settings.schema.json`;

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
}

function compile(path: string): ReturnType<Ajv2020["compile"]> {
  return new Ajv2020({ strict: false, allErrors: true }).compile(readJson(path));
}

const MARKING = "SIMULATED DATA";
const FOOTER = "SIMULATED DATA – NOT A REAL COMMUNICATION";

const directoryReal = {
  itemId: "PACK-ITEM-710001", personName: "Test Person", workEmail: "test.person@gov-sim.example",
  organisationName: "Test Directorate", branch: "Policy Branch", positionTitle: "Director", acting: false,
  changeKind: "new_arrival", simulatedMarking: MARKING,
};
const directoryMock = { ...directoryReal, personId: "GOV-001", feedMode: "normal", servedFrom: "seed" };
const policyForm = { itemId: "PACK-ITEM-720001", title: "Test policy", organisationName: "Test Directorate", link: "https://gov-sim.example/p", simulatedMarking: MARKING };
const consultationReal = {
  itemId: "PACK-ITEM-730001", title: "Test consultation", organisationName: "Test Directorate", closesOffsetDays: 21,
  questions: ["One question?"], paper: { link: "https://gov-sim.example/c.pdf", title: "Paper", fileType: "application/pdf" },
  paperFooter: FOOTER, simulatedMarking: MARKING,
};
const consultationMock = { ...consultationReal, servedFrom: "seed" };
const submissionReal = { consultationItemId: "PACK-ITEM-730001", text: FOOTER };
const submissionMock = {
  consultationItemId: "PACK-ITEM-730001", consultationTitle: "Test consultation", text: FOOTER,
  lodgedByPersonaId: "user-1", servedFrom: "seed", receiptId: "RCPT-ABCD1234", status: "received",
};
const malformedMock = { faultFixtureId: "FAULT-SYS-013-MALFORMED", fault: "malformed", payload: "{\"items\": [" };

interface GoodRecord { itemId: string; realInterfaceForm: object; mockSeedForm: object; viewer: string }

const GOOD_RECORDS: GoodRecord[] = [
  { itemId: "PACK-ITEM-710001", realInterfaceForm: directoryReal, mockSeedForm: directoryMock, viewer: "MOCK-FEEDS-SERVICE-PERSONA" },
  { itemId: "PACK-ITEM-720001", realInterfaceForm: policyForm, mockSeedForm: policyForm, viewer: "MOCK-FEEDS-SERVICE-PERSONA" },
  { itemId: "PACK-ITEM-730001", realInterfaceForm: consultationReal, mockSeedForm: consultationMock, viewer: "MOCK-FEEDS-SERVICE-PERSONA" },
  { itemId: "PACK-ITEM-740001", realInterfaceForm: submissionReal, mockSeedForm: submissionMock, viewer: "MOCK-PORTAL-SERVICE-PERSONA" },
  {
    itemId: "FAULT-SYS-013-DUPLICATE", realInterfaceForm: directoryReal, viewer: "MOCK-FEEDS-SERVICE-PERSONA",
    mockSeedForm: { ...directoryMock, faultFixtureId: "FAULT-SYS-013-DUPLICATE", fault: "duplicate", duplicateOf: "PACK-ITEM-710001", duplicateOfPolicy: "PACK-ITEM-730001" },
  },
  {
    itemId: "FAULT-SYS-023-DUPLICATE", realInterfaceForm: submissionReal, viewer: "MOCK-PORTAL-SERVICE-PERSONA",
    mockSeedForm: { ...submissionMock, faultFixtureId: "FAULT-SYS-023-DUPLICATE", fault: "duplicate", duplicateOf: "PACK-ITEM-740001" },
  },
  { itemId: "FAULT-SYS-013-MALFORMED", realInterfaceForm: {}, mockSeedForm: malformedMock, viewer: "MOCK-FEEDS-SERVICE-PERSONA" },
  { itemId: "FAULT-SYS-023-MALFORMED", realInterfaceForm: {}, mockSeedForm: { ...malformedMock, faultFixtureId: "FAULT-SYS-023-MALFORMED" }, viewer: "MOCK-PORTAL-SERVICE-PERSONA" },
];

function recordOf(good: GoodRecord): Record<string, unknown> {
  return {
    itemId: good.itemId, dateOffset: -5, rebasingRuleId: "rebasing-t", scope: "network", sensitivity: "general",
    responsiblePersonId: "user-1", permittedViewers: [good.viewer], simulatedMarking: true, sentiment: null,
    realInterfaceForm: good.realInterfaceForm, mockSeedForm: good.mockSeedForm,
  };
}

/** A seed holding the one record, plus a second so `minItems: 2` is met; both are of the same kind. */
function seedOf(record: Record<string, unknown>): Record<string, unknown> {
  const isPortal = (record.itemId as string).match(/^(PACK-ITEM-74|FAULT-SYS-023)/) !== null;
  return {
    marker: MARKING, packId: "srih-local-pack", packVersion: "2.19.0",
    seedName: isPortal ? "sys-023" : "sys-013", targetSysId: isPortal ? "SYS-023" : "SYS-013", targetConId: isPortal ? "CON-16" : "CON-15",
    records: [record, record],
  };
}

describe("T-CTR-00 the two mock contracts (FR-019, FR-022)", () => {
  it("fr_019 loads the feeds contract with exactly its five operations", () => {
    const contract = loadOpenApiContract(FEEDS_CONTRACT);
    const operationIds = Object.values(contract.document.paths).flatMap((item) =>
      Object.values(item as Record<string, { operationId?: string }>).map((operation) => operation.operationId));

    expect(operationIds.sort()).toEqual(["getFeedsMockStatus", "listDirectoryChanges", "listOpenConsultations", "listPolicyItems", "setFeedMode"]);
  });

  it("fr_019 loads the portal contract with exactly its four operations", () => {
    const contract = loadOpenApiContract(PORTAL_CONTRACT);
    const operationIds = Object.values(contract.document.paths).flatMap((item) =>
      Object.values(item as Record<string, { operationId?: string }>).map((operation) => operation.operationId));

    expect(operationIds.sort()).toEqual(["getPortalMockStatus", "getSubmissionReceipt", "lodgeSubmission", "setSubmissionStatus"]);
  });

  it.each([FEEDS_CONTRACT, PORTAL_CONTRACT])("fr_022 compiles every schema of %s", (path) => {
    const contract = loadOpenApiContract(path);

    // validate() compiles the named schema; an unresolvable reference throws here.
    for (const name of contract.schemaNames) expect(() => contract.validate(name, {})).not.toThrow();
  });
});

describe("T-CTR-00 the seed schema (FR-025, SIM-MCK-01)", () => {
  const validateSeed = compile(SEED_SCHEMA_PATH);

  it.each(GOOD_RECORDS)("fr_025 accepts one good record of $itemId", (good) => {
    const seed = seedOf(recordOf(good));

    expect(validateSeed(seed), JSON.stringify(validateSeed.errors?.slice(0, 3))).toBe(true);
  });

  it.each(GOOD_RECORDS)("fr_025 refuses $itemId with one added field in its real interface form", (good) => {
    const record = recordOf({ ...good, realInterfaceForm: { ...good.realInterfaceForm, homePhone: "0400 000 000" } });

    expect(validateSeed(seedOf(record))).toBe(false);
  });

  it.each(GOOD_RECORDS)("fr_025 refuses $itemId with one added field in its mock seed form", (good) => {
    const record = recordOf({ ...good, mockSeedForm: { ...good.mockSeedForm, homePhone: "0400 000 000" } });

    expect(validateSeed(seedOf(record))).toBe(false);
  });

  it("fr_025 refuses a record with one added field of its own", () => {
    const record = { ...recordOf(GOOD_RECORDS[0]), homePhone: "0400 000 000" };

    expect(validateSeed(seedOf(record))).toBe(false);
  });
});

describe("T-CTR-00 the settings schema (FR-008, FR-014)", () => {
  const validateSettings = compile(SETTINGS_SCHEMA_PATH);
  const source = { sourceId: "SYS-013-feeds-mock", baseAddress: "http://127.0.0.1:3452", processingLocation: "Australia" };
  const settings = {
    settingsVersion: "1.0.0",
    connectors: { "CON-15": { mode: "simulated", approvedSources: [source] }, "CON-16": { mode: "simulated", approvedSources: [] } },
  };

  it("fr_008 accepts a good settings file", () => {
    expect(validateSettings(settings), JSON.stringify(validateSettings.errors?.slice(0, 3))).toBe(true);
  });

  it("fr_014 refuses a settings file with one added field", () => {
    expect(validateSettings({ ...settings, homePhone: "x" })).toBe(false);
  });

  it("fr_014 refuses a source with one added field", () => {
    const withExtra = { ...settings, connectors: { ...settings.connectors, "CON-15": { mode: "simulated", approvedSources: [{ ...source, addedField: "x" }] } } };

    expect(validateSettings(withExtra)).toBe(false);
  });
});
