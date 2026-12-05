// The calendar mock's machine-readable description (SIM-MCK-02, calendar-mock.md). T-MCK-03 checks it.
import type { OutlookMockDescription } from "../outlook-mail/description";
import { SELF_THROTTLE } from "./self-throttle";

export function describeCalendarMock(): OutlookMockDescription {
  return {
    mockVersion: "1.0.0",
    copies: "Microsoft Graph v1.0 event, calendarView, calendarView delta, subscription and change notification (outlook-calendar-graph.openapi.yaml 1.0.0) [Confirm]",
    rules: [
      { id: "OM-01", summary: "A user reads only the events in their own calendar; another user's id gets the same 404 as a missing id." },
      { id: "OM-02", summary: "Only a run-bound token this mock issued, of kind delegated; 401 otherwise, 403 for another kind." },
      { id: "OM-03", summary: "Every read route is under /me; there is no /users/ route and no write route on events." },
      { id: "OM-04", summary: "An event's sensitivity is held as seeded and returned to its owner, as the real service does." },
      { id: "OM-05", summary: "A subscription is made only after the loopback receiver echoes the validation token within 10,000 ms; at most 4,230 minutes; nothing is sent after expiry or removal." },
      { id: "OM-06", summary: "More than 30 requests by one user in 1,000 ms get 429 with Retry-After 1 (Proposal)." },
      { id: "OM-07", summary: "The scenario engine intake refuses anything above general-personal." },
      { id: "OM-08", summary: "Content is returned unchanged and never acted on." },
    ],
    selfThrottle: { ...SELF_THROTTLE },
    leftOut: [
      "Create, change, accept, decline or delete of an event by the hub (no write route)",
      "Shared and delegated calendars",
      "Rich notifications with content",
      "Lifecycle notifications",
      "Real subscription and delta-token lifetimes",
      "The scope claim check on the token (DEC-F017-17)",
      "Real throttling limits",
      "Public notification addresses (loopback only)",
      "Time zones other than UTC in replies",
    ],
  };
}
