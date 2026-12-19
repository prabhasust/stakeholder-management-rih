// CON-26, the reporting tool connector: the factory (contracts/wider-backend-ports.md section 4; connector specification CON-26).
// This is the only place the mode and the catalogue are read. The catalogue record is read again on every check, so a
// person's change to it takes effect on the next call (R-06). Only simulated mode exists for the reporting tool for now.
import { MOCK_RUN_HEADER } from "../shared/https-send";
import { createWiderGuard, type WiderGuardOptions } from "../shared/wider-guard";
import { readTargetRecord, type DroppedFieldLogEntry, type TargetRecord } from "../shared/wider-backend";
import { ReportingConnector, type ReportingDiagnostic } from "./reporting-tool-connector";
import { createReportingClient, type ReportingClient } from "./reporting-client";
import { readReportingSettings, ReportingSettingsError, type ReportingVariables } from "./settings";

export { ReportingConnector } from "./reporting-tool-connector";
export type { ReportingDiagnostic } from "./reporting-tool-connector";
export type { ReportingPort } from "./port";

const SYSTEM_ID = "SYS-026";

export interface ReportingConnectorOptions {
  /** The CON26_* variables; any other variable is ignored. */
  variables: ReportingVariables;
  /** The loopback certificate of the reporting mock. */
  trustedCertificatePem?: string;
  /** The mock's run credential, sent as `x-srih-mock-run`. Simulated mode only. */
  mockRunCredential?: string;
  /**
   * TEST ONLY (T-BLK-03): a catalogue record to use in place of the catalogue's own. No file outside tests/ passes it; passing
   * it when the mode is not simulated is refused.
   */
  catalogueRecordForTest?: TargetRecord;
  onDiagnostic?: (diagnostic: ReportingDiagnostic) => void;
  onDroppedField?: (entry: DroppedFieldLogEntry) => void;
  /** Test seam: a stand-in for the HTTPS client. */
  client?: ReportingClient;
  /** Lowered limits and the request limit (DEC-F042-08). A test may only lower them; the default request limit is the simulation one. */
  guard?: WiderGuardOptions;
}

/** Builds the connector for the mode, or throws ReportingSettingsError naming what is wrong. */
export function createReportingConnector(options: ReportingConnectorOptions): ReportingConnector {
  const settings = readReportingSettings(options.variables);
  if (options.catalogueRecordForTest && settings.mode !== "simulated") throw new ReportingSettingsError("catalogueRecordForTest is accepted only in simulated mode.");
  // Outside simulated mode there is no test limit to fall back on: a request limit must be given (P-03).
  if (settings.mode !== "simulated" && options.guard?.requestLimit === undefined) throw new ReportingSettingsError("A request limit must be given outside simulated mode (P-03).");
  const extraHeaders: Record<string, string> = settings.mode === "simulated" && options.mockRunCredential ? { [MOCK_RUN_HEADER]: options.mockRunCredential } : {};
  const client = options.client ?? createReportingClient({
    baseUrl: settings.baseUrl,
    attemptTimeoutMilliseconds: settings.attemptTimeoutMilliseconds,
    maxReplyBytes: settings.maxReplyBytes,
    minTlsVersion: settings.minTlsVersion,
    trustedCertificatePem: options.trustedCertificatePem,
    extraHeaders,
  });
  const fixed = options.catalogueRecordForTest;
  return new ReportingConnector({
    settings, client, guard: createWiderGuard(options.guard),
    targetRecord: () => fixed ?? readTargetRecord(SYSTEM_ID),
    onDiagnostic: options.onDiagnostic, onDroppedField: options.onDroppedField,
  });
}
