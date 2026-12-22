// The backend with F-006's access services, for the route tests (T039, T042, T065, T067), and startAccessRecords:
// AccessControlledRecords alone over the records mock, for the visibility tests (T051 to T054). The token check is a fake verifier that
// gives each seeded user's claims (their object id and groups, as the identity seed holds them): F-004's own tests
// prove the real verifier, and the real identity seed cannot be served until a person records its review
// (GEN-005, FR-033). The records mock is real: the settings are read as the user with their own mock token, and the
// access log is appended with the run's service token, so `createdby` is the service identity's id. Synthetic data only.
import { SCOPE_CHANGE_ACTION } from "../../connectors/record-store/mapping";
import { RecordStoreConnector, type WebApiSender } from "../../connectors/record-store/record-store-connector";
import { createServiceCallContext, type ScopeChangePort } from "../../connectors/record-store/port";
import { WebApiClient } from "../../connectors/record-store/web-api-client";
import { DEFAULT_CONNECTOR_SETTINGS, type RecordStoreConnectorSettings } from "../../connectors/record-store/settings";
import { seededUsers, type SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { createAccessControlledRecords, type AccessControlledRecords } from "../../services/bff/src/access/access-controlled-records";
import { createAccessLog, type AccessLog } from "../../services/bff/src/access/access-log";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import type { BackendAccessServices } from "../../services/bff/src/api/me-access-route";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import type { AccessEventFacts } from "../../services/bff/src/access/security-events";
import type { TokenVerifier, UnverifiedToken, VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { TokenRefused } from "../../services/bff/src/auth/token-verifier";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { randomUUID } from "node:crypto";
import { startBackendForTest, type BackendHarness, type BackendOptions as HarnessOptions } from "../helpers/backend-harness";
import { startRecordsMock, type RunningRecordsMock, type StartOptions } from "./records-mock-client";

type ProfileJson = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the test changes nested profile settings

/**
 * Raises the shared simulated fixture (profile 1.1.0, which F-010's tests pin) to profile 1.2.0 for the F-006 route
 * suites: 1.1.0 plus `identity.repairAdministratorGroupId`, set to the hub administrator group (DEC-F006-10; pr
 * feedback 1 item C). The group is found by its role in the fixture's own mapping, so no group id is written here.
 */
export function raiseToRepairProfile(profile: ProfileJson): void {
  const administrators = (profile.identity.hubGroupRoles as Array<{ groupId: string; roles: string[] }>)
    .find((entry) => entry.roles.length === 1 && entry.roles[0] === "hub_administrator");
  if (!administrators) throw new Error("The simulated fixture has no hub administrator group to name as the repair group.");
  profile.schemaVersion = "1.2.0";
  // The shared fixture is a 1.4.0 profile (F-050); trustStrip belongs to 1.4.0 only, so a 1.2.0 profile has none.
  delete profile.trustStrip;
  profile.identity.repairAdministratorGroupId = administrators.groupId;
}

/** A token here is `fake.<payload>.sig`; the payload is the claims as base64url JSON. */
export function fakeTokenFor(user: Pick<SeededHubUserEntry, "hubUserId" | "groupIds">, extra: Partial<VerifiedClaims> = {}): string {
  const claims: VerifiedClaims = {
    oid: user.hubUserId, tid: "00000000-0000-4000-8000-00000000e001", name: "Synthetic user",
    preferred_username: "synthetic.user@evo-sim.example", scp: "access_as_user", groups: [...user.groupIds], ...extra,
  };
  return `fake.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.sig`;
}

/** Accepts every fake token and returns its claims: the route under test, not the token check, is what is proved. */
export class FakeClaimsVerifier implements TokenVerifier {
  public inspect(): UnverifiedToken {
    return { header: {}, claims: {} };
  }
  public async verify(jwt: string): Promise<VerifiedClaims> {
    const [, payload] = jwt.split(".");
    try {
      return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as VerifiedClaims;
    } catch {
      throw new TokenRefused("token_malformed");
    }
  }
  public async isReady(): Promise<boolean> {
    return true;
  }
}

export interface AccessBackend {
  backend: BackendHarness;
  records: RunningRecordsMock;
  events: AccessEventFacts[];
  /**
   * AccessControlledRecords over the same mock as the backend, so a settings change made through a route shows here.
   * A test that finds its entries by request id passes one; otherwise a new one is made.
   */
  recordsFor(user: Pick<SeededHubUserEntry, "hubUserId" | "groupIds">, requestId?: string): AccessControlledRecords;
  /** The backend's own access log, so a test can hold an entry as a repair with the log down does (T-FC-02). */
  accessLog: AccessLog;
  /** Sets the mock's fault mode when the next count is asked, after the settings were read (T067). */
  faultCountsWith(mode: FaultMode): void;
  /** The count calls asked since the last faultCountsWith. */
  countCalls(): number;
  /**
   * Sets the mock's fault mode just before the next scope change is sent, after the settings and the record were read,
   * and clears it once that call returns (T068).
   */
  faultScopeChangesWith(mode: FaultMode): void;
  /** How many times CON-08 sent the bound action to the mock since the backend started, repeats included (T068). */
  scopeChangeSends(): number;
  /** F-029: every call the backend's store connector has sent to the records mock since the start, reads and writes. */
  storeCalls(): number;
  close(): Promise<void>;
}

export interface AccessBackendOptions {
  mock?: StartOptions;
  connector?: Partial<RecordStoreConnectorSettings>;
  /** The users the impact preview counts; null as in production. Defaults to the seeded users (simulated mode). */
  impactUsers?: readonly { groupIds: string[] }[] | null;
  /** F-029: changes the profile JSON after the repair-profile step, e.g. to raise it to 1.5.0 or set a rate limit. */
  changeProfile?: (profile: ProfileJson) => void;
  /** F-029: more of the server's own options (assistant, outbox, elevation, Power App list). */
  serverOptions?: HarnessOptions["serverOptions"];
  /** F-029: builds the assistant services (CON-11 and the user's assistant token) over this backend's access services. */
  assistantFor?: (access: BackendAccessServices) => NonNullable<HarnessOptions["serverOptions"]>["assistant"];
}

/** AccessControlledRecords over the real records mock, as any seeded user (T051 to T054). */
export interface AccessRecordsWorld {
  records: RunningRecordsMock;
  events: AccessEventFacts[];
  /** The payload-free diagnostic lines written. */
  diagnostics: string[];
  recordsFor(user: Pick<SeededHubUserEntry, "hubUserId" | "groupIds">): AccessControlledRecords;
  close(): Promise<void>;
}

/** `eventsFail`: the event sender rejects every send, as an outbox that cannot be reached does (T085, T-EVT-02). */
export async function startAccessRecords(options: { eventsFail?: boolean } = {}): Promise<AccessRecordsWorld> {
  const records = await startRecordsMock();
  const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: records.baseUrl, caCertificatePem: records.certificatePem });
  const events: AccessEventFacts[] = [];
  const diagnostics: string[] = [];
  const access = createAccessControlledRecords({
    gateway: createRecordsGateway(connector),
    settingsReader: createAccessSettingsReader(),
    accessLog: createAccessLog({
      store: connector,
      serviceContext: (requestId) => createServiceCallContext("BFF-SERVICE-IDENTITY", records.run.serviceToken, { requestIdentifier: requestId ?? randomUUID() }),
      newId: randomUUID,
    }),
    sendEvents: async (facts) => {
      if (options.eventsFail) throw new Error("Synthetic outbox unreachable");
      events.push(facts);
    },
    diagnostics: createAccessDiagnostics((line) => diagnostics.push(line)),
  });
  return {
    records, events, diagnostics,
    recordsFor: (user) => access.forCaller({
      objectId: user.hubUserId, tokenGroups: user.groupIds, requestId: randomUUID(),
      signedInUser: { reference: user.hubUserId, token: records.run.tokens[user.hubUserId] },
    }),
    close: () => records.close(),
  };
}

/** A Web API client that counts the bound actions it sends, so a test can prove the action is never repeated. */
function countingClient(settings: RecordStoreConnectorSettings): { client: WebApiSender; actionSends: () => number; allSends: () => number } {
  const webApi = new WebApiClient(settings);
  let sends = 0;
  let everySend = 0;
  const client: WebApiSender = {
    originText: webApi.originText,
    send: (request) => {
      everySend += 1;
      if (request.path.endsWith(SCOPE_CHANGE_ACTION)) sends += 1;
      return webApi.send(request);
    },
  };
  return { client, actionSends: () => sends, allSends: () => everySend };
}

export async function startAccessBackend(options: AccessBackendOptions = {}): Promise<AccessBackend> {
  const records = await startRecordsMock(options.mock);
  const settings: RecordStoreConnectorSettings = {
    ...DEFAULT_CONNECTOR_SETTINGS, ...options.connector, baseUrl: records.baseUrl, caCertificatePem: records.certificatePem,
  };
  const { client, actionSends, allSends } = countingClient(settings);
  const connector = new RecordStoreConnector(settings, undefined, client);
  let scopeChangeFault: FaultMode | undefined;
  const scopeChanges: ScopeChangePort = {
    changeScopeAndSensitivity: async (...call) => {
      const fault = scopeChangeFault;
      scopeChangeFault = undefined;
      if (fault !== undefined) records.setFault(fault);
      const result = await connector.changeScopeAndSensitivity(...call);
      if (fault !== undefined) records.setFault("none");
      return result;
    },
  };
  const events: AccessEventFacts[] = [];
  // The service identity's context; an access log append carries its entry's request id (T102), a count a new one.
  const serviceContext = (requestId: string = randomUUID()) =>
    createServiceCallContext("BFF-SERVICE-IDENTITY", records.run.serviceToken, { requestIdentifier: requestId });
  const gateway = createRecordsGateway(connector);
  const accessLog = createAccessLog({ store: connector, serviceContext, newId: randomUUID });
  const sendEvents = async (facts: AccessEventFacts) => { events.push(facts); };
  let countFault: FaultMode | undefined;
  let countCalls = 0;
  const accessServices: BackendAccessServices = {
    gateway,
    // In simulated mode the user's store token is the run's mock token for that user.
    storeTokenFor: (claims) => records.run.tokens[claims.oid],
    accessLog,
    sendEvents,
    countRecords: (table, cell) => {
      countCalls += 1;
      if (countFault !== undefined) { records.setFault(countFault); countFault = undefined; }
      return connector.countRecords(serviceContext(), table, cell);
    },
    impactUsers: options.impactUsers === undefined ? seededUsers().map((user) => ({ groupIds: user.groupIds })) : options.impactUsers,
    scopeChanges,
    accessLogEntries: connector,
  };
  const backend = await startBackendForTest({
    verifier: new FakeClaimsVerifier(),
    // The route suites send every seeded user through each route from one address; F-004's own tests prove the limit.
    changeProfile: (profile) => {
      profile.backend.rateLimit = { requests: 10_000, unit: "minute" };
      raiseToRepairProfile(profile);
      options.changeProfile?.(profile);
    },
    // F-029: `assistantFor` builds the assistant services over the access services this backend holds (they need its gateway).
    serverOptions: { ...options.serverOptions, ...(options.assistantFor ? { assistant: options.assistantFor(accessServices) } : {}) },
    access: accessServices,
  });
  const access = createAccessControlledRecords({
    gateway, settingsReader: createAccessSettingsReader(), accessLog, sendEvents, diagnostics: createAccessDiagnostics(() => undefined),
  });
  return {
    backend, records, events, accessLog,
    recordsFor: (user, requestId = randomUUID()) => access.forCaller({
      objectId: user.hubUserId, tokenGroups: user.groupIds, requestId,
      signedInUser: { reference: user.hubUserId, token: records.run.tokens[user.hubUserId] },
    }),
    faultCountsWith: (mode) => { countFault = mode; countCalls = 0; },
    countCalls: () => countCalls,
    faultScopeChangesWith: (mode) => { scopeChangeFault = mode; },
    scopeChangeSends: actionSends,
    storeCalls: allSends,
    close: async () => { await backend.close(); await records.close(); },
  };
}
