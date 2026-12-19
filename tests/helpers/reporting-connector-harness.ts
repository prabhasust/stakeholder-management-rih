// F-042: how a test builds CON-26 over the reporting mock, the way wider-backend-harness.ts builds CON-24. The test-only approved
// list and location are passed as `catalogueRecordForTest` (T-BLK-03: this file is under tests/).
import { randomUUID } from "node:crypto";
import { createReportingConnector, type ReportingConnector } from "../../connectors/reporting-tool";
import type { PushInput } from "../../connectors/reporting-tool/port";
import type { ExportableRecord, TargetRecord } from "../../connectors/shared/wider-backend";
import type { WiderGuardOptions } from "../../connectors/shared/wider-guard";
import { OPEN_RULES, TEST_CATALOGUE, type Captured } from "./wider-backend-harness";
import type { SeedRecordInput, StartedReportingMock } from "./wider-mock-harness";

export function reportingConnectorFor(m: StartedReportingMock, options: { catalogue?: TargetRecord; variables?: Record<string, string>; guard?: WiderGuardOptions } = {}): { connector: ReportingConnector; captured: Captured } {
  const captured: Captured = { diagnostics: [], dropped: [] };
  const connector = createReportingConnector({
    guard: options.guard,
    variables: { CON26_MODE: "simulated", CON26_ADDRESS: m.target.url, ...options.variables },
    trustedCertificatePem: m.target.certificatePem,
    mockRunCredential: m.target.runCredential,
    catalogueRecordForTest: options.catalogue ?? TEST_CATALOGUE,
    onDiagnostic: (diagnostic) => captured.diagnostics.push(diagnostic),
    onDroppedField: (entry) => captured.dropped.push(entry),
  });
  return { connector, captured };
}

/** The record a gateway would give the connector for one reporting seed item: its real-interface form, as a stored record. */
export function reportRecordOf(item: SeedRecordInput): ExportableRecord {
  const form = item.realInterfaceForm;
  const hub = item.mockSeedForm.hubRecord as { fields: Record<string, unknown> } | undefined;
  return {
    table: form.sourceTable,
    record: { id: form.rowId, scope: form.scope, sensitivity: form.sensitivity, ...form.fields, ...(hub?.fields ?? {}), ...(item.sentiment ? { sentiment: item.sentiment } : {}) },
  };
}

/** A push input that always lets the send go ahead; `sent` holds what the connector passed to `beforeSend`. */
export function pushInput(records: ExportableRecord[], overrides: Partial<PushInput> = {}) {
  const sent: Array<{ sourceTable: string; rowId: string }> = [];
  const input: PushInput = {
    datasetId: "DS-EXEC-001", pushId: `PUSH-${randomUUID().slice(0, 8)}`, records, rules: OPEN_RULES,
    beforeSend: async (rows) => { sent.push(...rows); return true; },
    ...overrides,
  };
  return { sent, input };
}
