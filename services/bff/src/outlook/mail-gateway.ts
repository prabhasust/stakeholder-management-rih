// The BFF mail gateway (FR-001; contracts/outlook-ports.md "Gateways", DEC-F017-16). It calls the Outlook mail connector
// (CON-02) as the signed-in user, with that user's own token. It adds no HTTP route (F-018 adds the save route), holds
// no token between calls and caches nothing. A copy of the records gateway pattern (F-005).
//
// In simulated mode the user's token is not a Graph token, so the gateway maps the user's F-004 `oid` to their own run
// token on the mail mock (`tokenFor`). A user the map does not know gets an empty token, and the connector refuses the
// call `unauthorised` before any request: the gateway fails closed and never falls back to another user's token.
import type { MailPort } from "../../../../connectors/outlook-mail/port";

/** The signed-in user, as the gateway receives them from the validated sign-in (F-004). */
export interface SignedInUser {
  /** The user's F-004 `oid`: their id in the hub. */
  reference: string;
  /** The user's own delegated token. Never logged, never kept. */
  token: string;
}

/** Simulated mode only: the user's own run token on the mail mock, or undefined for a user the run does not know. */
export type MailTokenFor = (claims: { oid: string }) => string | undefined;

/** The port's read operations with the caller already filled in. */
export interface UserMail {
  readSavedMessage(messageRef: string): ReturnType<MailPort["readSavedMessage"]>;
  readAttachment(messageRef: string, attachmentRef: string): ReturnType<MailPort["readAttachment"]>;
}

export interface MailGateway {
  /** Mail as one signed-in user, for one web request. */
  forUser(user: SignedInUser, requestIdentifier: string): UserMail;
}

/**
 * Builds the gateway. `tokenFor` is given in simulated mode only; without it the user's own token is sent as it is.
 * The request identifier goes into the call context here; the connector sends and logs it from T036 on.
 */
export function createMailGateway(connector: MailPort, tokenFor?: MailTokenFor): MailGateway {
  return {
    forUser(user, requestIdentifier) {
      const userToken = tokenFor ? tokenFor({ oid: user.reference }) ?? "" : user.token;
      const context = {
        identity: { kind: "signed-in" as const, reference: user.reference },
        userToken,
        requestContext: { requestIdentifier },
      };
      return {
        readSavedMessage: (messageRef) => connector.readSavedMessage(context, messageRef),
        readAttachment: (messageRef, attachmentRef) => connector.readAttachment(context, messageRef, attachmentRef),
      };
    },
  };
}
