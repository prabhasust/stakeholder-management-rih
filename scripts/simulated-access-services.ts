// F-006's access services for a backend started on a developer workstation in simulated mode (T120; FR-011,
// quickstart §4). It lives in scripts/, not services/, because it reads the records mock's run: product code never
// imports a mock. Constitution 1.2.0 P6: the store is called as the signed-in user, with that user's own mock token;
// the backend service identity is used for two things only, writing access log entries and the count-only query of
// the impact preview. Outside simulated mode nothing is built, so every F-006 route answers 503 (fail closed). The
// sandbox token source, the on-behalf-of exchange, is not built here (implementation-notes round 4 item 9).
import { randomUUID } from "node:crypto";
import { createServiceCallContext } from "../connectors/record-store/port";
import { RecordStoreConnector } from "../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS, type RecordStoreConnectorSettings } from "../connectors/record-store/settings";
import { seededUsers } from "../data/synthetic/seeded-users";
import type { OutlookCalendarMock } from "../mocks/outlook-calendar/server";
import type { OutlookMailMock } from "../mocks/outlook-mail/server";
import type { RecordStoreRun } from "../mocks/record-store/server";
import { createAccessLog } from "../services/bff/src/access/access-log";
import { createOutboxSecurityEventSender } from "../services/bff/src/access/security-event-outbox-sender";
import { sendAccessEvents } from "../services/bff/src/access/security-events";
import type { BackendAccessServices } from "../services/bff/src/api/me-access-route";
import type { EnvironmentProfile } from "../services/bff/src/config/environment-profile";
import { createRecordsGateway } from "../services/bff/src/records/records-gateway";
import { createInMemorySecurityEventOutbox } from "../tests/support/in-memory-elevation-store";

/** The backend's own reference for its service identity, as the access log names it. */
const SERVICE_IDENTITY_REFERENCE = "BFF-SERVICE-IDENTITY";

/** What the start knows about the records mock it started. */
export interface StartedRecordsMock {
  baseUrl: string;
  /** The mock's throw-away certificate: CON-08 trusts this one server and nothing else. */
  certificatePem: string;
  /**
   * The run made at start: one token per seeded hub user, and the backend service persona's token. F-014 adds the
   * directory sync identity's token, read only by the internal-people sync (IPS-03).
   */
  run: Pick<RecordStoreRun, "tokens" | "serviceToken" | "directorySyncToken">;
}

/** One started Outlook mock (F-017): the mock, its run, one delegated token per seeded hub user, and its address. */
export interface StartedOutlookMock<Mock> {
  mock: Mock;
  runId: string;
  tokens: Record<string, string>;
  /** The Graph base address, ending in `/v1.0`. */
  baseUrl: string;
  /** The mock's throw-away certificate: the Outlook connectors trust this one server and nothing else. */
  certificatePem: string;
}

/** What the start knows about the two Outlook mocks it started (F-017 T019). */
export interface StartedOutlookMocks {
  mail: StartedOutlookMock<OutlookMailMock>;
  calendar: StartedOutlookMock<OutlookCalendarMock>;
}

/** The token a signed-in user's mail or calendar call carries in simulated mode, and the mock-only kind header. */
export interface OutlookMockTokens {
  /** Always `delegated`: the user's own access, never an application-wide one (DEC-F017-16, MS-03). */
  tokenKind: "delegated";
  mailTokenFor(claims: { oid: string }): string | undefined;
  calendarTokenFor(claims: { oid: string }): string | undefined;
}

/**
 * F-017 (DEC-F017-16): maps the F-004 token's `oid`, which is the seeded hub user id, to that user's own mail and
 * calendar mock run token. A user with no token gets none, so the call fails closed. Undefined outside simulated mode,
 * so no mock token can reach a sandbox or client service.
 */
export function createSimulatedOutlookTokens(mode: EnvironmentProfile["mode"], outlook: StartedOutlookMocks): OutlookMockTokens | undefined {
  if (mode !== "simulated") return undefined;
  return {
    tokenKind: "delegated",
    // Own entries only: an `oid` such as `constructor` must find no token, not an inherited value.
    mailTokenFor: (claims) => (Object.hasOwn(outlook.mail.tokens, claims.oid) ? outlook.mail.tokens[claims.oid] : undefined),
    calendarTokenFor: (claims) => (Object.hasOwn(outlook.calendar.tokens, claims.oid) ? outlook.calendar.tokens[claims.oid] : undefined),
  };
}

/**
 * Builds the backend's access services over the records mock. Returns undefined for any mode other than
 * `simulated`, so nothing that holds a mock token can reach a sandbox or client backend.
 */
export function createSimulatedAccessServices(
  mode: EnvironmentProfile["mode"],
  records: StartedRecordsMock,
  /** F-013 (FR-033): where CON-08's one payload-free diagnostic per call goes; nothing is written when absent. */
  onDiagnostic?: RecordStoreConnectorSettings["onDiagnostic"],
): BackendAccessServices | undefined {
  if (mode !== "simulated") return undefined;
  const connector = new RecordStoreConnector({
    ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: records.baseUrl, caCertificatePem: records.certificatePem, onDiagnostic,
  });
  // A log append carries its entry's request id (T102); a count gets a new one.
  const serviceContext = (requestId: string = randomUUID()) =>
    createServiceCallContext(SERVICE_IDENTITY_REFERENCE, records.run.serviceToken, { requestIdentifier: requestId });
  // ASSUMPTION: in this start the security events are queued in an outbox held in this process. F-008's dispatcher
  // and its SYS-011 mock are started by the simulation start, not by this one, so nothing sends them on.
  const eventSender = createOutboxSecurityEventSender(createInMemorySecurityEventOutbox(), { now: () => new Date() });
  return {
    gateway: createRecordsGateway(connector),
    // The signed-in user's own token: the run's mock token for that user, or none, and then the request fails closed.
    storeTokenFor: (claims) => records.run.tokens[claims.oid],
    accessLog: createAccessLog({ store: connector, serviceContext, newId: randomUUID }),
    sendEvents: (facts) => sendAccessEvents({
      sender: eventSender, clock: { now: () => new Date() }, writeDiagnostic: (line) => { process.stdout.write(`${line}\n`); },
    }, facts),
    countRecords: (table, cell) => connector.countRecords(serviceContext(), table, cell),
    // In simulated mode the impact preview counts the seeded hub users (me-access-route.ts `impactUsers`).
    impactUsers: seededUsers().map((user) => ({ groupIds: user.groupIds })),
    scopeChanges: connector,
    accessLogEntries: connector,
    // F-014: the hierarchy queries and change sets, as the signed-in user (CR-F014-01).
    registerStore: connector,
  };
}
