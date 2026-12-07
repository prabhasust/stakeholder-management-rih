// F-017 T028 (T-SUB-01 connector part, T-SUB-03, T-OPT-01, T-OPT-02; FR-009, FR-010, SIM-M365-03): subscriptions are
// made only after the receiving address echoes the check, are renewed before they expire and send nothing after, and
// opting out refuses every read at once; removing a subscription never reports `removed` after a failure.
// Requirement NFR-PRV-03 ("Opt-out shall stop reads at once"): T-OPT-01 and T-OPT-02.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { CallContext, EventWindow, SubscriptionGrant } from "../../connectors/outlook-calendar/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import { ANCHOR, CAST_TO_HUB_USER, calendarRecords, graphIdOf, startOutlookHarness, type OutlookHarness } from "../helpers/outlook-harness";
import { startNotificationReceiver, type NotificationReceiver } from "../support/notification-receiver";

const owner = CAST_TO_HUB_USER["EVO-001"];
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ownEvents = calendarRecords().filter((record) => record.ownerUserId === owner && record.mockSeedForm.privacyMarking === "none");

function valueOf<T>(result: ConnectorResult<T>): T {
  if (result.status !== "success") throw new Error(`Expected success, got ${result.error.category} ${result.error.ruleId ?? ""}`);
  return result.value;
}

/** A harness whose calendar connector sends its address checks and notifications to a fresh receiver. */
async function startWithReceiver(options: Parameters<typeof startOutlookHarness>[0] = {}): Promise<{ harness: OutlookHarness; receiver: NotificationReceiver }> {
  const receiver = await startNotificationReceiver();
  const harness = await startOutlookHarness({ retryAfterSeconds: 1, ...options, calendar: { notificationAddress: receiver.url } });
  receiver.connector = harness.calendarConnector;
  return { harness, receiver };
}

/** The receiver's lookup for these grants, all with the given opt-in state. */
function lookupFor(grants: SubscriptionGrant[], optInState: "opted_in" | "opted_out") {
  const known = new Map(grants.map((grant) => [grant.subscriptionRef, { clientState: String(grant.clientState), optInState }]));
  return async (reference: string) => known.get(reference) ?? null;
}

describe("with the real clock", () => {
  let harness: OutlookHarness;
  let receiver: NotificationReceiver;
  const as = (): CallContext => harness.asOnCalendar(owner);
  beforeAll(async () => { ({ harness, receiver } = await startWithReceiver()); });
  afterAll(async () => {
    await harness.close();
    await receiver.close();
  });

  describe("T-SUB-01 set-up (connector part)", () => {
    it("returns subscriptionRef, expiresAt and a new 43-character client state after the echo", async () => {
      const before = harness.calendar.mock.statusView(harness.calendar.run.runId).activeSubscriptions;
      const grant = valueOf(await harness.calendarConnector.setUpSubscription(as(), { optInState: "opted_in" }));
      expect(grant.subscriptionRef).toMatch(UUID);
      // The run starts at anchor T, and the mock measures expiry on the run's simulated time (D-10).
      expect(Date.parse(grant.expiresAt)).toBeGreaterThan(ANCHOR.getTime());
      expect(grant.clientState).toMatch(/^[A-Za-z0-9_-]{43}$/);
      const again = valueOf(await harness.calendarConnector.setUpSubscription(as(), { optInState: "opted_in" }));
      expect(again.clientState).not.toBe(grant.clientState);
      expect(harness.calendar.mock.statusView(harness.calendar.run.runId).activeSubscriptions).toBe(before + 2);
    });

    it("without the echo → bad_data address_check_failed, and nothing is made", async () => {
      const before = harness.calendar.mock.statusView(harness.calendar.run.runId).activeSubscriptions;
      receiver.connector = undefined;
      try {
        const result = await harness.calendarConnector.setUpSubscription(as(), { optInState: "opted_in" });
        expect(result.status === "failure" && result.error).toMatchObject({ category: "bad_data", ruleId: "address_check_failed" });
      } finally {
        receiver.connector = harness.calendarConnector;
      }
      expect(harness.calendar.mock.statusView(harness.calendar.run.runId).activeSubscriptions).toBe(before);
    });
  });

  describe("T-OPT-01 opt-out refusals", () => {
    const window: EventWindow = { start: new Date(ANCHOR.getTime() - DAY).toISOString(), end: ANCHOR.toISOString() };
    const calls: Array<[string, (optInState: "opted_out" | undefined) => Promise<ConnectorResult<unknown>>]> = [
      ["listEvents", (optInState) => harness.calendarConnector.listEvents(as(), { window, optInState })],
      ["readEvent", (optInState) => harness.calendarConnector.readEvent(as(), { eventRef: graphIdOf(ownEvents[0]), optInState })],
      ["readChanges", (optInState) => harness.calendarConnector.readChanges(as(), { window, changePoint: null, optInState })],
      ["setUpSubscription", (optInState) => harness.calendarConnector.setUpSubscription(as(), { optInState })],
      ["renewSubscription", (optInState) => harness.calendarConnector.renewSubscription(as(), { subscriptionRef: "00000000-0000-4000-8000-000000000000", optInState })],
    ];
    it.each(calls)("%s with opted_out or no opt-in state → forbidden opted_out, with no request in the log", async (_name, call) => {
      const before = harness.calendarLog().length;
      for (const optInState of ["opted_out" as const, undefined]) {
        const result = await call(optInState);
        expect(result.status === "failure" && result.error).toMatchObject({ category: "forbidden", ruleId: "opted_out" });
      }
      expect(harness.calendarLog().length).toBe(before);
    });
  });

  describe("T-OPT-02 opt-out removal", () => {
    it("removes the subscription, after which the receiver gets nothing", async () => {
      const grant = valueOf(await harness.calendarConnector.setUpSubscription(as(), { optInState: "opted_in" }));
      receiver.lookup = lookupFor([grant], "opted_in");
      expect(valueOf(await harness.calendarConnector.removeSubscription(as(), { subscriptionRef: grant.subscriptionRef }))).toEqual({ removed: true });
      // The owner's other subscriptions (made above) may still send; none of what arrives names the removed one.
      const before = receiver.outcomes.length;
      await harness.calendar.mock.removeEvent(harness.calendar.run.runId, owner, graphIdOf(ownEvents[1]));
      const named = receiver.outcomes.slice(before).flatMap((outcome) => [...outcome.items, ...outcome.refused].map((entry) => entry.subscriptionRef));
      expect(named).not.toContain(grant.subscriptionRef);
      const again = await harness.calendarConnector.removeSubscription(as(), { subscriptionRef: grant.subscriptionRef });
      expect(again.status === "failure" && again.error.category).toBe("not_found");
    });

    it("never reports removed with no token, or with the mock throttled or down; later entries answered opted_out are refused", async () => {
      const grant = valueOf(await harness.calendarConnector.setUpSubscription(as(), { optInState: "opted_in" }));
      const noToken = await harness.calendarConnector.removeSubscription({ ...as(), userToken: "" }, { subscriptionRef: grant.subscriptionRef });
      expect(noToken.status === "failure" && noToken.error.category).toBe("unauthorised");
      for (const [fault, category] of [["throttled", "throttled"], ["down", "unavailable"]] as const) {
        harness.manager.setFault(harness.calendar.run.runId, fault);
        try {
          const result = await harness.calendarConnector.removeSubscription(as(), { subscriptionRef: grant.subscriptionRef });
          expect(result.status === "failure" && result.error.category, fault).toBe(category);
          expect("value" in result).toBe(false);
        } finally {
          harness.manager.setFault(harness.calendar.run.runId, "none");
        }
      }
      // The subscription is still there; the user has opted out, so what it sends is refused.
      receiver.lookup = lookupFor([grant], "opted_out");
      const before = receiver.outcomes.length;
      await harness.calendar.mock.removeEvent(harness.calendar.run.runId, owner, graphIdOf(ownEvents[2]));
      // Other subscriptions of the owner, made above, are unknown to this lookup and refused for that reason.
      const outcomes = receiver.outcomes.slice(before);
      expect(outcomes.flatMap((outcome) => outcome.items)).toEqual([]);
      const refusals = outcomes.flatMap((outcome) => outcome.refused).filter((refusal) => refusal.subscriptionRef === grant.subscriptionRef);
      expect(refusals).toEqual([{ subscriptionRef: grant.subscriptionRef, ruleId: "opted_out" }]);
      // The mock's own throttled and down modes are retried on the real clock (DEC-F017-05: two retries with back-off,
      // never sooner than Retry-After 1 s), about 4.5 s each, so this test needs more than the default 5 s.
    }, 30_000);
  });
});

describe("T-SUB-03 renewal and expiry (the clock moved by the test)", () => {
  let harness: OutlookHarness;
  let receiver: NotificationReceiver;
  const start = new Date(Math.floor(Date.now() / MINUTE) * MINUTE);
  const as = (): CallContext => harness.asOnCalendar(owner);
  afterEach(async () => {
    vi.useRealTimers();
    await harness?.close();
    await receiver?.close();
  });

  it("extends expiresAt on renewal; after expiry the mock sends nothing, set-up again works, and readChanges recovers the gap", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(start);
    ({ harness, receiver } = await startWithReceiver({ simulationNow: start, time: { now: () => new Date() } }));

    // A change point taken before anything happens, over a window holding one of the owner's events.
    const target = harness.calendar.mock.calendar(harness.calendar.run.runId, owner).find((event) => event.sensitivity === "normal") as { id: string; start: { dateTime: string } };
    const targetStart = Date.parse(`${target.start.dateTime.slice(0, 19)}Z`);
    const window: EventWindow = { start: new Date(targetStart - DAY).toISOString(), end: new Date(targetStart + DAY).toISOString() };
    let point: string | null = null;
    let cursor: string | undefined;
    do {
      const page = valueOf(await harness.calendarConnector.readChanges(as(), { window, changePoint: null, optInState: "opted_in", cursor }));
      point = page.nextChangePoint;
      cursor = page.nextCursor ?? undefined;
    } while (cursor);

    const grant = valueOf(await harness.calendarConnector.setUpSubscription(as(), { optInState: "opted_in" }));
    receiver.lookup = lookupFor([grant], "opted_in");
    vi.setSystemTime(start.getTime() + 60 * MINUTE);
    const renewed = valueOf(await harness.calendarConnector.renewSubscription(as(), { subscriptionRef: grant.subscriptionRef, optInState: "opted_in" }));
    expect(renewed.subscriptionRef).toBe(grant.subscriptionRef);
    expect("clientState" in renewed).toBe(false);
    expect(Date.parse(renewed.expiresAt)).toBeGreaterThan(Date.parse(grant.expiresAt));

    // Past the renewed expiry: the change is not sent.
    vi.setSystemTime(Date.parse(renewed.expiresAt) + MINUTE);
    const before = receiver.received;
    expect(await harness.calendar.mock.removeEvent(harness.calendar.run.runId, owner, target.id)).toBe(true);
    expect(receiver.received).toBe(before);

    expect((await harness.calendarConnector.setUpSubscription(as(), { optInState: "opted_in" })).status).toBe("success");
    const gap = valueOf(await harness.calendarConnector.readChanges(as(), { changePoint: point, optInState: "opted_in" }));
    expect(gap.changes).toContainEqual({ changeType: "removed", eventRef: target.id, event: null });
  });
});
