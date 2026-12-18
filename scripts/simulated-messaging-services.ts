// F-040: the messaging mock for a system started on a developer workstation or a CI runner, in simulated mode only
// (FR-022, SIM-MCK-14). It lives in scripts/, not services/, because it starts a mock: product code never imports a
// mock (T-MCK-09). No hub service calls CON-22 yet, so nothing here builds the connector.
import type { IdentityMockServer } from "../mocks/identity/identity-mock-server";
import { createMessagingMock, MESSAGING_CLIENT_ID, type MessagingMock } from "../mocks/azure-integration/server";
import type { MockRunManager } from "../mocks/shared/run-manager";

export const MESSAGING_CREDENTIAL_NAME = "con-22-client-credential";
/** CON-22's two interfaces; the identity mock issues this client a token for these and nothing else (ADR-F040-04). */
const MESSAGING_AUDIENCES = ["https://servicebus.azure.net", "https://logic.azure.com"];

/** What the identity mock is told about CON-22's own client. The credential's value stays in the vault stand-in. */
export const MESSAGING_IDENTITY_CLIENT = {
  clientId: MESSAGING_CLIENT_ID, credentialName: MESSAGING_CREDENTIAL_NAME, audiences: MESSAGING_AUDIENCES,
};

export interface StartedMessagingMock {
  mock: MessagingMock;
  runId: string;
  url: string;
  certificatePem: string;
  /** Where CON-22 asks for its token (CON22_TOKEN_URL). */
  tokenUrl: string;
  close(): Promise<void>;
}

/** Starts the messaging mock on the run manager every mock shares, trusting the identity mock's own run keys (MSG-01). */
export async function startSimulatedMessagingMock(input: {
  manager: MockRunManager;
  identity: IdentityMockServer;
  identityUrl: string;
  port: number;
}): Promise<StartedMessagingMock> {
  const state = () => input.identity.stateFor("default");
  const issuer = `${input.identityUrl}/runs/default/evo-sim/v2.0`;
  const mock = createMessagingMock({
    manager: input.manager,
    trust: () => ({ issuer, tenantId: state().tenant("evo-sim").tenantId, publicKeys: state().keys.publicKeys("evo-sim") }),
  });
  // Making the run loads and checks the seed, so a refused seed stops the start (MSG-10).
  const run = mock.createRun();
  const listening = await mock.listen(input.port);
  return {
    mock, runId: run.runId, url: listening.url, certificatePem: listening.certificatePem,
    tokenUrl: `${input.identityUrl}/runs/default/evo-sim/oauth2/v2.0/token`, close: listening.close,
  };
}
