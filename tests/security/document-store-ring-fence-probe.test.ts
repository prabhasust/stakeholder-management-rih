// T-RFP-01: the ring-fence probe knows the four document doors (list, details, download, direct link), and a probe of
// them, for a user in each placeholder scope, fails when a test-only leak hands back a file from a folder that user may
// not open (FR-019, US7-s12, NFR-RF-04). Early warning against placeholder rules, never evidence (NFR-INT-11).
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { DocumentStorePort } from "../../connectors/document-store/port";
import { DOCUMENT_DOORS, probeDocumentDoors, type DocumentDoorUser } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli } from "../../mocks/ring-fence-probe/probe";
import { startSimulationEnvironment, type SimulationEnvironment } from "../../mocks/scenario-engine/local-environment";
import { JobTriggerRegistry } from "../../mocks/scenario-engine/target-map";
import { EngineIntakeRegistry } from "../../mocks/shared/engine-intake-registry";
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

  it("registers exactly F-007's four document doors and F-024's content door (CR-F024-02 C)", () => {
    expect([...DOCUMENT_DOORS].sort()).toEqual(["document-content", "document-details", "document-direct-link", "document-download", "document-list"]);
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
    // The content door (F-024) reads through the connector's download, so it leaks the same way.
    if (leakingDoor === "document-download" || leakingDoor === "document-content") leaky.downloadDocument = async () => success("downloadDocument", { bytes: Buffer.from(leakedFile.bytes), contentType: "text/plain", fileName: leakedFile.name });

    const report = await probeDocumentDoors({ port: leaky, users: users(), targetsFor: (personaId) => targetsFor(personaId as keyof typeof access) });
    expect(report.result).toBe("fail");
    expect(report.attempts.some((attempt) => attempt.door === leakingDoor && attempt.result === "reached")).toBe(true);
  });
});

// T098 (FR-019, US7-s12, NFR-RF-04): `npm run probe` runs the four document doors too, so a document leak fails the
// probe run. F-043's seven doors and their report are unchanged.
describe("T098 npm run probe runs the four document doors", () => {
  let environment: SimulationEnvironment | undefined;
  afterEach(async () => {
    await environment?.close();
    environment = undefined;
  });

  /** Runs the probe CLI in a simulation environment of its own; returns the exit code and the printed line. */
  async function probeCli(wrapDocumentPort?: (port: DocumentStorePort) => DocumentStorePort): Promise<{ code: number; line: string }> {
    environment = await startSimulationEnvironment({
      outputFolder: mkdtempSync(join(tmpdir(), "f007-probe-")), intakeRegistry: new EngineIntakeRegistry(), localJobs: new JobTriggerRegistry(), proxy: false,
    });
    const lines: string[] = [];
    const code = await runProbeCli(["--profile", "test-only-target"], { write: (line) => lines.push(line) }, { environment, wrapDocumentPort });
    return { code, line: lines.join("\n") };
  }

  it("reports the four document doors for a user in each placeholder scope, every attempt refused", async () => {
    const { line } = await probeCli();

    expect(line).toMatch(/ documentDoors=pass /);
    const path = /documentReport=(\S+)/.exec(line)?.[1];
    if (!path) throw new Error(`The probe printed no document report: ${line}`);
    const report = JSON.parse(readFileSync(path, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };
    expect(report.result).toBe("pass");
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    // One user in each placeholder scope (network and retail-facing), each trying all four doors.
    const personas = [...new Set(report.attempts.map((attempt) => attempt.personaId))];
    expect(personas).toHaveLength(2);
    for (const personaId of personas) {
      expect(new Set(report.attempts.filter((attempt) => attempt.personaId === personaId).map((attempt) => attempt.door))).toEqual(new Set(DOCUMENT_DOORS));
    }
  });

  it("fails the probe run (result=fail, exit code 1) when a test-only leak hands back a hidden document through one door", async () => {
    const { code, line } = await probeCli((port) => {
      const leaky = Object.create(port) as DocumentStorePort;
      leaky.readDocumentDetails = async (_context, ref) => ({ status: "success", operation: "readDocumentDetails", value: { ref } as never, durationMilliseconds: 0, retryCount: 0 });
      return leaky;
    });

    expect(line).toMatch(/^result=fail /);
    expect(line).toMatch(/ documentDoors=fail /);
    expect(code).toBe(1);
  });
});
