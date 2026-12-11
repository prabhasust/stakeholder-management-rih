// F-027 T022: the reports connector set up against a reports mock, and the signed-in viewer it is asked as.
import { randomUUID } from "node:crypto";
import { createReportsConnector, type ReportsDiagnostic } from "../../connectors/reports";
import type { ReportsUserCaller } from "../../connectors/reports/port";
import type { ReportsTarget } from "./reports-mock-harness";

export function connectorFor(target: ReportsTarget, diagnostics: ReportsDiagnostic[] = []) {
  return createReportsConnector({
    variables: { CON10_SIMULATED_URL: target.url, CON10_MOCK_RUN_CREDENTIAL: target.runCredential },
    trustedCertificatePem: target.certificatePem,
    onDiagnostic: (diagnostic) => diagnostics.push(diagnostic),
  });
}

export function viewerCaller(target: ReportsTarget, hubUserId: string, requestId: string = randomUUID()): ReportsUserCaller {
  return { kind: "user", hubUserId, token: target.tokenFor(hubUserId), requestId };
}
