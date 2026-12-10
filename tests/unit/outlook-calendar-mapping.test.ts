// T-MAP-02: the one calendar mapping file turns Graph events, delta entries and subscriptions into the hub's
// CalendarEvent, EventChange and SubscriptionGrant, drops everything else, and never returns the privacy marking
// (FR-007, FR-015, US7-s8, SIM-CON-07, NFR-PRV-02, BRU-13; data-model §3 and §7).
import { describe, expect, it } from "vitest";
import { privacyMarkingOf, toCalendarEvent, toEventChange, toSubscriptionGrant } from "../../connectors/outlook-calendar/mapping";

const graphEvent = {
  id: "AAMkAD-EVT-0001",
  subject: "Connection works briefing (SIMULATED DATA)",
  start: { dateTime: "2026-12-01T00:00:00.0000000", timeZone: "UTC" },
  end: { dateTime: "2026-12-01T01:00:00.0000000", timeZone: "UTC" },
  organizer: { emailAddress: { name: "Invented Engager", address: "sim.engager01@evo-sim.example" } },
  attendees: [
    { emailAddress: { name: "Invented Engager", address: "sim.engager01@evo-sim.example" }, status: { response: "organizer" } },
    { emailAddress: { name: "Invented Official", address: "official.001@gov-sim.example" }, status: { response: "notResponded" } },
    { emailAddress: { name: "Invented Adviser", address: "official.002@gov-sim.example" }, status: { response: "tentativelyAccepted" } },
    { emailAddress: { name: "Invented Chair", address: "official.003@gov-sim.example" }, status: { response: "accepted" } },
    { emailAddress: { name: "Invented Clerk", address: "official.004@gov-sim.example" }, status: { response: "declined" } },
    { emailAddress: { name: "Invented Aide", address: "official.005@gov-sim.example" }, status: { response: "none" } },
  ],
  location: { displayName: "Meeting room 2" },
  isOnlineMeeting: true,
  seriesMasterId: null,
  isCancelled: false,
  body: { contentType: "text", content: "Agenda. SIMULATED DATA" },
  sensitivity: "normal",
};

const CALENDAR_EVENT_FIELDS = ["attendees", "body", "end", "eventRef", "isCancelled", "isOnlineMeeting", "location", "organiser", "seriesRef", "sharedIdentity", "start", "subject"];

describe("T-MAP-02 a Graph event maps to a CalendarEvent", () => {
  it("maps every field of data-model §7, with attendee responses in the hub's words", () => {
    const event = toCalendarEvent(graphEvent);
    expect(event).toEqual({
      eventRef: "AAMkAD-EVT-0001",
      subject: "Connection works briefing (SIMULATED DATA)",
      start: { dateTime: "2026-12-01T00:00:00.0000000", timeZone: "UTC" },
      end: { dateTime: "2026-12-01T01:00:00.0000000", timeZone: "UTC" },
      organiser: { name: "Invented Engager", workEmail: "sim.engager01@evo-sim.example" },
      attendees: [
        { name: "Invented Engager", workEmail: "sim.engager01@evo-sim.example", response: "organiser" },
        { name: "Invented Official", workEmail: "official.001@gov-sim.example", response: "not_responded" },
        { name: "Invented Adviser", workEmail: "official.002@gov-sim.example", response: "tentative" },
        { name: "Invented Chair", workEmail: "official.003@gov-sim.example", response: "accepted" },
        { name: "Invented Clerk", workEmail: "official.004@gov-sim.example", response: "declined" },
        { name: "Invented Aide", workEmail: "official.005@gov-sim.example", response: "none" },
      ],
      location: "Meeting room 2",
      isOnlineMeeting: true,
      seriesRef: null,
      isCancelled: false,
      body: { format: "text", content: "Agenda. SIMULATED DATA" },
      sharedIdentity: null,
    });
  });

  it("never returns the privacy marking, and drops any field the table does not list", () => {
    const withExtras = { ...graphEvent, sensitivity: "private", importance: "high", webLink: "https://example.invalid" };
    const event = toCalendarEvent(withExtras);
    expect(Object.keys(event).sort()).toEqual(CALENDAR_EVENT_FIELDS);
    expect(event).not.toHaveProperty("privacyMarking");
    expect(event).not.toHaveProperty("sensitivity");
  });

  it("gives a null location when Graph gives none", () => {
    expect(toCalendarEvent({ ...graphEvent, location: null }).location).toBeNull();
  });
});

describe("T-MAP-02 the privacy marking is read inside the connector only", () => {
  it.each([["normal", "none"], ["personal", "personal"], ["private", "private"], ["confidential", "confidential"]])(
    "reads Graph sensitivity %s as %s", (sensitivity, marking) => {
      expect(privacyMarkingOf({ sensitivity })).toBe(marking);
    });

  it("reads a missing or unknown sensitivity as unknown (the skip treats it as marked, P7)", () => {
    expect(privacyMarkingOf({})).toBe("unknown");
    expect(privacyMarkingOf({ sensitivity: "secret" })).toBe("unknown");
  });
});

describe("T-MAP-02 delta entries map to EventChange", () => {
  it("maps @removed to changeType removed with event null and the reference only", () => {
    const change = toEventChange({ id: "AAMkAD-EVT-0009", "@removed": { reason: "deleted" } }, "updated");
    expect(change).toEqual({ changeType: "removed", eventRef: "AAMkAD-EVT-0009", event: null });
  });

  it("maps a present entry to the change type given, with the mapped event", () => {
    const change = toEventChange(graphEvent, "created");
    expect(Object.keys(change).sort()).toEqual(["changeType", "event", "eventRef"]);
    expect(change.changeType).toBe("created");
    expect(change.event).toEqual(toCalendarEvent(graphEvent));
  });
});

describe("T-MAP-02 a Graph subscription maps to a SubscriptionGrant", () => {
  const subscription = {
    id: "5f0c1e2a-1111-4222-8333-944455556666", resource: "me/events", changeType: "created,updated,deleted",
    notificationUrl: "https://127.0.0.1:4999/notify", expirationDateTime: "2026-12-04T00:00:00Z", clientState: null,
  };

  it("maps id and expirationDateTime, and carries the client state only when given (set-up)", () => {
    expect(toSubscriptionGrant(subscription)).toEqual({ subscriptionRef: subscription.id, expiresAt: "2026-12-04T00:00:00Z" });
    const clientState = "a".repeat(43);
    expect(toSubscriptionGrant(subscription, clientState)).toEqual({ subscriptionRef: subscription.id, expiresAt: "2026-12-04T00:00:00Z", clientState });
  });
});
