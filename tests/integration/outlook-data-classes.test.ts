// F-017 T033 (T-DCF-01; FR-020, US7-s6, SC-012): F-002's data-class filter runs on every outgoing body. A body with
// one field of each of the seven classes leaves the calendar connector with only `general` and `general-personal`,
// and the diagnostic names each dropped field. The mail connector sends no body at all (GET only, D-19), so its part
// is proved at the filter with the mail connector's own settings, and by checking every mail request has no body.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { OutlookCalendarConnector } from "../../connectors/outlook-calendar";
import { CALENDAR_APPROVED_DATA_CLASSES } from "../../connectors/outlook-calendar/settings";
import { MAIL_APPROVED_DATA_CLASSES } from "../../connectors/outlook-mail/settings";
import { filterDataClassFields } from "../../connectors/shared/data-class-filter";
import { CAST_TO_HUB_USER, graphIdOf, mailRecords, newRequestId, startOutlookHarness, type OutlookHarness, type SentRequest } from "../helpers/outlook-harness";

const owner = CAST_TO_HUB_USER["EVO-001"];

// One field of each of the seven classes; each value is a marker that must not leave unless its class is approved.
const SEVEN_CLASSES = {
  coverNote: { value: "MARKER-DCF-GENERAL", dataClass: "general" },
  authorName: { value: "MARKER-DCF-GENERAL-PERSONAL", dataClass: "general-personal" },
  handlingNote: { value: "MARKER-DCF-SENSITIVE", dataClass: "sensitive" },
  restrictedNote: { value: "MARKER-DCF-RESTRICTED", dataClass: "restricted" },
  stakeholderView: { value: "MARKER-DCF-OPINION", dataClass: "opinion" },
  accessKeyHint: { value: "MARKER-DCF-SECURITY", dataClass: "security" },
  customerAccount: { value: "MARKER-DCF-PROHIBITED", dataClass: "prohibited" },
};

/** The connector's one gate for outgoing bodies, reached by name: no port operation builds a seven-class body. */
type ClassedSeam = {
  run: (operation: string, context: unknown, step: () => Promise<unknown>) => Promise<unknown>;
  callGraphWithBody: (context: unknown, request: { method: "PATCH"; path: string; body: typeof SEVEN_CLASSES }) => Promise<unknown>;
};

let harness: OutlookHarness;
const sent: SentRequest[] = [];
beforeAll(async () => {
  harness = await startOutlookHarness();
  harness.onSend = (request) => { sent.push(request); return undefined; };
});
afterAll(async () => harness.close());

describe("T-DCF-01 data classes", () => {
  it("calendar: a seven-class body leaves with only general and general-personal; the diagnostic names the five dropped", async () => {
    const connector = harness.calendarConnector as unknown as ClassedSeam;
    const context = harness.asOnCalendar(owner, newRequestId("dcf"));
    sent.length = 0;
    await connector.run("renewSubscription", context, () => connector.callGraphWithBody(context, {
      method: "PATCH", path: "/subscriptions/00000000-0000-4000-8000-000000000000", body: SEVEN_CLASSES,
    }));

    expect(sent).toHaveLength(1);
    expect(sent[0].json).toEqual({ coverNote: "MARKER-DCF-GENERAL", authorName: "MARKER-DCF-GENERAL-PERSONAL" });
    const diagnostic = harness.diagnostics.find((entry) => entry.requestIdentifier === context.requestContext.requestIdentifier);
    expect(diagnostic?.omittedFieldNames.sort()).toEqual(["accessKeyHint", "customerAccount", "handlingNote", "restrictedNote", "stakeholderView"]);
    expect(JSON.stringify(diagnostic)).not.toContain("MARKER-DCF");
  });

  it("calendar: the real subscription body leaves with exactly the contract's five general fields, none dropped", async () => {
    const context = harness.asOnCalendar(owner, newRequestId("dcf"));
    sent.length = 0;
    await (harness.calendarConnector as unknown as OutlookCalendarConnector).setUpSubscription(context, { optInState: "opted_in" });
    const body = sent.find((request) => request.method === "POST")?.json as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(["changeType", "clientState", "expirationDateTime", "notificationUrl", "resource"]);
    const diagnostic = harness.diagnostics.find((entry) => entry.requestIdentifier === context.requestContext.requestIdentifier);
    expect(diagnostic?.omittedFieldNames).toEqual([]);
  });

  it("mail: the mail connector's classes keep general, general-personal and sensitive, and drop the other four", () => {
    const values = Object.fromEntries(Object.entries(SEVEN_CLASSES).map(([name, field]) => [name, field.value]));
    const classes = Object.fromEntries(Object.entries(SEVEN_CLASSES).map(([name, field]) => [name, field.dataClass]));
    const filtered = filterDataClassFields(values, classes, [...MAIL_APPROVED_DATA_CLASSES], "Australia");
    expect(Object.keys(filtered.value).sort()).toEqual(["authorName", "coverNote", "handlingNote"]);
    expect(filtered.omittedFieldNames.sort()).toEqual(["accessKeyHint", "customerAccount", "restrictedNote", "stakeholderView"]);
    // The calendar's own list is narrower: sensitive is not approved for SYS-021.
    expect([...CALENDAR_APPROVED_DATA_CLASSES]).toEqual(["general", "general-personal"]);
  });

  it("mail: every request the mail connector sends is a GET with no body", async () => {
    sent.length = 0;
    const letter = mailRecords().find((record) => record.ownerUserId === owner);
    await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(letter as never));
    expect(sent.length).toBeGreaterThan(0);
    for (const request of sent) {
      expect(request.method).toBe("GET");
      expect(request.json).toBeUndefined();
    }
  });
});
