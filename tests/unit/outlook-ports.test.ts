// T-OPS-01 and T-OPS-02 (unit parts): what a caller of MailPort and CalendarPort can and cannot ask for
// (FR-002, FR-006, FR-011, SIM-CON-01, SIM-CON-04; contracts/outlook-ports.md).
// The runtime cases read the capability lists the ports publish. The type-level cases (`@ts-expect-error`) are
// checked by `npm run type-check`: if a list, search, send, change or delete operation, or a mailbox or calendar
// name, ever became callable, the expected error would disappear and the type check would fail.
import { describe, expect, it } from "vitest";
import { CALENDAR_PORT_CAPABILITIES, type CalendarPort, type CallContext as CalendarCallContext } from "../../connectors/outlook-calendar/port";
import { MAIL_PORT_CAPABILITIES, type CallContext as MailCallContext, type MailPort } from "../../connectors/outlook-mail/port";

describe("T-OPS-01 MailPort offers reading one saved message and its attachments, nothing else", () => {
  it("lists exactly readSavedMessage, readAttachment, health and capabilities", () => {
    expect([...MAIL_PORT_CAPABILITIES]).toEqual(["readSavedMessage", "readAttachment", "health", "capabilities"]);
  });

  it("cannot be asked to list, search, send, change or delete mail, or to name a mailbox", () => {
    // Never run: it exists for the type check only.
    const neverCalled = (port: MailPort, context: MailCallContext): void => {
      // @ts-expect-error there is no list operation (FR-002)
      void port.listMessages(context);
      // @ts-expect-error there is no search operation (FR-002)
      void port.searchMessages(context, "subject");
      // @ts-expect-error there is no send operation (FR-022, Q4)
      void port.sendMail(context, {});
      // @ts-expect-error there is no change operation
      void port.updateMessage(context, "ref", {});
      // @ts-expect-error there is no delete operation
      void port.deleteMessage(context, "ref");
      // @ts-expect-error a mailbox cannot be named: the read takes a context and a reference only
      void port.readSavedMessage(context, "ref", { mailbox: "someone-else" });
    };
    expect(typeof neverCalled).toBe("function");
  });
});

describe("T-OPS-02 CalendarPort offers the ten operations of the port contract, nothing else", () => {
  it("lists exactly the ten names of contracts/outlook-ports.md", () => {
    expect([...CALENDAR_PORT_CAPABILITIES]).toEqual([
      "listEvents", "readEvent", "readChanges", "setUpSubscription", "renewSubscription", "removeSubscription",
      "answerAddressCheck", "takeNotification", "health", "capabilities",
    ]);
  });

  it("cannot be asked to create, change, answer or delete an event, or to name a calendar", () => {
    const neverCalled = (port: CalendarPort, context: CalendarCallContext): void => {
      // @ts-expect-error there is no create operation (FR-006)
      void port.createEvent(context, {});
      // @ts-expect-error there is no change operation
      void port.updateEvent(context, "ref", {});
      // @ts-expect-error there is no accept or decline operation
      void port.acceptEvent(context, "ref");
      // @ts-expect-error there is no delete operation
      void port.deleteEvent(context, "ref");
      // @ts-expect-error a calendar cannot be named
      void port.listEvents(context, { window: { start: "", end: "" }, optInState: "opted_in", calendar: "someone-else" });
    };
    expect(typeof neverCalled).toBe("function");
  });
});

describe("T-OPS-01/02 one CallContext shape for both connectors (data-model §1)", () => {
  it("accepts a context built for one connector, unchanged, in the other", () => {
    const forMail: MailCallContext = {
      identity: { kind: "signed-in", reference: "seeded-user" },
      userToken: ["MOCK", "TOKEN"].join("-"),
      requestContext: { requestIdentifier: "ports-test-0001" },
    };
    // Both assignments compile only while the two declarations stay the same shape.
    const forCalendar: CalendarCallContext = forMail;
    const backToMail: MailCallContext = forCalendar;
    expect(backToMail).toBe(forMail);
  });
});
