// F-041's services for a system started in simulated mode: one CON-23 instance and one set of stores, shared by the
// backend and the background service, so they see one circuit breaker and one rate limit (contracts/saas-ports.md).
// It lives in scripts/ because it joins the connector to the SaaS mock: product code never imports a mock.
// The stores are in memory: a hosted system needs durable ones (a hand-off).
import { randomUUID } from "node:crypto";
import { createSaasProductConnector, type SaasProductConnector } from "../connectors/saas-product";
import { saasSettingsFromVariables, type SaasSettings } from "../connectors/saas-product/settings";
import { createJsonLineTelemetry } from "../connectors/saas-product/telemetry";
import type { SecretStore } from "../connectors/shared/secret-store";
import {
  createInMemorySendRequestStore, createInMemoryWebhookInbox, createInMemoryWebhookOutcomeStore,
} from "../packages/saas-domain/in-memory-stores";
import type {
  RequestingUser, SaasSendRequestStore, SaasWebhookInbox, SaasWebhookOutcomeStore, SourceRecordReader,
} from "../packages/saas-domain/ports";
import { createRefusingSourceReader } from "../packages/saas-domain/refusing-source-reader";
import type { SendRequest, WebhookOutcome } from "../packages/saas-domain/types";
import { createAccessSettingsReader } from "../services/bff/src/access/access-settings-reader";
import type { EnvironmentProfile } from "../services/bff/src/config/environment-profile";
import type { RecordsGateway } from "../services/bff/src/records/records-gateway";

/** Test harness only (data-model §7.1): never set by `npm run start:local`. */
export interface SaasHarnessOptions {
  /** Stands in for the catalogue's approved list, which is empty. Read on every check. */
  approvedDataClasses?: () => readonly string[];
  processingLocation?: () => string | undefined;
  /** Changes the connector's settings, for a test of a connector that must not run. */
  connectorSettings?: Partial<SaasSettings>;
  /** Without it no source item is found: the product has no reader of hub records yet (DEC-F041-05). */
  sourceReader?: SourceRecordReader;
}

export interface SimulatedSaasServices {
  connector: SaasProductConnector;
  /** The connector's retry limit, which the jobs also count runs against (data-model §4.3). */
  retryLimit: number;
  sources: SourceRecordReader;
  requests: SaasSendRequestStore;
  inbox: SaasWebhookInbox;
  outcomes: SaasWebhookOutcomeStore;
  /** Every send request ever stored, as it is now, for tests. */
  allSendRequests(): Promise<SendRequest[]>;
  /** Every webhook outcome in the order recorded, for tests. */
  allWebhookOutcomes(): WebhookOutcome[];
}

/** Where the running hub keeps its settings: the record store, read with a signed-in user's own token. */
export interface HubSettingsAccess {
  gateway: RecordsGateway;
  /** One record store token for each seeded hub user. */
  tokens: Record<string, string>;
}

/**
 * The ring-fenced scopes as the hub holds them now, read as the user whose send it is (P6: no broader identity) and
 * never cached. Undefined when they cannot be read, which sends nothing (P7).
 */
function currentRingFencedScopes(hub: HubSettingsAccess | undefined) {
  return async (readAs?: RequestingUser): Promise<readonly string[] | undefined> => {
    if (!hub || !readAs || !Object.hasOwn(hub.tokens, readAs.userId)) return undefined;
    const store = hub.gateway.forUser({ reference: readAs.userId, token: hub.tokens[readAs.userId]! }, randomUUID());
    const read = await createAccessSettingsReader().read(store);
    return "settings" in read ? read.settings["access.ringFencedScopes"] : undefined;
  };
}

/** The store plus a note of every id put into it, so a test can read refused requests too. */
function remembering(store: SaasSendRequestStore) {
  const ids = new Set<string>();
  const requests: SaasSendRequestStore = {
    ...store,
    async put(request) {
      ids.add(request.sendRequestId);
      await store.put(request);
    },
  };
  const allSendRequests = async () => {
    const all = await Promise.all([...ids].map((id) => store.get(id)));
    return all.filter((request): request is SendRequest => request !== undefined);
  };
  return { requests, allSendRequests };
}

/** The outcome store plus a note of every outcome recorded, for tests. */
function rememberingOutcomes(store: SaasWebhookOutcomeStore) {
  const recorded: WebhookOutcome[] = [];
  const outcomes: SaasWebhookOutcomeStore = {
    ...store,
    async record(outcome) {
      const answer = await store.record(outcome);
      if (answer === "recorded") recorded.push(structuredClone(outcome));
      return answer;
    },
  };
  return { outcomes, allWebhookOutcomes: () => structuredClone(recorded) };
}

const THIS_COMPUTER: readonly string[] = ["127.0.0.1", "localhost", "[::1]"];

/** The settings of a simulated start: the `CON23_*` variables, with the started mock as the default address. */
function startSettings(variables: Record<string, string | undefined>, mock: { url: string; certificatePem: string }): SaasSettings {
  const settings = saasSettingsFromVariables({
    ...variables,
    CON23_MODE: variables.CON23_MODE || "simulated",
    CON23_BASE_URL: variables.CON23_BASE_URL || mock.url,
  }, "simulation");
  // A simulated start must never reach another computer, whatever a variable says.
  if (!THIS_COMPUTER.includes(new URL(settings.baseUrl!).hostname)) {
    throw new Error("In simulated mode the SaaS product address must be on this computer.");
  }
  return { ...settings, trustedCertificatePem: mock.certificatePem };
}

export interface SimulatedSaasInputs {
  mock: { url: string; certificatePem: string };
  secrets: SecretStore;
  hubSettings: HubSettingsAccess | undefined;
  /** The start's environment variables. */
  variables: Record<string, string | undefined>;
  harness?: SaasHarnessOptions;
}

/** Undefined outside simulated mode, so nothing that reaches a mock can reach a sandbox or client backend. */
export function createSimulatedSaasServices(
  mode: EnvironmentProfile["mode"],
  { mock, secrets, hubSettings, variables, harness = {} }: SimulatedSaasInputs,
): SimulatedSaasServices | undefined {
  if (mode !== "simulated") return undefined;
  const settings = { ...startSettings(variables, mock), ...harness.connectorSettings };
  const connector = createSaasProductConnector(
    settings,
    secrets,
    {
      testOnlyApprovedDataClasses: harness.approvedDataClasses,
      testOnlyProcessingLocation: harness.processingLocation,
      ringFencedScopes: currentRingFencedScopes(hubSettings),
      // Names, outcomes and the request identifier only: never a value or a key.
      diagnostics: (line) => { process.stdout.write(`${JSON.stringify({ source: "saas-product-connector", ...line })}\n`); },
      telemetry: createJsonLineTelemetry((line) => { process.stdout.write(`${line}\n`); }),
    },
  );
  const { outcomes, allWebhookOutcomes } = rememberingOutcomes(createInMemoryWebhookOutcomeStore());
  return {
    connector,
    retryLimit: settings.retryLimit,
    sources: harness.sourceReader ?? createRefusingSourceReader(),
    ...remembering(createInMemorySendRequestStore()),
    inbox: createInMemoryWebhookInbox(outcomes),
    outcomes,
    allWebhookOutcomes,
  };
}
