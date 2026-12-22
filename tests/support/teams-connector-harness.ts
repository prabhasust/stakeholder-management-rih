// F-032 test support: the Teams connector (CON-04) built against a Teams mock started on its own, with no other part. A test
// takes the connector, the mock and its run, the diagnostics the connector emitted, and a way to close the mock.
import { createTeamsConnector, type TeamsConnector } from "../../connectors/teams";
import type { TeamsOptions } from "../../connectors/teams/settings";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import { createTeamsMock, type TeamsMock, type TeamsMockOptions } from "../../mocks/teams/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { seededHubUserIds } from "./teams-seed-files";

/** The one fixed link every message carries (the seed's value; a simulation domain). */
export const LIST_LINK = "https://evo-sim.example/srih/notifications";

export interface TeamsHarness {
  connector: TeamsConnector;
  mock: TeamsMock;
  manager: MockRunManager;
  runId: string;
  token: string;
  baseUrl: string;
  diagnostics: ConnectorDiagnostic[];
  /** The seeded hub users, lowest id first. */
  hubUsers: string[];
  close(): Promise<void>;
}

export async function startTeamsHarness(
  options: { mock?: Partial<TeamsMockOptions>; connector?: Partial<TeamsOptions> } = {},
): Promise<TeamsHarness> {
  const manager = new MockRunManager();
  const mock = createTeamsMock({ manager, ...options.mock });
  const run = mock.createRun();
  const listening = await mock.listen(0);
  const baseUrl = `${listening.url}/v1.0`;
  const hubUsers = [...seededHubUserIds()].sort();
  const diagnostics: ConnectorDiagnostic[] = [];
  const connector = createTeamsConnector({
    environment: "simulation",
    mode: "simulated",
    simulatedUrl: baseUrl,
    processingLocation: "Australia",
    caCertificatePem: listening.certificatePem,
    listLink: LIST_LINK,
    serviceToken: () => run.token,
    isHubUser: (userId) => hubUsers.includes(userId),
    onDiagnostic: (diagnostic) => diagnostics.push(diagnostic),
    ...options.connector,
  });
  return { connector, mock, manager, runId: run.runId, token: run.token, baseUrl, diagnostics, hubUsers, close: listening.close };
}
