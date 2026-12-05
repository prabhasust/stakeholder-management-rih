// Test harness for the Outlook connectors (CON-02, CON-03), after document-store-harness.ts: both Outlook mocks on one
// run manager, one run each, and the connectors pointed at them in simulated mode. `as(userId)` gives the call context
// of a seeded hub user with that user's own run token. Every helper reads what a caller sees or what a mock holds; the
// one look inside a connector is `onSend`, which a test uses to change a reply or a fault as a request leaves.
import { readFileSync } from "node:fs";
import { createOutlookCalendarConnector } from "../../connectors/outlook-calendar";
import type { CalendarPort } from "../../connectors/outlook-calendar/port";
import type { OutlookCalendarOptions } from "../../connectors/outlook-calendar/settings";
import { createOutlookMailConnector } from "../../connectors/outlook-mail";
import type { CallContext, MailPort } from "../../connectors/outlook-mail/port";
import type { OutlookMailOptions } from "../../connectors/outlook-mail/settings";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import type { CalendarStore } from "../../mocks/outlook-calendar/calendar-store";
import { createOutlookCalendarMock, type OutlookCalendarMock } from "../../mocks/outlook-calendar/server";
import type { EngineEvent } from "../../mocks/shared/engine-event";
import { handleEngineEvent } from "../../mocks/shared/engine-intake-registry";
import { createOutlookMailMock, type OutlookMailMock, type OutlookRun } from "../../mocks/outlook-mail/server";
import { MockRunManager, type RunClock } from "../../mocks/shared/run-manager";
import type { SeedRecord } from "../support/outlook-seed-files";
import { isFixture, readJson, readSeed } from "../support/outlook-seed-files";

/** The pack's anchor T: every run starts there, so seeded times are as written in the seed. */
export const ANCHOR = new Date(`${readJson<{ calendarAnchorT: string }>("data/synthetic/generated/pack.json").calendarAnchorT}T00:00:00Z`);
export const CAST_TO_HUB_USER = readJson<{ outlook: { castToHubUser: Record<string, string> } }>("data/synthetic/config/pack.json").outlook.castToHubUser;

export interface RunningOutlookMock<Mock> {
  mock: Mock;
  run: OutlookRun;
  /** The Graph base address, ending in `/v1.0`. */
  baseUrl: string;
}

/** What a request leaving a connector looks like to `onSend`. */
export interface SentRequest {
  method: string;
  path: string;
  requestIdentifier: string;
  /** The JSON body, after the connector's data-class filter; only subscription requests have one. */
  json?: unknown;
}

export interface OutlookHarness {
  manager: MockRunManager;
  certificatePem: string;
  mail: RunningOutlookMock<OutlookMailMock>;
  calendar: RunningOutlookMock<OutlookCalendarMock>;
  mailConnector: MailPort;
  calendarConnector: CalendarPort;
  diagnostics: ConnectorDiagnostic[];
  /** A seeded hub user's call context on the mail mock, with that user's own run token. */
  as(userId: string, requestIdentifier?: string): CallContext;
  /** The same on the calendar mock, which issues its own run tokens. */
  asOnCalendar(userId: string, requestIdentifier?: string): CallContext;
  /** The mail mock's request log for the run. */
  mailLog(): ReturnType<OutlookMailMock["requestLog"]>;
  /** The calendar mock's request log for the run. */
  calendarLog(): ReturnType<OutlookCalendarMock["requestLog"]>;
  /** Called as each connector request leaves (mail and calendar); may return a reply to use instead of the mock's. */
  onSend: ((request: SentRequest) => unknown) | undefined;
  close(): Promise<void>;
}

export interface OutlookHarnessOptions {
  mail?: Partial<OutlookMailOptions>;
  calendar?: Partial<OutlookCalendarOptions>;
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
  /** The run clock (subscription expiry); the real clock when not given. */
  time?: RunClock;
  /** Where both runs start on the simulated timeline; the pack's anchor T when not given. */
  simulationNow?: Date;
}

let requestCounter = 0;
/** A request identifier the mocks keep (letters, digits and hyphens). */
export function newRequestId(label = "req"): string {
  requestCounter += 1;
  return `${label}-${String(requestCounter).padStart(6, "0")}`;
}

/**
 * Wraps a connector's Graph client so a test sees each request as it leaves and may answer it itself. This is the one
 * place the harness looks inside a connector.
 */
export function watchClient(connector: unknown, onSend: () => ((request: SentRequest) => unknown) | undefined): void {
  const client = (connector as { client: { send: (request: SentRequest) => Promise<unknown> } }).client;
  const send = client.send.bind(client);
  client.send = async (request) => {
    const stubbed = onSend()?.(request);
    return stubbed === undefined ? send(request) : stubbed;
  };
}

export async function startOutlookHarness(options: OutlookHarnessOptions = {}): Promise<OutlookHarness> {
  const manager = new MockRunManager(100, { time: options.time });
  const timing = { slowDelayMilliseconds: options.slowDelayMilliseconds, retryAfterSeconds: options.retryAfterSeconds };
  const mailMock = createOutlookMailMock({ manager, ...timing });
  const calendarMock = createOutlookCalendarMock({ manager, ...timing });
  const mailListening = await mailMock.listen(0);
  const calendarListening = await calendarMock.listen(0);
  const certificatePem = readFileSync(".local/tls/cert.pem", "utf8");
  const simulationNow = options.simulationNow ?? ANCHOR;
  const mail = { mock: mailMock, run: mailMock.createRun({ simulationNow }), baseUrl: `${mailListening.url}/v1.0` };
  const calendar = { mock: calendarMock, run: calendarMock.createRun({ simulationNow }), baseUrl: `${calendarListening.url}/v1.0` };
  const diagnostics: ConnectorDiagnostic[] = [];
  const mailConnector = createOutlookMailConnector({
    environment: "developer", mode: "simulated", simulatedUrl: mail.baseUrl, processingLocation: "Australia",
    caCertificatePem: certificatePem, onDiagnostic: (diagnostic) => diagnostics.push(diagnostic), ...options.mail,
  });
  const calendarConnector = createOutlookCalendarConnector({
    environment: "developer", mode: "simulated", simulatedUrl: calendar.baseUrl, processingLocation: "Australia",
    // No receiver listens here; the subscription tests (T028) give their own receiving address.
    notificationAddress: "https://127.0.0.1:9/outlook/notifications",
    caCertificatePem: certificatePem, onDiagnostic: (diagnostic) => diagnostics.push(diagnostic), ...options.calendar,
  });
  const contextOf = (run: OutlookRun, userId: string, requestIdentifier: string): CallContext => {
    const userToken = run.tokens[userId];
    if (!userToken) throw new Error(`The run has no token for ${userId}.`);
    return { identity: { kind: "signed-in", reference: userId }, userToken, requestContext: { requestIdentifier } };
  };
  const harness: OutlookHarness = {
    manager, certificatePem, mail, calendar, mailConnector, calendarConnector, diagnostics,
    onSend: undefined,
    as: (userId, requestIdentifier = newRequestId()) => contextOf(mail.run, userId, requestIdentifier),
    asOnCalendar: (userId, requestIdentifier = newRequestId()) => contextOf(calendar.run, userId, requestIdentifier),
    mailLog: () => mailMock.requestLog(mail.run.runId),
    calendarLog: () => calendarMock.requestLog(calendar.run.runId),
    async close() {
      await mailListening.close();
      await calendarListening.close();
    },
  };
  watchClient(mailConnector, () => harness.onSend);
  watchClient(calendarConnector, () => harness.onSend);
  return harness;
}

/** Plays one scenario-engine event into the harness's calendar run, as F-043's engine does. */
export function playOnCalendar(harness: OutlookHarness, event: EngineEvent): ReturnType<typeof handleEngineEvent> {
  return handleEngineEvent(harness.manager.intakeRegistry, { runId: harness.calendar.run.runId, systemId: "SYS-021", event });
}

/**
 * The calendar run's in-process store: a person changing an event in Outlook by hand (A-T1). The engine has no
 * cancel action, so a cancellation is made here too. A change made here is read back by `readChanges` but is not
 * notified; `mock.removeEvent` notifies.
 */
export function calendarStoreOf(harness: OutlookHarness): CalendarStore {
  return harness.manager.getBackendState<CalendarStore>(harness.calendar.run.runId) as CalendarStore;
}

/** A `calendar.invite` the engine plays: a new meeting for the engager the cast id names, at the given time. */
export function inviteFor(castId: string, meetingId: string, at: Date): EngineEvent {
  return {
    requestIdentifier: `invite-${meetingId}`, scenarioRunId: "run-outlook-tests", stepIndex: 0, eventType: "calendar.invite", action: "invite",
    simulatedTime: at.toISOString(),
    people: [
      { role: "organiser", personId: "GOV-001", address: "gov-001@gov-sim.example" },
      { role: "attendee", personId: castId, address: `${castId.toLowerCase()}@evo-sim.example` },
    ],
    items: [{ itemId: meetingId, dataClass: "general", scope: "network", sensitivity: "general", simulatedMarking: true, content: { subject: `Synthetic meeting ${meetingId}`, body: "SIMULATED DATA" } }],
    references: { meeting: meetingId },
  };
}

/** A `calendar.invite` reschedule of a meeting the engine played, to a new start. */
export function rescheduleOf(meetingId: string, to: Date): EngineEvent {
  return {
    requestIdentifier: `reschedule-${meetingId}`, scenarioRunId: "run-outlook-tests", stepIndex: 1, eventType: "calendar.invite", action: "reschedule",
    simulatedTime: to.toISOString(), people: [], items: [], references: { meeting: meetingId }, details: { new_at: to.toISOString() },
  };
}

/**
 * A short wait between calls in a loop of reads by one user, so the loop stays under the mock's own throttle (30
 * requests per user per second, OM-06) and a test about access never fails for throttling instead.
 */
export const pace = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 80));

/** The mail seed's records, fault fixtures left out. */
export function mailRecords(): SeedRecord[] {
  return readSeed("sys-002").records.filter((record) => !isFixture(record));
}

/** The calendar seed's records, fault fixtures left out. */
export function calendarRecords(): SeedRecord[] {
  return readSeed("sys-021").records.filter((record) => !isFixture(record));
}

/** The Graph id of a seed record: the reference a caller passes. */
export const graphIdOf = (record: SeedRecord): string => String(record.realInterfaceForm.id);
