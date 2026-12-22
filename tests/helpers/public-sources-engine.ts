// Shared set-up of the F-037 scenario engine tests (T055 to T057; FR-021).
// It starts the simulation (the engine, the mock-control server and its run manager), puts the feeds mock and the portal
// mock on that same run manager with a listener each (on port 0), and plays a scenario in step mode so a test can look
// at the mocks between steps. The connectors read the engine's own mock runs with the credential `connectorAccess()`
// hands back (ADR-F037-05), so what the engine played can be read exactly as a service would read it.
import type { ConsultationPortalPort, PublicFeedsPort } from "../../connectors/public-sources/port";
import { createConsultationPortalConnector, createPublicFeedsConnector } from "../../connectors/public-sources/index";
import type { ConnectorResult } from "../../connectors/shared/result";
import { createPublicFeedsMock, type PublicFeedsMock } from "../../mocks/sys-013-public-feeds/server";
import { createConsultationPortalMock, type ConsultationPortalMock } from "../../mocks/sys-023-consultation-portal/server";
import { playScenarioById, type ConnectorGrant, type ScenarioRun } from "../../mocks/scenario-engine/run-controller";
import { instantClock, startSimulation, TODAY, type Simulation } from "./simulation-harness";

export const SCENARIO_FOLDER = "tests/fixtures/public-sources/scenarios";
const FEEDS_SOURCE_ID = "SYS-013-feeds-mock";
const PORTAL_SOURCE_ID = "SYS-023-portal-mock";
export const ORGANISATION = "City and Environment Directorate";
/** A time after every step of the scenarios (they all fall in the week of TODAY), for the connector's own clock. */
export const AFTER_THE_WEEK = new Date("2026-12-31T00:00:00.000Z");
/** Before the week of the scenarios, so a read from here sees every change the steps play. */
export const BEFORE_THE_WEEK = "2026-11-30T00:00:00.000Z";

export interface EngineSources {
  simulation: Simulation;
  feedsMock: PublicFeedsMock;
  portalMock: ConsultationPortalMock;
  /** Where the feeds mock listens (F-045 reads it with its own connector). */
  feedsUrl: string;
  /** Starts a scenario in step mode and returns the run, with no step played yet. */
  start(scenarioId: string): Promise<ScenarioRun>;
  /** CON-15 reading one engine run with the credential the engine granted. */
  feedsReader(grant: ConnectorGrant): PublicFeedsPort;
  /** CON-16 reading one engine run with the credential the engine granted. */
  portalReader(grant: ConnectorGrant): ConsultationPortalPort;
  close(): Promise<void>;
}

export async function startEngineSources(): Promise<EngineSources> {
  const simulation = await startSimulation({ scenarioRoot: SCENARIO_FOLDER });
  const { manager } = simulation.env;
  const feedsMock = createPublicFeedsMock({ manager });
  const portalMock = createConsultationPortalMock({ manager });
  const feeds = await feedsMock.listen(0);
  const portal = await portalMock.listen(0);

  const optionsFor = (sourceId: string, baseAddress: string, grant: ConnectorGrant) => ({
    environment: "developer" as const,
    mode: "simulated",
    approvedSources: [{ sourceId, baseAddress, processingLocation: "Australia" }],
    credentialSource: { getCredential: async () => grant.credential },
    now: () => AFTER_THE_WEEK,
  });

  return {
    simulation, feedsMock, portalMock, feedsUrl: feeds.url,
    async start(scenarioId) {
      const { run } = await playScenarioById(simulation.env, scenarioId, {
        targetProfile: "local", timingMode: "step", clock: instantClock(), today: TODAY, scenarioRoot: SCENARIO_FOLDER,
      });
      return run;
    },
    feedsReader: (grant) => createPublicFeedsConnector(optionsFor(FEEDS_SOURCE_ID, feeds.url, grant)),
    portalReader: (grant) => createConsultationPortalConnector(optionsFor(PORTAL_SOURCE_ID, portal.url, grant)),
    close: async () => {
      await feeds.close();
      await portal.close();
      await simulation.close();
    },
  };
}

/** Plays the steps of a run that is waiting for triggers, one after the other, until the run ends. */
export async function playEveryStep(run: ScenarioRun): Promise<void> {
  while (run.status().state === "waiting-for-trigger") await run.trigger();
}

/** The grant of the run for one system; the test fails with a plain message when the engine granted none. */
export function grantFor(run: ScenarioRun, systemId: "SYS-013" | "SYS-023"): ConnectorGrant {
  const grant = run.connectorAccess().find((candidate) => candidate.systemId === systemId);
  if (!grant) throw new Error(`The engine granted no credential on its ${systemId} run`);
  return grant;
}

/** The value of a successful read; any other result fails the test and names the category. */
export function valueOf<T>(result: ConnectorResult<T>): T {
  if (result.status !== "success") throw new Error(`the read failed: ${result.error.category}`);
  return result.value;
}

/** Every directory change of the organisation the connector can read from the start of the scenario week. */
export async function readDirectory(port: PublicFeedsPort, since = BEFORE_THE_WEEK) {
  const start = valueOf(port.startPosition("directory", since, ORGANISATION));
  return valueOf(await port.readDirectoryChanges({ sourceId: FEEDS_SOURCE_ID }, start)).items;
}

export async function readPolicyItems(port: PublicFeedsPort, since = BEFORE_THE_WEEK) {
  const start = valueOf(port.startPosition("policy_items", since));
  return valueOf(await port.readPolicyItems({ sourceId: FEEDS_SOURCE_ID }, start)).items;
}

export async function readOpenConsultations(port: PublicFeedsPort) {
  return valueOf(await port.readOpenConsultations({ sourceId: FEEDS_SOURCE_ID })).items;
}

export const portalContext = { sourceId: PORTAL_SOURCE_ID };
