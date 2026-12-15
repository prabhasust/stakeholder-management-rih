// F-027: the reports mock for a system started on a developer workstation or a CI runner, in simulated mode only
// (FR-041, NFR-002, SIM-MCK-14). It lives in scripts/, not services/, because it starts and reads a mock: product code
// never imports a mock (T-MCK-08). The mock trusts the identity mock's own run keys (RPT-01), so the viewer's token for
// the reporting service is a mock JWT signed by the identity mock; there is no on-behalf-of exchange in simulated mode.
import { createReportsConnector } from "../connectors/reports";
import type { IdentityMockServer } from "../mocks/identity/identity-mock-server";
import type { ReportsServices } from "../services/bff/src/reports/report-types";
import { createReportsMock, type ReportsMock } from "../mocks/reports/server";
import { identityOfIdentityMock, type ReportsIdentity } from "../mocks/reports/tokens";
import type { MockRunManager } from "../mocks/shared/run-manager";

/** What the start knows about the reports mock it started. */
export interface StartedReportsMock {
  mock: ReportsMock;
  runId: string;
  url: string;
  certificatePem: string;
  /** The run credential CON-10 sends in `x-srih-mock-run` (CON10_MOCK_RUN_CREDENTIAL). Never printed. */
  runCredential: string;
  /** Signs the viewer's token for the reporting service, as the identity mock. */
  identity: ReportsIdentity;
  close(): Promise<void>;
}

/**
 * Test harness only: what the fault tests change. The waits are shortened or lengthened on the mock; the variables are
 * connector limits (CON10_*) a test sets low to reach them. The mode, address and credential cannot be changed.
 */
export interface ReportsHarness {
  retryAfterSeconds?: number;
  slowDelayMilliseconds?: number;
  variables?: Partial<Record<"CON10_MAX_ROWS" | "CON10_MAX_REPLY_BYTES" | "CON10_REQUEST_LIMIT", string>>;
}

/**
 * What the backend's dashboard routes reach the mock with: CON-10 in simulated mode, and the viewer's mock token. The
 * connector's payload-free diagnostics go to the backend's output.
 */
export function createSimulatedReportsServices(mode: string, started: StartedReportsMock, harness?: ReportsHarness): ReportsServices | undefined {
  if (mode !== "simulated") return undefined;
  const port = createReportsConnector({
    variables: { ...harness?.variables, CON10_MODE: "simulated", CON10_SIMULATED_URL: started.url, CON10_MOCK_RUN_CREDENTIAL: started.runCredential },
    trustedCertificatePem: started.certificatePem,
    onDiagnostic: (diagnostic) => process.stdout.write(`${JSON.stringify({ source: "reports-connector", ...diagnostic })}\n`),
  });
  return { port, viewerToken: (claims) => started.identity.issueToken(claims.oid), simulated: true, connectorMode: "simulated" };
}

/** Starts the reports mock on the run manager every mock shares, with one run made from its seed. */
export async function startSimulatedReportsMock(input: {
  manager: MockRunManager;
  identity: IdentityMockServer;
  identityUrl: string;
  port: number;
  harness?: ReportsHarness;
}): Promise<StartedReportsMock> {
  const identity = identityOfIdentityMock(input.identity, input.identityUrl);
  const { retryAfterSeconds, slowDelayMilliseconds } = input.harness ?? {};
  const mock = createReportsMock({ manager: input.manager, identity, retryAfterSeconds, slowDelayMilliseconds });
  // Making the run loads and checks the seed, so a seed of another pack version stops the start (RPT-12).
  const run = mock.createRun();
  const listening = await mock.listen(input.port);
  return { mock, runId: run.runId, runCredential: run.runCredential, url: listening.url, certificatePem: listening.certificatePem, identity, close: listening.close };
}
