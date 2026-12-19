// CON-25, the reference database connector: the factory (contracts/wider-backend-ports.md section 3; connector specification CON-25).
// This is the only place the mode and the catalogue are read. The catalogue record is read again on every check, so a person's
// change to it takes effect on the next call (R-06). Only simulated mode exists for the reference database.
import { MOCK_RUN_HEADER } from "../shared/https-send";
import { createWiderGuard, type WiderGuardOptions } from "../shared/wider-guard";
import { readTargetRecord, type DroppedFieldLogEntry, type TargetRecord } from "../shared/wider-backend";
import { createDatabaseClient, type DatabaseClient } from "./database-client";
import { ReferenceDatabaseConnector, type ReferenceDatabaseDiagnostic } from "./reference-database-connector";
import { readReferenceDatabaseSettings, ReferenceDatabaseSettingsError, type ReferenceDatabaseVariables } from "./settings";

export { ReferenceDatabaseConnector } from "./reference-database-connector";
export type { ReferenceDatabaseDiagnostic } from "./reference-database-connector";
export type { ReferenceDatabasePort } from "./port";

const SYSTEM_ID = "SYS-025";

export interface ReferenceDatabaseConnectorOptions {
  /** The CON25_* variables; any other variable is ignored. */
  variables: ReferenceDatabaseVariables;
  /** The loopback certificate of the database mock. */
  trustedCertificatePem?: string;
  /** The mock's run credential, sent as `x-srih-mock-run`. Simulated mode only. */
  mockRunCredential?: string;
  /**
   * TEST ONLY (T-BLK-03): a catalogue record to use in place of the catalogue's own. No file outside tests/ passes it; passing
   * it when the mode is not simulated is refused.
   */
  catalogueRecordForTest?: TargetRecord;
  onDiagnostic?: (diagnostic: ReferenceDatabaseDiagnostic) => void;
  /** Accepted so a test harness can build the three connectors alike. Reference rows hold only general fields, so nothing is ever dropped. */
  onDroppedField?: (entry: DroppedFieldLogEntry) => void;
  /** Test seam: a stand-in for the HTTPS client. */
  client?: DatabaseClient;
  /** Lowered limits and the request limit (DEC-F042-08). A test may only lower them; the default request limit is the simulation one. */
  guard?: WiderGuardOptions;
}

/** Builds the connector for the mode, or throws ReferenceDatabaseSettingsError naming what is wrong. */
export function createReferenceDatabaseConnector(options: ReferenceDatabaseConnectorOptions): ReferenceDatabaseConnector {
  const settings = readReferenceDatabaseSettings(options.variables);
  if (options.catalogueRecordForTest && settings.mode !== "simulated") throw new ReferenceDatabaseSettingsError("catalogueRecordForTest is accepted only in simulated mode.");
  const extraHeaders: Record<string, string> = settings.mode === "simulated" && options.mockRunCredential ? { [MOCK_RUN_HEADER]: options.mockRunCredential } : {};
  const client = options.client ?? createDatabaseClient({
    baseUrl: settings.baseUrl,
    attemptTimeoutMilliseconds: settings.attemptTimeoutMilliseconds,
    maxReplyBytes: settings.maxReplyBytes,
    minTlsVersion: settings.minTlsVersion,
    trustedCertificatePem: options.trustedCertificatePem,
    extraHeaders,
  });
  const fixed = options.catalogueRecordForTest;
  return new ReferenceDatabaseConnector({ settings, client, guard: createWiderGuard(options.guard), targetRecord: () => fixed ?? readTargetRecord(SYSTEM_ID), onDiagnostic: options.onDiagnostic });
}
