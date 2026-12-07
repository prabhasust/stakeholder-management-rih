// F-017 T025 (T-PRV-02; FR-008, DEC-F017-21): the one privacy skip of the calendar connector. Only an event marked
// `normal` passes; a missing or unknown marking is skipped and counted, failing closed. A removed entry has no event
// to mark, so it passes with its reference and change type only.
import { describe, expect, it } from "vitest";
import { toEventChange, type GraphEvent, type GraphRemovedEvent } from "../../connectors/outlook-calendar/mapping";
import { skipPrivacyMarked } from "../../connectors/outlook-calendar/privacy-skip";

function event(id: string, sensitivity?: unknown): GraphEvent {
  const base = {
    id, subject: "Synthetic meeting", start: { dateTime: "2026-11-30T22:00:00.0000000", timeZone: "UTC" },
    end: { dateTime: "2026-11-30T23:00:00.0000000", timeZone: "UTC" },
    organizer: { emailAddress: { name: "Invented Engager", address: "sim.engager01@evo-sim.example" } },
    attendees: [], location: null, isOnlineMeeting: false, seriesMasterId: null, isCancelled: false,
    body: { contentType: "text", content: "SIMULATED DATA" },
  };
  return (sensitivity === undefined ? base : { ...base, sensitivity }) as GraphEvent;
}

describe("T-PRV-02 the privacy skip", () => {
  it("keeps a normal event, and skips and counts private, confidential, personal, missing and unknown markings", () => {
    const entries = [event("AAMk-1", "normal"), event("AAMk-2", "private"), event("AAMk-3", "confidential"), event("AAMk-4", "personal"), event("AAMk-5"), event("AAMk-6", "secret"), event("AAMk-7", 7)];
    const outcome = skipPrivacyMarked(entries);
    expect(outcome.kept.map((entry) => entry.id)).toEqual(["AAMk-1"]);
    expect(outcome.skippedCount).toBe(6);
  });

  it("in one delta reply, passes a removed entry with its reference and change type only, and skips an updated entry with no marking (DEC-F017-21)", () => {
    const removed: GraphRemovedEvent = { id: "AAMk-REMOVED", "@removed": { reason: "deleted" } };
    const outcome = skipPrivacyMarked([removed, event("AAMk-UPDATED")]);
    expect(outcome.skippedCount).toBe(1);
    expect(outcome.kept.map((entry) => toEventChange(entry, "updated"))).toEqual([{ changeType: "removed", eventRef: "AAMk-REMOVED", event: null }]);
  });
});
