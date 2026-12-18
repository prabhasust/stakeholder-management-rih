// T036: what each connector offers and how it maps the contract (FR-006, FR-007, FR-019; T-OPS-01, T-MAP-01, and the
// connector half of T-CTR-01, US4-2, SIM-CON-03). The wire samples are replies read from the two mocks, so the mapping
// is tried on what the mocks really send. The CON-16 cases pass from T046; the rest from T038 and T040.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPublicFeedsConnector } from "../../connectors/public-sources/index";
import {
  consultationFromWire, consultationPortalContractPath, consultationToWire, directoryChangeFromWire, directoryChangeToWire,
  policyItemFromWire, policyItemToWire, publicFeedsContractPath, submissionReceiptFromWire, submissionReceiptToWire,
  type ConsultationWire, type DirectoryChangeWire, type PolicyItemWire, type SubmissionReceiptWire,
} from "../../connectors/public-sources/mapping";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { contractPath as feedsMockContractPath } from "../../mocks/sys-013-public-feeds/description";
import { contractPath as portalMockContractPath } from "../../mocks/sys-023-consultation-portal/description";
import {
  daysFromT, FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, startPublicSources, type PublicSourcesHarness,
} from "../helpers/public-sources-harness";
import { portalFactory, SEEDED_RECEIPT_ID } from "../helpers/public-sources-connectors";

const idleCredentialSource = { getCredential: async (): Promise<string> => "unused" };
const options = { environment: "developer" as const, mode: "simulated", approvedSources: [], credentialSource: idleCredentialSource };

/** The names of every function a port object offers, its own and inherited (not Object's). */
function functionNamesOf(port: object): string[] {
  const names = new Set<string>();
  for (let level: object | null = port; level && level !== Object.prototype; level = Object.getPrototypeOf(level) as object | null) {
    for (const name of Object.getOwnPropertyNames(level)) {
      if (name !== "constructor" && typeof (port as Record<string, unknown>)[name] === "function") names.add(name);
    }
  }
  return [...names].sort();
}

describe("T-OPS-01 each port offers exactly what the ports contract lists (FR-006, FR-007)", () => {
  it("fr_007 CON-15 capabilities are the three reads, in this order, and nothing else", () => {
    expect(createPublicFeedsConnector(options).capabilities()).toEqual(["readDirectoryChanges", "readPolicyItems", "readOpenConsultations"]);
  });

  it("fr_007 CON-15 has no function but its reads, startPosition, health and capabilities", () => {
    expect(functionNamesOf(createPublicFeedsConnector(options))).toEqual(
      ["capabilities", "health", "readDirectoryChanges", "readOpenConsultations", "readPolicyItems", "startPosition"]);
  });

  it("fr_006 CON-16 capabilities are readSubmissionReceipt only, with no function to lodge, change or withdraw", async () => {
    const port = (await portalFactory())(options);
    expect(port.capabilities()).toEqual(["readSubmissionReceipt"]);
    expect(functionNamesOf(port)).toEqual(["capabilities", "health", "readSubmissionReceipt"]);
  });
});

describe("T-CTR-01 each connector reads the contract file its mock serves (FR-019, US4-2, SIM-CON-03)", () => {
  it("fr_019 CON-15 and the feeds mock name the same file, and it loads", () => {
    expect(publicFeedsContractPath).toBe(feedsMockContractPath);
    expect(loadOpenApiContract(publicFeedsContractPath).schemaNames).toContain("DirectoryChange");
  });

  it("fr_019 CON-16 and the portal mock name the same file, and it loads", () => {
    expect(consultationPortalContractPath).toBe(portalMockContractPath);
    expect(loadOpenApiContract(consultationPortalContractPath).schemaNames).toContain("SubmissionReceipt");
  });
});

describe("T-MAP-01 each contract field maps to the hub value and back with no loss (FR-019, data-model section 9)", () => {
  let harness: PublicSourcesHarness;
  beforeAll(async () => { harness = await startPublicSources(); });
  afterAll(async () => { await harness.close(); });

  /** The names under `properties` of one schema of a contract file. */
  const fieldsOf = (contractPath: string, schemaName: string): string[] => {
    const schema = loadOpenApiContract(contractPath).document.components.schemas[schemaName] as { properties: Record<string, unknown> };
    return Object.keys(schema.properties).sort();
  };

  /** The first element of the `items` of a feeds reply, as the mock sent it. */
  async function firstItemOf<Wire>(path: string): Promise<Wire> {
    const run = harness.newRun("feeds");
    const reply = await harness.call(run, "GET", path, run.token(FEEDS_SERVICE_PERSONA_ID));
    return (reply.body as { items: Wire[] }).items[0];
  }

  it("fr_019 a directory change keeps every field of the contract", async () => {
    const wire = await firstItemOf<DirectoryChangeWire>(`/directory/people?org=${encodeURIComponent("City and Environment Directorate")}&changedSince=${encodeURIComponent(daysFromT(-30).toISOString())}`);
    const change = directoryChangeFromWire(wire);
    expect(Object.keys(change).sort()).toEqual(fieldsOf(publicFeedsContractPath, "DirectoryChange"));
    expect(directoryChangeToWire(change)).toEqual(wire);
  });

  it("fr_019 a policy item keeps every field of the contract", async () => {
    const wire = await firstItemOf<PolicyItemWire>(`/policy/items?since=${encodeURIComponent(daysFromT(-60).toISOString())}`);
    const item = policyItemFromWire(wire);
    expect(Object.keys(item).sort()).toEqual(fieldsOf(publicFeedsContractPath, "PolicyItem"));
    expect(policyItemToWire(item)).toEqual(wire);
  });

  it("fr_019 a consultation keeps every field of the contract, the paper reference included", async () => {
    const wire = await firstItemOf<ConsultationWire>("/policy/consultations?status=open");
    const consultation = consultationFromWire(wire);
    expect(Object.keys(consultation).sort()).toEqual(fieldsOf(publicFeedsContractPath, "Consultation"));
    expect(Object.keys(consultation.paper).sort()).toEqual(fieldsOf(publicFeedsContractPath, "ConsultationPaperReference"));
    expect(consultationToWire(consultation)).toEqual(wire);
  });

  it("fr_019 a submission receipt keeps every field of the contract", async () => {
    const run = harness.newRun("portal");
    const reply = await harness.call(run, "GET", `/gov/submissions/${SEEDED_RECEIPT_ID}`, run.token(PORTAL_SERVICE_PERSONA_ID));
    const receipt = submissionReceiptFromWire(reply.body as SubmissionReceiptWire);
    expect(Object.keys(receipt).sort()).toEqual(fieldsOf(consultationPortalContractPath, "SubmissionReceipt"));
    expect(submissionReceiptToWire(receipt)).toEqual(reply.body);
  });

  it("fr_019 a field the contract does not declare is not carried into the hub value", () => {
    const wire = {
      itemId: "PACK-ITEM-710001", personName: "A", workEmail: "a@gov-sim.example", organisationName: "O", branch: "", positionTitle: "",
      acting: false, changeKind: "move" as const, changedAt: "2027-02-01T00:00:00.000Z", homePhone: "0400",
    };
    expect(Object.keys(directoryChangeFromWire(wire))).not.toContain("homePhone");
  });
});
