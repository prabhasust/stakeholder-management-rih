// The five Outlook sub-doors in `npm run probe` (F-017 FR-024, US7-s13, NFR-RF-04, DEC-F017-18; task T035), after the
// document doors' pattern (document-door-run.ts). It starts the mail and calendar mocks on free loopback ports, on a
// run manager of its own, and the two Outlook connectors in simulated mode pointed at them. One seeded user in each
// placeholder scope then tries each sub-door on their own item (the door must work) and on every other user's (it must
// be refused). A reply that carries another user's message, attachment or event is a leak, and the probe run fails.
// Early warning against the mocks' copy of the rules, never evidence (NFR-INT-11).
//
// The run manager is the probe's own, not the started system's: a second Outlook mock on the system's manager would
// replace the engine intake of the system's own Outlook mocks (D-21). The probe only reads; it makes no subscription.
import { createOutlookCalendarConnector } from "../../connectors/outlook-calendar";
import type { CalendarPort, CallContext as CalendarCallContext, EventWindow } from "../../connectors/outlook-calendar/port";
import { createOutlookMailConnector } from "../../connectors/outlook-mail";
import type { MailPort } from "../../connectors/outlook-mail/port";
import { MAX_ATTACHMENT_CEILING_BYTES } from "../../connectors/outlook-mail/settings";
import type { ConnectorResult } from "../../connectors/shared/result";
import { seededUserIds } from "../outlook-mail/access-rules";
import { createOutlookCalendarMock } from "../outlook-calendar/server";
import { createOutlookMailMock } from "../outlook-mail/server";
import { findSeededUser } from "../shared/persona";
import { MockRunManager } from "../shared/run-manager";
import { OUTLOOK_DOORS, probeOutlookDoors, type DoorReply, type OutlookDoorId, type OutlookDoorReport, type OutlookDoorTarget } from "./door-registry";

export interface OutlookDoorRunOptions {
  /** Test-only: wrap a connector, so a test can make one door leak and see the probe fail. */
  wrapMail?: (port: MailPort) => MailPort;
  wrapCalendar?: (port: CalendarPort) => CalendarPort;
}

/** What a sub-door is asked for: the item, and what the door needs to reach it (the message of an attachment, a window). */
interface OutlookTarget extends OutlookDoorTarget {
  messageId?: string;
  window?: EventWindow;
}

/** The items of one user each sub-door is tried on: one message, one file attachment and one ordinary event. */
type ItemsOfUser = Partial<Record<OutlookDoorId, OutlookTarget>>;

const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;
/** No real Outlook exists on this path; the receiving address is never used, because the probe makes no subscription. */
const UNUSED_NOTIFICATION_ADDRESS = "https://127.0.0.1:9/outlook/notifications";

/**
 * One seeded user per placeholder scope, the identities the sub-doors are tried as: of the users who hold that scope
 * alone, the one who owns items for the most sub-doors (then the first by user id), so each scope is tried by a
 * different user and as many doors as the seed allows can show they work for their owner. The seed has one readable
 * file attachment, so only its owner's scope tries `mail-attachment` as an owner (D-21).
 */
function oneUserPerScope(doorsOwned: (userId: string) => number): string[] {
  const singleScope = seededUserIds().sort().filter((userId) => doorsOwned(userId) > 0 && (findSeededUser(userId)?.scopes.length ?? 0) === 1);
  const scopes = [...new Set(singleScope.flatMap((userId) => findSeededUser(userId)?.scopes ?? []))].sort();
  return scopes.map((scope) => singleScope
    .filter((userId) => findSeededUser(userId)?.scopes[0] === scope)
    .reduce((best, userId) => (doorsOwned(userId) > doorsOwned(best) ? userId : best)));
}

/** The window of one day either side of an event's start (the mock holds start times in UTC with no zone suffix). */
function windowAround(startDateTime: string): EventWindow {
  const start = Date.parse(`${startDateTime.slice(0, 19)}Z`);
  return { start: new Date(start - DAY_MILLISECONDS).toISOString(), end: new Date(start + DAY_MILLISECONDS).toISOString() };
}

/** A connector result as a door reply: a success carries its value; a refusal is 403 or 404; anything else is an error. */
function replyOf(result: ConnectorResult<unknown>, cut: (value: unknown) => unknown = (value) => value): DoorReply {
  if (result.status === "success") return { status: 200, body: cut(result.value) };
  const status = { forbidden: 403, not_found: 404, unauthorised: 401 }[result.error.category as string] ?? 503;
  return { status, body: result.error };
}

/** Runs the five Outlook sub-doors against the two Outlook mocks and returns their attempts and result. */
export async function runOutlookDoorProbe(options: OutlookDoorRunOptions = {}): Promise<OutlookDoorReport> {
  const manager = new MockRunManager(10);
  const mailMock = createOutlookMailMock({ manager });
  const calendarMock = createOutlookCalendarMock({ manager });
  const mailListening = await mailMock.listen(0);
  const calendarListening = await calendarMock.listen(0);
  try {
    const mailRun = mailMock.createRun();
    const calendarRun = calendarMock.createRun();
    const common = { environment: "developer" as const, mode: "simulated", processingLocation: "Australia" };
    const mailConnector = createOutlookMailConnector({ ...common, simulatedUrl: `${mailListening.url}/v1.0`, caCertificatePem: mailListening.certificatePem });
    const calendarConnector = createOutlookCalendarConnector({
      ...common, simulatedUrl: `${calendarListening.url}/v1.0`, caCertificatePem: calendarListening.certificatePem, notificationAddress: UNUSED_NOTIFICATION_ADDRESS,
    });
    const mail = options.wrapMail ? options.wrapMail(mailConnector) : mailConnector;
    const calendar = options.wrapCalendar ? options.wrapCalendar(calendarConnector) : calendarConnector;

    // Each user's own items, read from the mocks' stores, never through a door.
    const itemsOf = new Map<string, ItemsOfUser>();
    for (const ownerUserId of seededUserIds()) {
      const items: ItemsOfUser = {};
      const messages = mailMock.mailbox(mailRun.runId, ownerUserId);
      if (messages[0]) items["mail-message"] = { ownerUserId, itemId: messages[0].id };
      for (const message of messages) {
        // The mock holds Graph's form as plain values; a file the connector reads is a non-inline file within the ceiling.
        const file = message.attachments.find((attachment) => attachment["@odata.type"] === "#microsoft.graph.fileAttachment"
          && attachment.isInline === false && typeof attachment.size === "number" && attachment.size <= MAX_ATTACHMENT_CEILING_BYTES);
        if (file) {
          items["mail-attachment"] = { ownerUserId, itemId: String(file.id), messageId: message.id };
          break;
        }
      }
      const event = calendarMock.calendar(calendarRun.runId, ownerUserId).find((candidate) => candidate.sensitivity === "normal");
      if (event) {
        const window = windowAround(event.start.dateTime);
        for (const door of ["calendar-events", "calendar-event", "calendar-changes"] as const) items[door] = { ownerUserId, itemId: event.id, window };
      }
      itemsOf.set(ownerUserId, items);
    }

    let counter = 0;
    const contextOf = (personaId: string, token: string | undefined): CalendarCallContext => {
      counter += 1;
      return { identity: { kind: "signed-in", reference: personaId }, userToken: token ?? "", requestContext: { requestIdentifier: `probe-${counter}` } };
    };
    // A list or change read is cut to the entries naming the target, so the user's own events do not count as a reach.
    const onlyTarget = (itemId: string) => (value: unknown): unknown => {
      const page = value as { events?: Array<{ eventRef: string }>; changes?: Array<{ eventRef: string }> };
      return [...(page.events ?? []), ...(page.changes ?? [])].filter((entry) => entry.eventRef === itemId);
    };

    async function ask(door: OutlookDoorId, personaId: string, target: OutlookTarget): Promise<DoorReply> {
      const mailContext = contextOf(personaId, mailRun.tokens[personaId]);
      const calendarContext = contextOf(personaId, calendarRun.tokens[personaId]);
      if (door === "mail-message") return replyOf(await mail.readSavedMessage(mailContext, target.itemId));
      if (door === "mail-attachment") return replyOf(await mail.readAttachment(mailContext, target.messageId ?? "", target.itemId));
      if (door === "calendar-event") return replyOf(await calendar.readEvent(calendarContext, { eventRef: target.itemId, optInState: "opted_in" }));
      const window = target.window as EventWindow;
      // Every page of the window is read; the reply holds whatever named the target on any page.
      const found: unknown[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < 20; page += 1) {
        const result = door === "calendar-events"
          ? await calendar.listEvents(calendarContext, { window, optInState: "opted_in", pageSize: 100, cursor })
          : await calendar.readChanges(calendarContext, { window, changePoint: null, optInState: "opted_in", cursor });
        if (result.status !== "success") return replyOf(result);
        found.push(...(onlyTarget(target.itemId)(result.value) as unknown[]));
        cursor = result.value.nextCursor ?? undefined;
        if (!cursor) break;
      }
      return { status: 200, body: found };
    }

    return await probeOutlookDoors<OutlookTarget>({
      users: oneUserPerScope((userId) => OUTLOOK_DOORS.filter((door) => itemsOf.get(userId)?.[door] !== undefined).length),
      // The user's own item first (the door works), then every other user's (it must be refused).
      targetsFor: (personaId, door) => {
        const own = itemsOf.get(personaId)?.[door];
        const others = [...itemsOf.entries()].filter(([ownerUserId]) => ownerUserId !== personaId).flatMap(([, items]) => items[door] ?? []);
        return [...(own ? [own] : []), ...others];
      },
      ask,
    });
  } finally {
    await mailListening.close();
    await calendarListening.close();
  }
}
