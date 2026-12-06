// F-017 T031 (T-STL-01; FR-012, SC-004, SC-005): after a full mail and calendar run, each connector holds nothing but
// its breaker state and limiter counts: no message, attachment, event, subscription reference, client state, change
// point, opt-in state or token. The test-only state report says what is held; the connector object is searched too.
// Requirements, the connectors' part: FS-CAP-04 and BRU-002 (the connectors keep and save nothing; confirming and
// dismissing capture items is F-018's).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { OutlookCalendarConnector } from "../../connectors/outlook-calendar";
import type { OutlookMailConnector } from "../../connectors/outlook-mail";
import { ANCHOR, CAST_TO_HUB_USER, calendarRecords, graphIdOf, mailRecords, startOutlookHarness, type OutlookHarness } from "../helpers/outlook-harness";
import { startNotificationReceiver, type NotificationReceiver } from "../support/notification-receiver";
import type { SeedRecord } from "../support/outlook-seed-files";

const owner = CAST_TO_HUB_USER["EVO-001"];
const DAY = 24 * 60 * 60 * 1000;
const letter = mailRecords().find((record) => record.itemId.startsWith("MAIL-LETTER-001-") && record.ownerUserId === owner) as SeedRecord;
const event = calendarRecords().find((record) => record.ownerUserId === owner && record.mockSeedForm.privacyMarking === "none") as SeedRecord;
const window = { start: new Date(ANCHOR.getTime() - 30 * DAY).toISOString(), end: new Date(ANCHOR.getTime() + DAY).toISOString() };

let harness: OutlookHarness;
let receiver: NotificationReceiver;
const held: string[] = [];

beforeAll(async () => {
  receiver = await startNotificationReceiver();
  harness = await startOutlookHarness({ calendar: { notificationAddress: receiver.url } });
  receiver.connector = harness.calendarConnector;

  // A full run: every read, a change read, a subscription made, renewed and removed, and a notification taken.
  const mail = await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(letter));
  if (mail.status !== "success") throw new Error("mail read failed");
  held.push(mail.value.subject, mail.value.body.content, mail.value.stableIdentity, harness.as(owner).userToken);
  const file = mail.value.attachments.find((attachment) => attachment.kind === "file" && !attachment.isInline);
  const content = await harness.mailConnector.readAttachment(harness.as(owner), graphIdOf(letter), String(file?.attachmentRef));
  if (content.status === "success") held.push(content.value.content.toString("base64").slice(0, 40));

  const as = () => harness.asOnCalendar(owner);
  const read = await harness.calendarConnector.readEvent(as(), { eventRef: graphIdOf(event), optInState: "opted_in" });
  if (read.status === "success") held.push(read.value.subject);
  await harness.calendarConnector.listEvents(as(), { window, optInState: "opted_in" });
  const changes = await harness.calendarConnector.readChanges(as(), { window, changePoint: null, optInState: "opted_in" });
  if (changes.status === "success" && changes.value.nextChangePoint) held.push(changes.value.nextChangePoint);
  const grant = await harness.calendarConnector.setUpSubscription(as(), { optInState: "opted_in" });
  if (grant.status !== "success") throw new Error("set-up failed");
  held.push(grant.value.subscriptionRef, String(grant.value.clientState), as().userToken, "opted_in");
  receiver.lookup = async () => ({ clientState: String(grant.value.clientState), optInState: "opted_in" });
  await harness.calendar.mock.removeEvent(harness.calendar.run.runId, owner, graphIdOf(event));
  await harness.calendarConnector.renewSubscription(as(), { subscriptionRef: grant.value.subscriptionRef, optInState: "opted_in" });
  await harness.calendarConnector.removeSubscription(as(), { subscriptionRef: grant.value.subscriptionRef });
});
afterAll(async () => {
  await harness.close();
  await receiver.close();
});

describe("T-STL-01 nothing kept", () => {
  it.each([
    ["mail", () => harness.mailConnector as unknown as OutlookMailConnector],
    ["calendar", () => harness.calendarConnector as unknown as OutlookCalendarConnector],
  ])("the %s connector's state report holds only breaker state and limiter counts", (_name, connector) => {
    const report = connector().stateReport();
    expect(Object.keys(report).sort()).toEqual(["breaker", "limiterCounts"]);
    expect(["closed", "open"]).toContain(report.breaker);
    for (const count of Object.values(report.limiterCounts)) expect(typeof count).toBe("number");
  });

  it.each([
    ["mail", () => harness.mailConnector],
    ["calendar", () => harness.calendarConnector],
  ])("the %s connector object holds nothing that was read, made or passed in", (_name, connector) => {
    expect(held.length).toBeGreaterThanOrEqual(8);
    const text = JSON.stringify(connector(), (_key, value: unknown) => (value instanceof Map ? [...value.entries()] : value));
    for (const value of held) expect(text.includes(value), value.slice(0, 20)).toBe(false);
  });
});
