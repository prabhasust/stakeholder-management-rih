// F-045 T046 (FR-001, FR-016, FR-017; policy-watch-ports.md sections 1 and 3): what the policy watch read job reads and writes through in a
// simulated start. CON-15 reads the started feeds mock (or, on a tick, the engine's own run of it, by the credential the tick carries),
// CON-08 is the records mock as the watch read's own identity (its fixed persona token, RS-47 to RS-49), and the five settings are read from
// the settings rows of the pack's records seed, as the commitment reminder check's are (start-background-simulated.ts). It lives in
// scripts/, not services/, because it builds connectors against the started mocks; the background service imports neither.
// ASSUMPTION: the seed read stands for the stored settings, because no service identity may list the settings table through CON-08 (the
// watch read's own may read only the watch tables, RS-W1). The pack holds no policyWatch row yet, so in a started system every setting
// reads as "not set" and the job stores nothing (fail closed, DEC-F045-06) until the rows exist. Recorded in implementation-notes.md.
import { createConsultationPortalConnector, createPublicFeedsConnector } from "../connectors/public-sources/index";
import type { PublicFeedsPort } from "../connectors/public-sources/port";
import { decideMode, readPublicSourcesSettings } from "../connectors/public-sources/settings";
import { createPolicyWatchCallContext, type PolicyWatchCallContext, type PolicyWatchStorePort } from "../connectors/record-store/policy-watch-store";
import { RecordStoreConnector } from "../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../connectors/record-store/settings";
import { createRequestContext } from "../connectors/shared/request-context";
import type { ReceiptPortalServices } from "../services/bff/src/policy-watch/routes";
import type { RunGrant, RunTriggerDetails } from "../services/background/src/domain/job";
import { readPolicyWatchSettings, type PolicyWatchSettings } from "../services/background/src/jobs/policy-watch-settings";
import { seededSettingRecords } from "../tests/support/seeded-access-settings";
import { FeedsRunSelector } from "./local-system/feeds-run-selector";
import type { StartedRecordsMock } from "./simulated-access-services";

/** The id the feeds mock is listed under in the settings' approved sources (packages/settings-catalogue/definitions/policy-watch.ts). */
export const FEEDS_MOCK_SOURCE_ID = "SYS-013-feeds-mock";
/** Where the watch read's identity is named in logs: the reference of its call context, never a token. */
const WATCH_READ_REFERENCE = "policy-watch-read";

/** The two connectors the watch uses, as F-037 names them. */
const WATCH_CONNECTORS = ["CON-15", "CON-16"] as const;

/**
 * The watch is built for simulated mode only (FR-013, NFR-001). A connector set to live or sandbox stops the start, with F-037's reason and the
 * connector named, before anything is built: the job is never made, so it cannot be run (US4-7). The check is F-037's `decideMode`, not a copy.
 */
function refuseUnlessSimulated(modes: Record<(typeof WATCH_CONNECTORS)[number], string>): void {
  for (const connector of WATCH_CONNECTORS) {
    const decision = decideMode("simulation", modes[connector]);
    if (!decision.enabled) throw new Error(`The policy watch cannot start: ${connector} is set to "${modes[connector]}". ${decision.reason}`);
  }
}

export interface SimulatedPolicyWatchInput {
  /** The started records mock; its run must hold the watch persona's token. */
  records: StartedRecordsMock;
  /** The feeds mock the system started, and the credential of the run it made (the one a scheduled read uses). */
  feeds: { url: string; credential: string };
  now: () => Date;
  /** The mode of each connector as the settings give it; by default F-037's settings file (infra/profiles/proposed/public-sources.simulation.json). */
  connectorModes?: Record<(typeof WATCH_CONNECTORS)[number], string>;
}

/** The pieces `policyWatchReadJob` needs besides the alert sink and the schedule. */
export interface SimulatedPolicyWatch {
  feeds: (trigger?: RunTriggerDetails) => PublicFeedsPort;
  watchStore: PolicyWatchStorePort;
  watchContext: () => PolicyWatchCallContext;
  settings: () => Promise<PolicyWatchSettings>;
  clock: () => Date;
}

export function createSimulatedPolicyWatch(input: SimulatedPolicyWatchInput): SimulatedPolicyWatch {
  const configured = readPublicSourcesSettings().connectors;
  refuseUnlessSimulated(input.connectorModes ?? { "CON-15": configured["CON-15"].mode, "CON-16": configured["CON-16"].mode });
  const store = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: input.records.baseUrl, caCertificatePem: input.records.certificatePem });
  const selector = new FeedsRunSelector({ mode: "simulated", startedSystemCredential: async () => input.feeds.credential });
  return {
    // A connector for each run: a tick brings its own grants, so the credential source is the selector bound to that run's trigger.
    feeds: (trigger) => createPublicFeedsConnector({
      environment: "developer", mode: "simulated", now: input.now,
      approvedSources: [{ sourceId: FEEDS_MOCK_SOURCE_ID, baseAddress: input.feeds.url, processingLocation: "Australia" }],
      credentialSource: { getCredential: () => selector.feedsCredential(trigger?.grants) },
    }),
    watchStore: store,
    watchContext: () => createPolicyWatchCallContext(WATCH_READ_REFERENCE, input.records.run.policyWatchToken, createRequestContext()),
    settings: async () => {
      const seeded = seededSettingRecords();
      return readPolicyWatchSettings(async (key) => {
        const value = seeded.find((row) => row.key === key)?.value;
        return typeof value === "string" ? value : undefined;
      });
    },
    clock: input.now,
  };
}

/** The id the portal mock is listed under in the settings' approved sources (the same list as the feeds mock's). */
export const PORTAL_MOCK_SOURCE_ID = "SYS-023-portal-mock";

export interface SimulatedReceiptPortalInput {
  /** The portal mock the system started, and the credential of the run it made. */
  portal: { url: string; credential: string };
  now: () => Date;
  /** The grants of the engine runs that are active now; absent in a plain start (a showcase's wiring supplies them, T098). */
  activeEngineRunGrants?: () => readonly RunGrant[];
  connectorModes?: SimulatedPolicyWatchInput["connectorModes"];
}

/**
 * What the BFF's receipt reads go through in a simulated start: one CON-16 connector for each credential to try, the started system's portal run first
 * (ADR-F045-04). The mode check is the watch read's, so a live or sandbox setting stops this too.
 */
export function createSimulatedReceiptPortal(input: SimulatedReceiptPortalInput): ReceiptPortalServices {
  const configured = readPublicSourcesSettings().connectors;
  refuseUnlessSimulated(input.connectorModes ?? { "CON-15": configured["CON-15"].mode, "CON-16": configured["CON-16"].mode });
  const selector = new FeedsRunSelector({
    mode: "simulated",
    startedSystemCredential: async () => { throw new Error("The receipt reader does not read the feeds."); },
    startedSystemPortalCredential: async () => input.portal.credential,
    activeEngineRunGrants: input.activeEngineRunGrants,
  });
  return {
    ports: () => selector.portalCredentials().map((getCredential) => createConsultationPortalConnector({
      environment: "developer", mode: "simulated", now: input.now,
      approvedSources: [{ sourceId: PORTAL_MOCK_SOURCE_ID, baseAddress: input.portal.url, processingLocation: "Australia" }],
      credentialSource: { getCredential },
    })),
    context: { sourceId: PORTAL_MOCK_SOURCE_ID },
  };
}
