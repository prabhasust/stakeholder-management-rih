// The backend with F-006's access services, for the route tests (T039, T042, T065, T067), and startAccessRecords:
// AccessControlledRecords alone over the records mock, for the visibility tests (T051 to T054). The token check is a fake verifier that
// gives each seeded user's claims (their object id and groups, as the identity seed holds them): F-004's own tests
// prove the real verifier, and the real identity seed cannot be served until a person records its review
// (GEN-005, FR-033). The records mock is real: the settings are read as the user with their own mock token, and the
// access log is appended with the run's service token, so `createdby` is the service identity's id. Synthetic data only.
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { createServiceCallContext } from "../../connectors/record-store/port";
import { DEFAULT_CONNECTOR_SETTINGS, type RecordStoreConnectorSettings } from "../../connectors/record-store/settings";
import { seededUsers, type SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { createAccessControlledRecords, type AccessControlledRecords } from "../../services/bff/src/access/access-controlled-records";
import { createAccessLog } from "../../services/bff/src/access/access-log";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import type { AccessEventFacts } from "../../services/bff/src/access/security-events";
import type { TokenVerifier, UnverifiedToken, VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { TokenRefused } from "../../services/bff/src/auth/token-verifier";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { randomUUID } from "node:crypto";
import { startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { startRecordsMock, type RunningRecordsMock, type StartOptions } from "./records-mock-client";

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
  /** AccessControlledRecords over the same mock as the backend, so a settings change made through a route shows here. */
  recordsFor(user: Pick<SeededHubUserEntry, "hubUserId" | "groupIds">): AccessControlledRecords;
  /** Sets the mock's fault mode when the next count is asked, after the settings were read (T067). */
  faultCountsWith(mode: FaultMode): void;
  /** The count calls asked since the last faultCountsWith. */
  countCalls(): number;
  close(): Promise<void>;
}

export interface AccessBackendOptions {
  mock?: StartOptions;
  connector?: Partial<RecordStoreConnectorSettings>;
  /** The users the impact preview counts; null as in production. Defaults to the seeded users (simulated mode). */
  impactUsers?: readonly { groupIds: string[] }[] | null;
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

export async function startAccessRecords(): Promise<AccessRecordsWorld> {
  const records = await startRecordsMock();
  const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: records.baseUrl, caCertificatePem: records.certificatePem });
  const events: AccessEventFacts[] = [];
  const diagnostics: string[] = [];
  const access = createAccessControlledRecords({
    gateway: createRecordsGateway(connector),
    settingsReader: createAccessSettingsReader(),
    accessLog: createAccessLog({
      store: connector,
      serviceContext: () => createServiceCallContext("BFF-SERVICE-IDENTITY", records.run.serviceToken, { requestIdentifier: randomUUID() }),
      newId: randomUUID,
    }),
    sendEvents: async (facts) => { events.push(facts); },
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

export async function startAccessBackend(options: AccessBackendOptions = {}): Promise<AccessBackend> {
  const records = await startRecordsMock(options.mock);
  const connector = new RecordStoreConnector({
    ...DEFAULT_CONNECTOR_SETTINGS, ...options.connector, baseUrl: records.baseUrl, caCertificatePem: records.certificatePem,
  });
  const events: AccessEventFacts[] = [];
  const serviceContext = () => createServiceCallContext("BFF-SERVICE-IDENTITY", records.run.serviceToken, { requestIdentifier: randomUUID() });
  const gateway = createRecordsGateway(connector);
  const accessLog = createAccessLog({ store: connector, serviceContext, newId: randomUUID });
  const sendEvents = async (facts: AccessEventFacts) => { events.push(facts); };
  let countFault: FaultMode | undefined;
  let countCalls = 0;
  const backend = await startBackendForTest({
    verifier: new FakeClaimsVerifier(),
    // The route suites send every seeded user through each route from one address; F-004's own tests prove the limit.
    changeProfile: (profile) => { profile.backend.rateLimit = { requests: 10_000, unit: "minute" }; },
    access: {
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
    },
  });
  const access = createAccessControlledRecords({
    gateway, settingsReader: createAccessSettingsReader(), accessLog, sendEvents, diagnostics: createAccessDiagnostics(() => undefined),
  });
  return {
    backend, records, events,
    recordsFor: (user) => access.forCaller({
      objectId: user.hubUserId, tokenGroups: user.groupIds, requestId: randomUUID(),
      signedInUser: { reference: user.hubUserId, token: records.run.tokens[user.hubUserId] },
    }),
    faultCountsWith: (mode) => { countFault = mode; countCalls = 0; },
    countCalls: () => countCalls,
    close: async () => { await backend.close(); await records.close(); },
  };
}
