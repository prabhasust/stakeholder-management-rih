// The calendar mock and CON-03 agree on what capture reads (TS-46, TS-37 calendar part; FR-010, FR-020, FR-033,
// SIM-CON-08, SIM-MCK-09; CR-F018-03 part A): the shared identity is a declared, general-class Graph property, and
// no Graph field outside the mapping reaches a CalendarEvent. A person runs the same checks in sandbox mode.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { toCalendarEvent, type GraphEvent } from "../../connectors/outlook-calendar/mapping";
import { CALENDAR_APPROVED_DATA_CLASSES } from "../../connectors/outlook-calendar/settings";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import {
  CAST_TO_HUB_USER, calendarRecords, calendarStoreOf, graphIdOf, startOutlookHarness, type OutlookHarness,
} from "../helpers/outlook-harness";
import { captureCase } from "../support/capture-answer-key";
import { ok } from "../support/records-model-fixtures";
import type { SeedRecord } from "../support/outlook-seed-files";

const contract = loadOpenApiContract("specs/017-outlook-mail-and-calendar/contracts/outlook-calendar-graph.openapi.yaml");
const eventProperties = (contract.document.components.schemas as unknown as Record<string, { properties: Record<string, Record<string, unknown>> }>)
  .Event.properties;

/** The keys of a CalendarEvent 1.1.0, and no others. */
const CALENDAR_EVENT_KEYS = [
  "attendees", "body", "end", "eventRef", "isCancelled", "isOnlineMeeting", "location", "organiser", "seriesRef",
  "sharedIdentity", "start", "subject",
];

const owner = CAST_TO_HUB_USER["EVO-001"];
const openEvent = calendarRecords().find((record) => record.ownerUserId === owner && record.mockSeedForm.privacyMarking === "none") as SeedRecord;

let harness: OutlookHarness;
beforeAll(async () => { harness = await startOutlookHarness(); });
afterAll(async () => { await harness.close(); });

const read = async (user: string, eventRef: string) =>
  ok(await harness.calendarConnector.readEvent(harness.asOnCalendar(user), { eventRef, optInState: "opted_in" }));

describe("TS-46 the shared identity in the contract and the mock", () => {
  it("sim_con_08 iCalUId is a declared Graph property of a class the connector may hold", () => {
    expect(eventProperties.iCalUId).toMatchObject({ "x-data-class": "general", maxLength: 1024 });
    expect(CALENDAR_APPROVED_DATA_CLASSES).toContain(eventProperties.iCalUId["x-data-class"]);
  });

  it("sim_mck_09 an iCalUId the mock holds reaches the connector's event, which has exactly the port's keys", async () => {
    calendarStoreOf(harness).changeEvent(owner, graphIdOf(openEvent), (held) => Object.assign(held, { iCalUId: "synthetic-uid-parity" }));
    const event = await read(owner, graphIdOf(openEvent));
    expect(event.sharedIdentity).toBe("synthetic-uid-parity");
    expect(Object.keys(event).sort()).toEqual(CALENDAR_EVENT_KEYS);
  });

  it("fr_010 a Graph field outside the mapping never reaches a CalendarEvent", () => {
    const reply = {
      ...(openEvent.realInterfaceForm as unknown as GraphEvent),
      sensitivity: "private", categories: ["Synthetic category"], attachments: [{ name: "Synthetic.pdf" }], syntheticExtra: "x",
    };
    expect(Object.keys(toCalendarEvent(reply)).sort()).toEqual(CALENDAR_EVENT_KEYS);
  });
});

// Seeded cases: green once the pack gives each seeded meeting an iCalUId and writes the answer key (T020).
// ASSUMPTION: a case's `sourceRefs` are the Graph ids of its calendar copies.
describe.each([
  ["CAP-C14-it07-opted-in-and-not", 1],
  ["CAP-C16-two-opted-in-first-links-everyone", 2],
] as const)("TS-46 %s", (caseId, fewestCopies) => {
  it("fr_020 every seeded copy of the meeting carries one shared identity", async () => {
    const refs = captureCase(caseId).sourceRefs ?? [];
    const copies = calendarRecords().filter((record) => refs.includes(graphIdOf(record)));
    expect(copies.length).toBeGreaterThanOrEqual(fewestCopies);
    const identities: Array<string | null> = [];
    for (const copy of copies) identities.push((await read(copy.ownerUserId, graphIdOf(copy))).sharedIdentity);
    expect(identities[0]).toEqual(expect.any(String));
    expect(new Set(identities).size).toBe(1);
  });
});
