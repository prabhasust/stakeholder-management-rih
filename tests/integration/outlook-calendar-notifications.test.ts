// F-017 T028 (T-SUB-02 (a) to (g), T-PRV-01 notification part; FR-009, FR-010, MS-11, DEC-F017-22, DEC-F017-23):
// `takeNotification` checks each entry of a body on its own against the caller's lookup: an unknown subscription, a
// wrong client state or an opted-out user refuses that entry only, and each refused entry gets one diagnostic.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ExpectedSubscription, SubscriptionGrant, SubscriptionLookup } from "../../connectors/outlook-calendar/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import { CAST_TO_HUB_USER, calendarRecords, graphIdOf, startOutlookHarness, type OutlookHarness } from "../helpers/outlook-harness";
import { startNotificationReceiver, type NotificationReceiver } from "../support/notification-receiver";
import type { SeedRecord } from "../support/outlook-seed-files";

const owner = CAST_TO_HUB_USER["EVO-001"];
const SUB_A = "11111111-1111-4111-8111-111111111111";
const SUB_B = "22222222-2222-4222-8222-222222222222";
const STATE_A = "A".repeat(43);
const STATE_B = "B".repeat(43);
const records = calendarRecords();
const ownEvents = records.filter((record) => record.ownerUserId === owner && record.mockSeedForm.privacyMarking === "none");
const privateEvent = records.find((record) => record.itemId.startsWith("CAL-PRIVATE-001-")) as SeedRecord;

function entry(subscriptionId: string, clientState: string | null, eventId = "AAMkAD-EVENT-1") {
  return {
    subscriptionId, clientState, changeType: "updated", resource: `me/events/${eventId}`,
    subscriptionExpirationDateTime: "2026-12-04T00:00:00.000Z", resourceData: { id: eventId },
  };
}
const body = (...entries: unknown[]) => ({ value: entries });
const known = (subscriptions: Record<string, ExpectedSubscription>): SubscriptionLookup => async (reference) => subscriptions[reference] ?? null;

function valueOf<T>(result: ConnectorResult<T>): T {
  if (result.status !== "success") throw new Error(`Expected success, got ${result.error.category} ${result.error.ruleId ?? ""}`);
  return result.value;
}

let harness: OutlookHarness;
let receiver: NotificationReceiver;
beforeAll(async () => {
  receiver = await startNotificationReceiver();
  harness = await startOutlookHarness({ calendar: { notificationAddress: receiver.url } });
  receiver.connector = harness.calendarConnector;
});
afterAll(async () => {
  await harness.close();
  await receiver.close();
});
afterEach(() => { vi.useRealTimers(); });

const refusedDiagnostics = () => harness.diagnostics.filter((diagnostic) => diagnostic.operation === "takeNotification" && diagnostic.outcome.startsWith("refused"));

describe("T-SUB-02 each entry on its own", () => {
  it("(a) refuses a wrong or null client state with client_state_mismatch, one diagnostic each", async () => {
    const before = refusedDiagnostics().length;
    const outcome = valueOf(await harness.calendarConnector.takeNotification({
      notification: body(entry(SUB_A, STATE_B), entry(SUB_A, null)),
      lookup: known({ [SUB_A]: { clientState: STATE_A, optInState: "opted_in" } }),
    }));
    expect(outcome.items).toEqual([]);
    expect(outcome.refusedCount).toBe(2);
    expect(outcome.refused).toEqual([{ subscriptionRef: SUB_A, ruleId: "client_state_mismatch" }, { subscriptionRef: SUB_A, ruleId: "client_state_mismatch" }]);
    const diagnostics = refusedDiagnostics().slice(before);
    expect(diagnostics).toHaveLength(2);
    expect(JSON.stringify(diagnostics)).not.toContain(STATE_A);
    expect(JSON.stringify(diagnostics)).not.toContain(STATE_B);
  });

  it("(b) refuses an entry whose lookup returns null or rejects with unknown_subscription", async () => {
    for (const lookup of [async () => null, async () => { throw new Error("store down"); }] as SubscriptionLookup[]) {
      const outcome = valueOf(await harness.calendarConnector.takeNotification({ notification: body(entry(SUB_A, STATE_A)), lookup }));
      expect(outcome.items).toEqual([]);
      expect(outcome.refused).toEqual([{ subscriptionRef: SUB_A, ruleId: "unknown_subscription" }]);
    }
  });

  it("(c) accepts only the matching entry of a two-subscription body, carrying nothing but the references", async () => {
    const outcome = valueOf(await harness.calendarConnector.takeNotification({
      notification: body(entry(SUB_A, STATE_A, "AAMkAD-EVENT-A"), entry(SUB_B, STATE_A, "AAMkAD-EVENT-B")),
      lookup: known({ [SUB_A]: { clientState: STATE_A, optInState: "opted_in" }, [SUB_B]: { clientState: STATE_B, optInState: "opted_in" } }),
    }));
    expect(outcome.items).toEqual([{ subscriptionRef: SUB_A, changeType: "updated", eventRef: "AAMkAD-EVENT-A" }]);
    expect(outcome.refused).toEqual([{ subscriptionRef: SUB_B, ruleId: "client_state_mismatch" }]);
  });

  it("(d) accepts only the opted-in user's entry of a body mixing an opted-in and an opted-out user", async () => {
    const outcome = valueOf(await harness.calendarConnector.takeNotification({
      notification: body(entry(SUB_A, STATE_A, "AAMkAD-EVENT-A"), entry(SUB_B, STATE_B, "AAMkAD-EVENT-B")),
      lookup: known({ [SUB_A]: { clientState: STATE_A, optInState: "opted_in" }, [SUB_B]: { clientState: STATE_B, optInState: "opted_out" } }),
    }));
    expect(outcome.items.map((item) => item.subscriptionRef)).toEqual([SUB_A]);
    expect(outcome.refused).toEqual([{ subscriptionRef: SUB_B, ruleId: "opted_out" }]);
  });

  it("(e) the mock's own two-entry body reaches the receiver with the outcome of (c), and (T-PRV-01) carries no event content", async () => {
    const as = () => harness.asOnCalendar(owner);
    const first: SubscriptionGrant = valueOf(await harness.calendarConnector.setUpSubscription(as(), { optInState: "opted_in" }));
    const second: SubscriptionGrant = valueOf(await harness.calendarConnector.setUpSubscription(as(), { optInState: "opted_in" }));
    let lookups = 0;
    receiver.lookup = async (reference) => {
      lookups += 1;
      if (reference === first.subscriptionRef) return { clientState: String(first.clientState), optInState: "opted_in" };
      if (reference === second.subscriptionRef) return { clientState: "C".repeat(43), optInState: "opted_in" };
      return null;
    };
    const before = receiver.outcomes.length;
    await harness.calendar.mock.removeEvent(harness.calendar.run.runId, owner, graphIdOf(ownEvents[0]));
    const [outcome] = receiver.outcomes.slice(before);
    expect(lookups).toBe(2);
    expect(outcome.items).toEqual([{ subscriptionRef: first.subscriptionRef, changeType: "deleted", eventRef: graphIdOf(ownEvents[0]) }]);
    expect(outcome.refused).toEqual([{ subscriptionRef: second.subscriptionRef, ruleId: "client_state_mismatch" }]);

    // A privacy-marked event's notification names the event and nothing of it; reading it gives nothing.
    const afterFirst = receiver.outcomes.length;
    await harness.calendar.mock.removeEvent(harness.calendar.run.runId, owner, graphIdOf(privateEvent));
    const text = JSON.stringify(receiver.outcomes.slice(afterFirst));
    expect(text).not.toContain(String(privateEvent.realInterfaceForm.subject));
    const read = await harness.calendarConnector.readEvent(as(), { eventRef: graphIdOf(privateEvent), optInState: "opted_in" });
    expect(read.status === "failure" && read.error.category).toBe("not_found");
  });

  it("(f) refuses a body over 65,536 bytes or 100 entries with bad_data before any lookup", async () => {
    let lookups = 0;
    const lookup: SubscriptionLookup = async () => { lookups += 1; return null; };
    const tooMany = body(...Array.from({ length: 101 }, () => entry(SUB_A, STATE_A)));
    const tooLarge = body({ ...entry(SUB_A, STATE_A), resource: `me/events/${"x".repeat(1_000)}` }, ...Array.from({ length: 80 }, () => ({ ...entry(SUB_A, STATE_A), resource: "r".repeat(1_000) })));
    expect(Buffer.byteLength(JSON.stringify(tooLarge))).toBeGreaterThan(65_536);
    for (const notification of [tooMany, tooLarge, { value: [] }, { value: "not a list" }]) {
      const result = await harness.calendarConnector.takeNotification({ notification, lookup });
      expect(result.status === "failure" && result.error.category).toBe("bad_data");
    }
    expect(lookups).toBe(0);
  });

  it("(g) refuses an entry whose lookup never settles with unknown_subscription within the time limit, and still accepts the matching one", async () => {
    vi.useFakeTimers();
    const lookup: SubscriptionLookup = (reference) => (reference === SUB_A
      ? Promise.resolve({ clientState: STATE_A, optInState: "opted_in" })
      : new Promise(() => undefined));
    const taking = harness.calendarConnector.takeNotification({ notification: body(entry(SUB_A, STATE_A, "AAMkAD-EVENT-A"), entry(SUB_B, STATE_B)), lookup });
    await vi.advanceTimersByTimeAsync(1_000);
    const outcome = valueOf(await taking);
    expect(outcome.items.map((item) => item.subscriptionRef)).toEqual([SUB_A]);
    expect(outcome.refused).toEqual([{ subscriptionRef: SUB_B, ruleId: "unknown_subscription" }]);
  });

  it("calls the lookup once per distinct subscription, all together", async () => {
    const calls: string[] = [];
    const outcome = valueOf(await harness.calendarConnector.takeNotification({
      notification: body(entry(SUB_A, STATE_A, "AAMkAD-EVENT-1"), entry(SUB_A, STATE_A, "AAMkAD-EVENT-2"), entry(SUB_B, STATE_B)),
      lookup: async (reference) => { calls.push(reference); return reference === SUB_A ? { clientState: STATE_A, optInState: "opted_in" } : null; },
    }));
    expect(calls.sort()).toEqual([SUB_A, SUB_B]);
    expect(outcome.items).toHaveLength(2);
  });
});
