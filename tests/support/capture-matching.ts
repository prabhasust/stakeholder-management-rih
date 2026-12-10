// What F-018's calendar matching tests share (TS-11 to TS-17): the seeded engagers, the stored rows matching writes,
// and a matching run called below the door, on the started system's own mocks. Calling below the door lets a test set
// the hub's time, hand matching other token groups, or stand between it and the calendar. Test code only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createOutlookCalendarConnector } from "../../connectors/outlook-calendar";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { currentDecision, runMatching, setDecision, type RunContext } from "../../services/bff/src/capture/calendar-matching";
import { createCalendarGateway, type UserCalendar } from "../../services/bff/src/outlook/calendar-gateway";
import type { StartedSystem } from "../helpers/started-system";
import { captureUserOn, storedItemsOf } from "./capture-calls";
import { eventsOf } from "./capture-pack-seeds";
import { readerAs } from "./capture-reader";
import { createInMemorySecurityEventOutbox } from "./in-memory-elevation-store";
import type { RegisterStoreHarness } from "./register-store-harness";

/** The pack's engager01 (EVO-007): network, cleared to sensitive, opted in since T - 30 days. */
export const ENGAGER01 = "0e5a1000-0000-5000-8000-765948ae7c71";
/** The pack's engager who has not opted in (EVO-002): "engager07" of IT-07. */
export const NOT_OPTED_IN = "0e5a1000-0000-5000-8000-0dbfa36b48b1";

export function seededUser(hubUserId: string): SeededUser {
  const found = seededUsers().find((user) => user.hubUserId === hubUserId);
  if (!found) throw new Error(`No seeded user ${hubUserId}.`);
  return found;
}

/** The user's sign-in address, which is also their address on meetings in the pack. */
export function addressOf(hubUserId: string): string {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-001.json", "utf8")) as {
    records: Array<{ mockSeedForm: { id?: string; userPrincipalName?: string } }>;
  };
  const account = seed.records.find((record) => record.mockSeedForm.id === hubUserId);
  return String(account?.mockSeedForm.userPrincipalName);
}

/** The user's own calendar on the started calendar mock, through the real connector. */
export function calendarAs(system: StartedSystem, hubUserId: string, requestId: string = randomUUID()): UserCalendar {
  const mock = system.outlook.calendar;
  const connector = createOutlookCalendarConnector({
    environment: "developer", mode: "simulated", simulatedUrl: mock.baseUrl, processingLocation: "Australia",
    caCertificatePem: mock.certificatePem, notificationAddress: "https://127.0.0.1/no-notifications",
  });
  return createCalendarGateway(connector, () => mock.tokens[hubUserId]).forUser({ reference: hubUserId, token: "" }, requestId);
}

type ListEvents = UserCalendar["listEvents"];

/** The real calendar with its list call wrapped: to record, hold or change what matching is given. */
export function calendarWithList(
  system: StartedSystem, hubUserId: string, list: (input: Parameters<ListEvents>[0], real: ListEvents) => ReturnType<ListEvents>,
): UserCalendar {
  const real = calendarAs(system, hubUserId);
  return { ...real, listEvents: (input) => list(input, real.listEvents) };
}

/** A gate a test holds a call at, and opens when it has done what it wanted meanwhile. */
export function gate() {
  let open: () => void = () => undefined;
  let arrived: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => { open = resolve; });
  const reached = new Promise<void>((resolve) => { arrived = resolve; });
  return { open: () => open(), reached, hold: () => { arrived(); return opened; } };
}

/** The stored reference of a case's meeting in one user's calendar. */
export function meetingOf(caseId: string, userId: string = ENGAGER01): string {
  const found = eventsOf(caseId).find((entry) => entry.owner === userId);
  if (!found) throw new Error(`${caseId} has no meeting for ${userId}.`);
  return found.event.id;
}

export interface MatchingOptions {
  now?: Date;
  /** Stands in for the user's token groups, to show the same user with other access. */
  groupIds?: string[];
  calendar?: UserCalendar;
}

/** One user's calendar matching below the door. Each call is a new request with a new reader. */
export function matchingAs(system: StartedSystem, hubUserId: string) {
  const securityEvents = createInMemorySecurityEventOutbox();
  const context = (options: MatchingOptions = {}): RunContext => ({
    reader: readerAs({ running: system.recordsMock } as unknown as RegisterStoreHarness, seededUser(hubUserId), options.groupIds),
    switchedOn: true,
    now: options.now ?? new Date(),
    userAddress: addressOf(hubUserId),
    calendar: options.calendar ?? calendarAs(system, hubUserId),
    securityEvents,
  });
  return {
    run: (options?: MatchingOptions) => runMatching(context(options)),
    set: (state: "on" | "off", options?: MatchingOptions) => setDecision(context(options), state),
    decision: (options?: MatchingOptions) => currentDecision(context(options)),
    events: async () => (await securityEvents.listDue(new Date(8.64e15))).map((entry) => entry.event),
  };
}

const rowsOfUser = (system: StartedSystem, entitySet: string, userId: string) =>
  system.records.readRows(entitySet).filter((row) => row._srih_user_value === userId || row.srih_user === userId);

export const optInRows = (system: StartedSystem, userId: string) => rowsOfUser(system, "srih_calendaroptins", userId);
export const readPointRows = (system: StartedSystem, userId: string) => rowsOfUser(system, "srih_calendarreadpoints", userId);
export const rateRows = (system: StartedSystem, userId: string) => rowsOfUser(system, "srih_capturerates", userId);
export const liveRows = <Row extends { statecode?: unknown }>(rows: Row[]) => rows.filter((row) => row.statecode !== 1);

/** The user's stored items for one source reference. */
export const itemsFor = (system: StartedSystem, userId: string, reference: string) =>
  storedItemsOf(system, userId).filter((row) => row.srih_sourcereference === reference);

/** Where a stored item says it came from. */
export const originOf = (row: Record<string, unknown>): string =>
  (JSON.parse(String(row.srih_proposedsummaryandfields)) as { origin: string }).origin;

/** The session tick's matching request over HTTP, as the web app sends it. */
export async function runOverHttp(system: StartedSystem, userId: string) {
  const user = await captureUserOn(system, userId);
  return user.post("/calendar-matching/runs", undefined, { "idempotency-key": randomUUID() });
}
