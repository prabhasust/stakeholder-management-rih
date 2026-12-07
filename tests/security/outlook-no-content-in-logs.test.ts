// F-017 T033 (T-LOG-01; FR-023, SC-013): across reads, a change read, a subscription, a notification and the mocks'
// fault modes, no log line, diagnostic or status view holds a subject, a body, an address, attachment bytes or another
// event field. What is searched for is taken from the seed itself, so a new seed value is checked too.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  ANCHOR, CAST_TO_HUB_USER, calendarRecords, graphIdOf, mailRecords, startOutlookHarness, type OutlookHarness,
} from "../helpers/outlook-harness";
import { startNotificationReceiver, type NotificationReceiver } from "../support/notification-receiver";

const owner = CAST_TO_HUB_USER["EVO-001"];
const DAY = 24 * 60 * 60 * 1000;
/** The fields of a message or an event that hold content; ids and dates are not content. */
const CONTENT_KEYS = new Set(["subject", "content", "address", "displayName", "contentBytes", "name"]);
const MIN_PHRASE_LENGTH = 8;

/** Every content string in a seed record's Graph form (attachment bytes cut to their first 40 characters). */
function contentPhrases(value: unknown, key = ""): string[] {
  if (typeof value === "string") {
    if (!CONTENT_KEYS.has(key) || value.length < MIN_PHRASE_LENGTH) return [];
    return [key === "contentBytes" ? value.slice(0, 40) : value.slice(0, 60)];
  }
  if (Array.isArray(value)) return value.flatMap((item) => contentPhrases(item, key));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([name, item]) => contentPhrases(item, name));
  return [];
}

const ownMail = mailRecords().filter((record) => record.ownerUserId === owner && !record.itemId.startsWith("FAULT-"));
const ownEvents = calendarRecords().filter((record) => record.ownerUserId === owner && record.mockSeedForm.privacyMarking === "none");
const phrases = [...new Set([...ownMail, ...ownEvents].flatMap((record) => contentPhrases(record.realInterfaceForm)))];

let harness: OutlookHarness;
let receiver: NotificationReceiver;
const printed: string[] = [];

beforeAll(async () => {
  for (const method of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, method).mockImplementation((...parts: unknown[]) => { printed.push(parts.map(String).join(" ")); });
  }
  receiver = await startNotificationReceiver();
  harness = await startOutlookHarness({ retryAfterSeconds: 1, calendar: { notificationAddress: receiver.url } });
  receiver.connector = harness.calendarConnector;
  const window = { start: new Date(ANCHOR.getTime() - 30 * DAY).toISOString(), end: new Date(ANCHOR.getTime() + 30 * DAY).toISOString() };
  const as = () => harness.asOnCalendar(owner);

  const runReads = async (): Promise<void> => {
    for (const record of ownMail.slice(0, 3)) {
      const message = await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(record));
      if (message.status !== "success") continue;
      for (const attachment of message.value.attachments) {
        await harness.mailConnector.readAttachment(harness.as(owner), graphIdOf(record), attachment.attachmentRef);
      }
    }
    await harness.calendarConnector.readEvent(as(), { eventRef: graphIdOf(ownEvents[0]), optInState: "opted_in" });
    await harness.calendarConnector.listEvents(as(), { window: { start: window.start, end: new Date(ANCHOR.getTime()).toISOString() }, optInState: "opted_in" });
    await harness.calendarConnector.readChanges(as(), { window: { start: window.start, end: new Date(ANCHOR.getTime()).toISOString() }, changePoint: null, optInState: "opted_in" });
  };

  await runReads();
  const grant = await harness.calendarConnector.setUpSubscription(as(), { optInState: "opted_in" });
  if (grant.status === "success") {
    receiver.lookup = async () => ({ clientState: String(grant.value.clientState), optInState: "opted_in" });
    await harness.calendar.mock.removeEvent(harness.calendar.run.runId, owner, graphIdOf(ownEvents[1]));
  }
  for (const mode of ["bad_data", "duplicate", "down"] as const) {
    harness.manager.setFault(harness.mail.run.runId, mode);
    harness.manager.setFault(harness.calendar.run.runId, mode);
    await runReads();
  }
  harness.manager.setFault(harness.mail.run.runId, "none");
  harness.manager.setFault(harness.calendar.run.runId, "none");
}, 120_000);

afterAll(async () => {
  vi.restoreAllMocks();
  await harness.close();
  await receiver.close();
});

describe("T-LOG-01 no content in logs", () => {
  it("has content to look for, and the runs were logged", () => {
    expect(phrases.length).toBeGreaterThan(10);
    expect(harness.diagnostics.length).toBeGreaterThan(10);
    expect(harness.mailLog().length).toBeGreaterThan(0);
    expect(harness.calendarLog().length).toBeGreaterThan(0);
    expect(receiver.received).toBeGreaterThan(0);
  });

  it("no diagnostic, mock log, status view or console line holds a subject, body, address, attachment byte or event field", () => {
    const sources: Array<[string, string]> = [
      ["diagnostics", JSON.stringify(harness.diagnostics)],
      ["mail log", JSON.stringify(harness.mailLog())],
      ["calendar log", JSON.stringify(harness.calendarLog())],
      ["mail status view", JSON.stringify(harness.mail.mock.statusView(harness.mail.run.runId))],
      ["calendar status view", JSON.stringify(harness.calendar.mock.statusView(harness.calendar.run.runId))],
      ["run status", JSON.stringify([harness.manager.status(harness.mail.run.runId), harness.manager.status(harness.calendar.run.runId)])],
      ["console", printed.join("\n")],
    ];
    const found = sources.flatMap(([name, text]) => phrases.filter((phrase) => text.includes(phrase)).map((phrase) => `${name}: ${phrase.slice(0, 20)}`));
    expect(found).toEqual([]);
  });

  it("each diagnostic has exactly the payload-free fields", () => {
    const allowed = ["correlationIdentifier", "durationMilliseconds", "omittedFieldNames", "operation", "outcome", "requestIdentifier", "retryCount", "target"];
    for (const diagnostic of harness.diagnostics) {
      for (const key of Object.keys(diagnostic)) expect(allowed).toContain(key);
    }
  });
});
