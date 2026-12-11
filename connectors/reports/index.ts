// CON-10, the reports connector: the factory (contracts/reports-port.md; connector specification §8; CF-19).
// This is the only place the connector mode is read. Everything else is the same code in simulated and sandbox mode;
// only the address, the reachability check and the extra headers differ. Live mode is refused, and sandbox is
// refused until a person has recorded every condition (settings.ts).
import { loadReportsMapping } from "./mapping";
import { createPowerBiClient, reportPath, type PowerBiClient } from "./powerbi-client";
import { ReportsConnector, type ReportsDiagnostic } from "./reports-connector";
import { readReportsSettings, type ReportsVariables } from "./settings";

export { ReportsConnector } from "./reports-connector";
export type { ReportsDiagnostic } from "./reports-connector";
export type { ReportsPort, ReportsUserCaller } from "./port";

/** The mock's own run-credential header (contract parameter MockRunCredential). */
const MOCK_RUN_HEADER = "x-srih-mock-run";

export interface ReportsConnectorOptions {
  /** The CON10_* variables; any other variable is ignored. */
  variables: ReportsVariables;
  /** The loopback certificate of the reports mock (simulated mode). */
  trustedCertificatePem?: string;
  /** One payload-free diagnostic per call. */
  onDiagnostic?: (diagnostic: ReportsDiagnostic) => void;
  /** Test seam: a stub in place of the HTTPS client. */
  client?: PowerBiClient;
  /** Test seam: the time the breaker and the request limit read. */
  clock?: () => number;
}

/** Builds the connector for the mode, or throws ReportsSettingsError naming what is wrong. */
export function createReportsConnector(options: ReportsConnectorOptions): ReportsConnector {
  const settings = readReportsSettings(options.variables);
  // The mock's run credential is sent only in simulated mode; in sandbox the map is empty (settings.ts also refuses
  // sandbox with the credential set).
  const extraHeaders: Record<string, string> = settings.mode === "simulated" && settings.mockRunCredential ? { [MOCK_RUN_HEADER]: settings.mockRunCredential } : {};
  const client = options.client ?? createPowerBiClient({
    ...settings,
    trustedCertificatePem: settings.mode === "simulated" ? options.trustedCertificatePem : undefined,
    extraHeaders,
  });
  // Simulated: the mock's health address. Sandbox: a call with no token, which the real service answers 401
  // [Confirm] (connector specification §3); it returns no report either way.
  const healthCheck = settings.mode === "simulated"
    ? { path: "/_srih/health", healthyStatus: 200 }
    : { path: reportPath(settings.workspaceId, settings.reportId), healthyStatus: 401 };
  return new ReportsConnector({
    settings, mapping: loadReportsMapping(), client, extraHeaderNames: Object.keys(extraHeaders), healthCheck, onDiagnostic: options.onDiagnostic, clock: options.clock,
  });
}
