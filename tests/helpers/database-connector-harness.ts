// F-042: how a test builds CON-25 over the database mock, the way wider-backend-harness.ts builds CON-24. The test-only approved
// list and location are passed as `catalogueRecordForTest` (T-BLK-03: this file is under tests/).
import { createReferenceDatabaseConnector, type ReferenceDatabaseConnector } from "../../connectors/reference-database";
import type { TargetRecord } from "../../connectors/shared/wider-backend";
import type { WiderGuardOptions } from "../../connectors/shared/wider-guard";
import { TEST_CATALOGUE, type Captured } from "./wider-backend-harness";
import type { StartedDatabaseMock } from "./wider-mock-harness";

export function databaseConnectorFor(m: StartedDatabaseMock, options: { catalogue?: TargetRecord; variables?: Record<string, string>; guard?: WiderGuardOptions } = {}): { connector: ReferenceDatabaseConnector; captured: Captured } {
  const captured: Captured = { diagnostics: [], dropped: [] };
  const connector = createReferenceDatabaseConnector({
    guard: options.guard,
    variables: { CON25_MODE: "simulated", CON25_ADDRESS: m.target.url, ...options.variables },
    trustedCertificatePem: m.target.certificatePem,
    mockRunCredential: m.target.runCredential,
    catalogueRecordForTest: options.catalogue ?? TEST_CATALOGUE,
    onDiagnostic: (diagnostic) => captured.diagnostics.push(diagnostic),
    onDroppedField: (entry) => captured.dropped.push(entry),
  });
  return { connector, captured };
}
