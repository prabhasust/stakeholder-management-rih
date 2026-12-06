// The BFF calendar gateway (FR-005; contracts/outlook-ports.md "Gateways", DEC-F017-16). It calls the Outlook calendar
// connector (CON-03) as the signed-in user, with that user's own token. It adds no HTTP route (F-018 adds the capture
// and notification routes), holds no token between calls and caches nothing. Built the same way as mail-gateway.ts.
//
// In simulated mode the gateway maps the user's F-004 `oid` to their own run token on the calendar mock (`tokenFor`).
// A user the map does not know gets an empty token, and the connector refuses the call `unauthorised` before any
// request: the gateway fails closed and never falls back to another user's token.
import type { CalendarPort } from "../../../../connectors/outlook-calendar/port";
import type { SignedInUser } from "./mail-gateway";

/** Simulated mode only: the user's own run token on the calendar mock, or undefined for a user the run does not know. */
export type CalendarTokenFor = (claims: { oid: string }) => string | undefined;

/** The operations that act for one user, with the caller already filled in. */
export type UserCalendar = {
  [Operation in "listEvents" | "readEvent" | "readChanges" | "setUpSubscription" | "renewSubscription" | "removeSubscription"]:
    CalendarPort[Operation] extends (context: never, ...rest: infer Rest) => infer Result ? (...rest: Rest) => Result : never;
};

export interface CalendarGateway {
  /** The calendar as one signed-in user, for one web request. */
  forUser(user: SignedInUser, requestIdentifier: string): UserCalendar;
}

/**
 * Builds the gateway. `tokenFor` is given in simulated mode only; without it the user's own token is sent as it is.
 * The request identifier goes into the call context here; the connector sends and logs it from T036 on.
 */
export function createCalendarGateway(connector: CalendarPort, tokenFor?: CalendarTokenFor): CalendarGateway {
  return {
    forUser(user, requestIdentifier) {
      const userToken = tokenFor ? tokenFor({ oid: user.reference }) ?? "" : user.token;
      const context = {
        identity: { kind: "signed-in" as const, reference: user.reference },
        userToken,
        requestContext: { requestIdentifier },
      };
      return {
        listEvents: (input) => connector.listEvents(context, input),
        readEvent: (input) => connector.readEvent(context, input),
        readChanges: (input) => connector.readChanges(context, input),
        setUpSubscription: (input) => connector.setUpSubscription(context, input),
        renewSubscription: (input) => connector.renewSubscription(context, input),
        removeSubscription: (input) => connector.removeSubscription(context, input),
      };
    },
  };
}
