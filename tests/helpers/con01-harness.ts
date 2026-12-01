// Builds CON-01 for a test, pointed at a running identity mock, with a spy on every request it makes.
import { readFileSync } from "node:fs";
import { createDirectoryConnector, type DirectoryConnectorOptions, type DirectorySettings } from "../../connectors/entra-directory/directory-connector";
import type { DirectoryDiagnostic } from "../../connectors/entra-directory/index";
import { createHttpClient, type HttpClient, type HttpRequest } from "../../connectors/entra-directory/graph-http";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { CONNECTOR_CLIENT_ID, CONNECTOR_CREDENTIAL_NAME, CONNECTOR_CREDENTIAL_VALUE, type IdentityMockHarness } from "./identity-mock-harness";

export const certificate = () => readFileSync(".local/tls/cert.pem");

/** Settings in the profile's shape, with test values: short waits so a retry costs milliseconds, two items to a page. */
export function testSettings(identity: IdentityMockHarness, change: Partial<DirectorySettings> = {}): DirectorySettings {
  return {
    graphBaseUrl: `${identity.baseUrl}/runs/default/graph/v1.0`,
    tokenUrl: `${identity.baseUrl}/runs/default/evo-sim/oauth2/v2.0/token`,
    clientId: CONNECTOR_CLIENT_ID,
    credentialName: CONNECTOR_CREDENTIAL_NAME,
    callTimeLimitSeconds: 2,
    retryLimit: 2,
    backOffSeconds: 0.01,
    failurePeriodSeconds: 1,
    pageSize: 2,
    rateLimit: { requests: 600, unit: "minute" },
    processingLocation: "Australia",
    approvedDataClasses: ["general", "general-personal"],
    ...change,
  };
}

export interface Con01Test {
  connector: ReturnType<typeof createDirectoryConnector>;
  requests: HttpRequest[];
  diagnostics: DirectoryDiagnostic[];
}

export function buildCon01(
  identity: IdentityMockHarness,
  change: { settings?: Partial<DirectorySettings>; options?: Partial<DirectoryConnectorOptions>; rewrite?: (url: string, body: string) => string } = {},
): Con01Test {
  const requests: HttpRequest[] = [];
  const diagnostics: DirectoryDiagnostic[] = [];
  const real = createHttpClient(certificate());
  const http: HttpClient = async (outgoing) => {
    requests.push(outgoing);
    const reply = await real(outgoing);
    return change.rewrite ? { ...reply, text: change.rewrite(outgoing.url, reply.text) } : reply;
  };
  const connector = createDirectoryConnector({
    environment: "simulation",
    mode: "simulated",
    settings: testSettings(identity, change.settings),
    secrets: new LocalVaultStandIn({ [CONNECTOR_CREDENTIAL_NAME]: CONNECTOR_CREDENTIAL_VALUE }),
    http,
    onDiagnostic: (diagnostic) => diagnostics.push(diagnostic),
    ...change.options,
  });
  return { connector, requests, diagnostics };
}
