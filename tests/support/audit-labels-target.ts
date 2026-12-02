// What the conformance tests need to run CON-12 against the audit and labels mock (T096): how to mount the mock, build the
// connector, make one sample call, and read the mock's state. The sample reads the audit events and applies one label for
// the signed-in user, so a failure in either part shows. Expected ids come from the seed, never from a fixed number.
import { readFileSync } from "node:fs";
import { AuditLabelsConnector } from "../../connectors/audit-labels";
import { mountAuditLabelsMock } from "../../mocks/sys-010-audit-labels";
import { loadLabelSettings } from "../../packages/security-domain/src/labels/label-mapping";
import type { ConformanceConnector, ConformanceConnectorOptions, SampleOptions, TargetHooks } from "./conformance-targets";

const SAMPLE_PERSONA = "MOCK-TEST-PERSONA";
const DAY = 24 * 60 * 60 * 1000;
/** The label the sample applies: the highest level, so no justification is ever needed. */
const SAMPLE_LABEL = "placeholder-label-restricted";

interface SeedRecord {
  kind?: string;
  itemId: string;
  permittedViewers: string[];
  mockSeedForm: Record<string, unknown>;
}
const seedRecords = (JSON.parse(readFileSync("data/synthetic/seeds/sys-010.json", "utf8")) as { records: SeedRecord[] }).records;
const settings = loadLabelSettings(JSON.parse(readFileSync("infra/profiles/proposed/label-settings.simulation.json", "utf8")));

/** The audit record ids the sample persona may see: what one read of the audit log should give. */
const expectedAuditIds = seedRecords
  .filter((record) => record.kind === "audit-event" && !record.itemId.startsWith("FAULT-") && record.permittedViewers.includes(SAMPLE_PERSONA))
  .map((record) => record.mockSeedForm.id as string);
const sampleLabelRow = seedRecords.find((record) => record.kind === "document-labels");
if (!sampleLabelRow) throw new Error("The SYS-010 seed holds no document labels");
const SAMPLE_DOCUMENT = { driveId: sampleLabelRow.mockSeedForm.driveId as string, itemId: sampleLabelRow.mockSeedForm.itemId as string };

/** Reads from the mock's own routes with the run's credential. */
async function readFromMock(run: { runAddress: string; bearer: string }, path: string, method = "GET", kind?: string): Promise<unknown> {
  const headers: Record<string, string> = { authorization: `Bearer ${run.bearer}` };
  if (kind) headers["x-mock-token-kind"] = kind;
  const response = await fetch(`${run.runAddress}${path}`, { method, headers });
  if (response.status !== 200) throw new Error(`The audit and labels mock answered ${response.status} for ${path}`);
  return response.json();
}

function connectorFor(options: ConformanceConnectorOptions): ConformanceConnector {
  const connector = new AuditLabelsConnector({
    address: options.address,
    bearer: options.bearer,
    environment: options.environment,
    mode: options.mode,
    limits: options.limits,
    clock: options.clock,
    labels: settings,
  });

  return {
    health: () => connector.health(),
    capabilities: () => connector.capabilities(),
    diagnostics: () => connector.diagnostics(),
    async exerciseSample(sample: SampleOptions = {}) {
      const now = Date.now();
      const records = await connector.readAuditEvents(
        { start: new Date(now - DAY).toISOString(), end: new Date(now + DAY).toISOString() },
        { requestIdentifier: sample.requestIdentifier },
      );
      // Fields a caller tries to add: the connector must drop them before anything is sent.
      const change = { sensitivityLabelId: SAMPLE_LABEL, ...sample.extraFields };
      // In a simulated run the user's token and the service's key are the same run credential: the run's persona is the user.
      await connector.applyLabels(SAMPLE_DOCUMENT, change, { userToken: options.bearer }, { requestIdentifier: sample.requestIdentifier });
      return { sentItemIds: expectedAuditIds, takenItemIds: records.map((record) => record.id) };
    },
  };
}

export const auditLabelsHooks: TargetHooks = {
  mountMock: (router, runs) => mountAuditLabelsMock(router, runs),
  createConnector: connectorFor,
  async readMockState(run) {
    return {
      status: await readFromMock(run, "/m365/status"),
      labels: await readFromMock(run, `/m365/v1.0/drives/${SAMPLE_DOCUMENT.driveId}/items/${SAMPLE_DOCUMENT.itemId}/extractSensitivityLabels`, "POST", "delegated"),
      receivedFields: await readFromMock(run, "/m365/received-fields"),
    };
  },
};
