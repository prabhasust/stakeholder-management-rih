// F-042: the warehouse, reference database and reporting tool mocks (SYS-016, SYS-025, SYS-026) for a system started on a
// developer workstation or a CI runner, in simulated mode only (FR-023, SIM-MCK-14), and the services the backend's gateways
// are built from. It lives in scripts/, not services/, because it starts and reads mocks: product code never imports a mock.
// Each mock trusts the identity mock's own run keys (WM-01), so the person's token for a target is a mock JWT signed by the
// identity mock for that target's audience (`mocks/shared/person-token.ts`); the hub sign-in token is never passed on.
import { createReferenceDatabaseConnector } from "../connectors/reference-database";
import { createReportingConnector } from "../connectors/reporting-tool";
import type { ReportingPort } from "../connectors/reporting-tool/port";
import type { IdentityMockServer } from "../mocks/identity/identity-mock-server";
import type { ReferenceDataServices } from "../services/bff/src/api/reference-data";
import { createWarehouseMock, type WarehouseMock } from "../mocks/data-warehouse/server";
import { createDatabaseMock, type DatabaseMock } from "../mocks/reference-database/server";
import { createReportingMock, type ReportingMock } from "../mocks/reporting-tool/server";
import type { MockRunManager } from "../mocks/shared/run-manager";
import { identityOfIdentityMock, type WiderIdentity } from "../mocks/shared/wider-identity";

/** What the start knows about one wider-backend mock it started. */
interface StartedMockBase {
  runId: string;
  url: string;
  certificatePem: string;
  /** The run credential, sent in `x-srih-mock-run`. Never printed. */
  runCredential: string;
  identity: WiderIdentity;
  close(): Promise<void>;
}

export interface StartedWarehouseMock extends StartedMockBase {
  mock: WarehouseMock;
}

export interface StartedDatabaseMock extends StartedMockBase {
  mock: DatabaseMock;
}

export interface StartedReportingMock extends StartedMockBase {
  mock: ReportingMock;
}

interface StartInput {
  manager: MockRunManager;
  identity: IdentityMockServer;
  identityUrl: string;
  port: number;
  harness?: { retryAfterSeconds?: number; slowDelayMilliseconds?: number };
}

/**
 * What the started system gives the backend's gateways in simulated mode only (data-model section 6; wider-backend-ports.md
 * section 5): the person's token for each target's audience, signed by the identity mock's run keys. The hub sign-in token is
 * never passed on. A person with no seeded hub user gets `undefined`, and a gateway then answers `unauthorised` (fail closed).
 */
export interface SimulatedWiderBackendServices {
  warehouseTokenFor(claims: { oid: string }): string | undefined;
  databaseTokenFor(claims: { oid: string }): string | undefined;
  reportingTokenFor(claims: { oid: string }): string | undefined;
  /** CON-25 over the database mock, read against the real catalogue (blocked until a person approves a class), and the person's token for it. */
  referenceData: ReferenceDataServices;
  /** CON-26 over the reporting mock, read against the real catalogue (blocked until a person approves a class). The push gateway is built over it (T028). */
  reporting: ReportingPort;
}

/**
 * The services for a profile mode. Any mode but `simulated` gives none: the gateways cannot be built, so a route that needs one
 * answers `not_available` (fail closed). Sandbox needs F-004's on-behalf-of exchange, which is not built and not needed here.
 */
export function createSimulatedWiderBackendServices(
  mode: string,
  mocks: { warehouse: StartedWarehouseMock; database: StartedDatabaseMock; reporting: StartedReportingMock },
  seededUserIds: ReadonlySet<string>,
): SimulatedWiderBackendServices | undefined {
  if (mode !== "simulated") return undefined;
  const tokenFor = (started: StartedMockBase, target: "warehouse" | "database" | "reporting") => (claims: { oid: string }) =>
    seededUserIds.has(claims.oid) ? started.identity.tokenFor(claims.oid, target) : undefined;
  const databaseTokenFor = tokenFor(mocks.database, "database");
  return {
    warehouseTokenFor: tokenFor(mocks.warehouse, "warehouse"),
    databaseTokenFor,
    reportingTokenFor: tokenFor(mocks.reporting, "reporting"),
    referenceData: {
      // No test-only catalogue record here: the connector reads the real catalogue on every call (T-BLK-03).
      database: createReferenceDatabaseConnector({
        variables: { CON25_MODE: "simulated", CON25_ADDRESS: mocks.database.url },
        trustedCertificatePem: mocks.database.certificatePem,
        mockRunCredential: mocks.database.runCredential,
      }),
      tokenFor: databaseTokenFor,
    },
    reporting: createReportingConnector({
      variables: { CON26_MODE: "simulated", CON26_ADDRESS: mocks.reporting.url },
      trustedCertificatePem: mocks.reporting.certificatePem,
      mockRunCredential: mocks.reporting.runCredential,
    }),
  };
}

/** Starts the warehouse mock on the run manager every mock shares, with one run made from its seed. */
export async function startSimulatedWarehouseMock(input: StartInput): Promise<StartedWarehouseMock> {
  const identity = identityOfIdentityMock(input.identity, input.identityUrl);
  const mock = createWarehouseMock({ manager: input.manager, identity, ...input.harness });
  // Making the run loads and checks the seed, so a seed of another pack version stops the start (T-SEED-03).
  const run = mock.createRun();
  const listening = await mock.listen(input.port);
  return { mock, runId: run.runId, runCredential: run.runCredential, url: listening.url, certificatePem: listening.certificatePem, identity, close: listening.close };
}

/** Starts the database mock on the run manager every mock shares, with one run made from its seed. */
export async function startSimulatedDatabaseMock(input: StartInput): Promise<StartedDatabaseMock> {
  const identity = identityOfIdentityMock(input.identity, input.identityUrl);
  const mock = createDatabaseMock({ manager: input.manager, identity, ...input.harness });
  const run = mock.createRun();
  const listening = await mock.listen(input.port);
  return { mock, runId: run.runId, runCredential: run.runCredential, url: listening.url, certificatePem: listening.certificatePem, identity, close: listening.close };
}

/** Starts the reporting mock on the run manager every mock shares, with one run made from its seed. */
export async function startSimulatedReportingMock(input: StartInput): Promise<StartedReportingMock> {
  const identity = identityOfIdentityMock(input.identity, input.identityUrl);
  const mock = createReportingMock({ manager: input.manager, identity, ...input.harness });
  const run = mock.createRun();
  const listening = await mock.listen(input.port);
  return { mock, runId: run.runId, runCredential: run.runCredential, url: listening.url, certificatePem: listening.certificatePem, identity, close: listening.close };
}
