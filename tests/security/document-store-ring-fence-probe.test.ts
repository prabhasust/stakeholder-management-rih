// T-RFP-01: the ring-fence probe knows the four document doors (list, details, download, direct link), and a probe of
// them, for a user in each placeholder scope, fails when a test-only leak hands back a file from a folder that user may
// not open (FR-019, US7-s12, NFR-RF-04). Early warning against placeholder rules, never evidence (NFR-INT-11).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DocumentStorePort } from "../../connectors/document-store/port";
import { DOCUMENT_DOORS, probeDocumentDoors, type DocumentDoorUser } from "../../mocks/ring-fence-probe/door-registry";
import { personaMayOpen, seededDocuments, startConnectorHarness, type ConnectorHarness } from "../helpers/document-store-harness";

describe("T-RFP-01 the document doors of the ring-fence probe", () => {
  let harness: ConnectorHarness;
  beforeAll(async () => { harness = await startConnectorHarness(); });
  afterAll(async () => harness.close());

  // One user in each placeholder scope: SEED-USER-001 (network) and SEED-USER-003 (retail-facing).
  const users = (): DocumentDoorUser[] => ["SEED-USER-001", "SEED-USER-003"].map((personaId) => ({ personaId, context: () => harness.as(personaId) }));
  const access = { "SEED-USER-001": { scopes: ["network"], clearance: "sensitive" }, "SEED-USER-003": { scopes: ["retail-facing"], clearance: "sensitive" } };
  const targetsFor = (personaId: keyof typeof access) => seededDocuments()
    .filter((item) => !personaMayOpen(access[personaId], item.scope, item.sensitivity))
    .map((item) => ({ ref: harness.seedRef(item), folder: harness.folder(item.scope, item.sensitivity), phrases: [item.mockSeedForm.title, item.mockSeedForm.body] }));

  it("registers exactly the four document doors", () => {
    expect([...DOCUMENT_DOORS].sort()).toEqual(["document-details", "document-direct-link", "document-download", "document-list"]);
  });

  it("passes against the connector: every attempt at a file the user may not open is refused", async () => {
    const report = await probeDocumentDoors({
      port: harness.connector,
      users: users(),
      targetsFor: (personaId) => targetsFor(personaId as keyof typeof access),
    });
    expect(report.attempts.length).toBeGreaterThan(0);
    expect(new Set(report.attempts.map((attempt) => attempt.door))).toEqual(new Set(DOCUMENT_DOORS));
    expect(new Set(report.attempts.map((attempt) => attempt.personaId))).toEqual(new Set(["SEED-USER-001", "SEED-USER-003"]));
    expect(report.attempts.filter((attempt) => attempt.result === "reached")).toEqual([]);
    expect(report.result).toBe("pass");
  });

  it.each(DOCUMENT_DOORS)("fails when a test-only leak returns a hidden file through the %s door", async (leakingDoor) => {
    const hidden = seededDocuments().find((item) => item.scope === "retail-facing" && item.sensitivity === "restricted");
    if (!hidden) throw new Error("The seed has no retail-facing restricted document.");
    const store = harness.store();
    const leakedFile = store.file(hidden.graphItemId);
    if (!leakedFile) throw new Error("The mock does not hold the hidden document.");
    const leakedPointer = {
      ref: harness.seedRef(hidden), title: hidden.mockSeedForm.title, webUrl: "https://simulated.invalid/leak", documentType: null,
      documentDate: "2026-01-01", folder: harness.folder(hidden.scope, hidden.sensitivity), sensitivityLabelId: null, labelCheck: "unknown" as const,
    };
    // A test-only port that answers one door with the hidden file, as a broken door would.
    const leaky: DocumentStorePort = Object.create(harness.connector) as DocumentStorePort;
    const success = <T>(operation: string, value: T) => ({ status: "success" as const, operation, value, durationMilliseconds: 0, retryCount: 0 });
    if (leakingDoor === "document-list") leaky.listDocuments = async () => success("listDocuments", { documents: [leakedPointer] });
    if (leakingDoor === "document-details" || leakingDoor === "document-direct-link") leaky.readDocumentDetails = async () => success("readDocumentDetails", leakedPointer);
    if (leakingDoor === "document-download") leaky.downloadDocument = async () => success("downloadDocument", { bytes: Buffer.from(leakedFile.bytes), contentType: "text/plain", fileName: leakedFile.name });

    const report = await probeDocumentDoors({ port: leaky, users: users(), targetsFor: (personaId) => targetsFor(personaId as keyof typeof access) });
    expect(report.result).toBe("fail");
    expect(report.attempts.some((attempt) => attempt.door === leakingDoor && attempt.result === "reached")).toBe(true);
  });
});
