// Builds CON-15 and CON-16 against the two mocks of the public-sources harness (F-037 tests).
// Each connector is given a credential source that asks the run for a token on every call, a clock that stands still at
// the run's simulated time, and a list that holds only its own mock, so a test never touches the network beyond loopback.
import type {
  ConsultationPortalPort, PublicFeedsPort, PublicSourceCallContext, ReadPosition, ServiceCredentialSource,
} from "../../connectors/public-sources/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import * as everything from "../../connectors/public-sources/index";
import { createPublicFeedsConnector, type PublicSourceConnectorOptions } from "../../connectors/public-sources/index";
import type { ApprovedSource } from "../../connectors/public-sources/settings";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import {
  FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, SIMULATION_NOW, type PublicSourcesHarness, type SourceRun,
} from "./public-sources-harness";

export const FEEDS_SOURCE_ID = "SYS-013-feeds-mock";
export const PORTAL_SOURCE_ID = "SYS-023-portal-mock";

/** What a test may change about the connector it builds. */
export interface ConnectorChoices extends Partial<Omit<PublicSourceConnectorOptions, "credentialSource">> {
  /** The persona the credential is issued for (default: the connector's own service identity). */
  persona?: string;
  /** A token to send instead of one issued on the run (for example one nobody issued). */
  token?: string;
}

export interface ConnectorUnderTest<Port> {
  port: Port;
  /** Every diagnostic the connector reported, in order. */
  diagnostics: ConnectorDiagnostic[];
  /** How many times the connector asked for its credential. */
  credentialAsks(): number;
}

function optionsFor(run: SourceRun, source: ApprovedSource, defaultPersona: string, choices: ConnectorChoices) {
  const { persona, token, ...overrides } = choices;
  const diagnostics: ConnectorDiagnostic[] = [];
  let asks = 0;
  const credentialSource: ServiceCredentialSource = {
    async getCredential() {
      asks += 1;
      return token ?? run.token(persona ?? defaultPersona);
    },
  };
  const options: PublicSourceConnectorOptions = {
    environment: "developer",
    mode: "simulated",
    approvedSources: [source],
    credentialSource,
    now: () => SIMULATION_NOW,
    onDiagnostic: (diagnostic) => diagnostics.push(diagnostic),
    ...overrides,
  };
  return { options, diagnostics, credentialAsks: () => asks };
}

/** CON-15 reading the feeds mock run `run`. */
export function connectFeeds(harness: PublicSourcesHarness, run: SourceRun, choices: ConnectorChoices = {}): ConnectorUnderTest<PublicFeedsPort> {
  const source: ApprovedSource = { sourceId: FEEDS_SOURCE_ID, baseAddress: harness.feedsUrl, processingLocation: "Australia" };
  const { options, diagnostics, credentialAsks } = optionsFor(run, source, FEEDS_SERVICE_PERSONA_ID, choices);
  return { port: createPublicFeedsConnector(options), diagnostics, credentialAsks };
}

/**
 * CON-16 reading the portal mock run `run`. The factory is looked up by name, so these tests compile and fail with a
 * plain message until the portal connector is built (T046).
 */
export async function connectPortal(harness: PublicSourcesHarness, run: SourceRun, choices: ConnectorChoices = {}): Promise<ConnectorUnderTest<ConsultationPortalPort>> {
  const factory = await portalFactory();
  const source: ApprovedSource = { sourceId: PORTAL_SOURCE_ID, baseAddress: harness.portalUrl, processingLocation: "Australia" };
  const { options, diagnostics, credentialAsks } = optionsFor(run, source, PORTAL_SERVICE_PERSONA_ID, choices);
  return { port: factory(options), diagnostics, credentialAsks };
}

/** The CON-16 factory, found by name; throws a plain message while it is not exported. */
export async function portalFactory(): Promise<(options: PublicSourceConnectorOptions) => ConsultationPortalPort> {
  const factory = (everything as unknown as Record<string, unknown>).createConsultationPortalConnector;
  if (typeof factory !== "function") throw new Error("createConsultationPortalConnector is not exported yet (built in T046)");
  return factory as (options: PublicSourceConnectorOptions) => ConsultationPortalPort;
}

/** Settings that list one feeds source at `baseAddress`, for a connector that reads a source other than the mock. */
export function feedsSourceAt(baseAddress: string): Pick<ConnectorChoices, "approvedSources"> {
  return { approvedSources: [{ sourceId: FEEDS_SOURCE_ID, baseAddress, processingLocation: "Australia" }] };
}

// ---- one call on every operation of both ports ----

const ORGANISATION = "City and Environment Directorate";
/** A receipt of the portal seed (PACK-ITEM-740001). */
export const SEEDED_RECEIPT_ID = "RCPT-740001XX";

export interface OperationUnderTest {
  name: "readDirectoryChanges" | "readPolicyItems" | "readOpenConsultations" | "readSubmissionReceipt";
  source: "feeds" | "portal";
  /** Builds the connector for `run` and makes the one call; the context defaults to the connector's own mock. */
  call(harness: PublicSourcesHarness, run: SourceRun, choices?: ConnectorChoices, context?: PublicSourceCallContext): Promise<{
    result: ConnectorResult<unknown>;
    connector: ConnectorUnderTest<unknown>;
  }>;
}

function startOf(port: PublicFeedsPort, feed: "directory" | "policy_items"): ReadPosition {
  const thirtyDaysBeforeT = new Date(SIMULATION_NOW.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const start = port.startPosition(feed, thirtyDaysBeforeT, feed === "directory" ? ORGANISATION : undefined);
  if (start.status !== "success") throw new Error("startPosition failed in the test set-up");
  return start.value;
}

/** The four operations of the two ports, each callable the same way, for tests that must hold on every one of them. */
export const OPERATIONS: OperationUnderTest[] = [
  {
    name: "readDirectoryChanges", source: "feeds",
    async call(harness, run, choices, context = { sourceId: FEEDS_SOURCE_ID }) {
      const connector = connectFeeds(harness, run, choices);
      return { connector, result: await connector.port.readDirectoryChanges(context, startOf(connector.port, "directory")) };
    },
  },
  {
    name: "readPolicyItems", source: "feeds",
    async call(harness, run, choices, context = { sourceId: FEEDS_SOURCE_ID }) {
      const connector = connectFeeds(harness, run, choices);
      return { connector, result: await connector.port.readPolicyItems(context, startOf(connector.port, "policy_items")) };
    },
  },
  {
    name: "readOpenConsultations", source: "feeds",
    async call(harness, run, choices, context = { sourceId: FEEDS_SOURCE_ID }) {
      const connector = connectFeeds(harness, run, choices);
      return { connector, result: await connector.port.readOpenConsultations(context) };
    },
  },
  {
    name: "readSubmissionReceipt", source: "portal",
    async call(harness, run, choices, context = { sourceId: PORTAL_SOURCE_ID }) {
      const connector = await connectPortal(harness, run, choices);
      return { connector, result: await connector.port.readSubmissionReceipt(context, SEEDED_RECEIPT_ID) };
    },
  },
];
