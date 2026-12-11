// The BFF notes gateway (FR-017, FR-035, FR-041; contracts/notes-workbooks-ports.md "Gateways"). It calls the OneNote
// notes connector (CON-06) as the signed-in user, with that user's own token. It adds no HTTP route, holds no token
// between calls and caches nothing. A copy of the workbooks gateway pattern (T039), which copies F-017's mail gateway.
//
// In simulated mode the user's token is not a Graph token, so the gateway maps the user's F-004 `oid` to their own run
// token on the notes mock (`tokenFor`). A user the map does not know gets an empty token, and the connector refuses
// the call `unauthorised` before any request: the gateway fails closed and never falls back to another user's token.
import type { NotesPort } from "../../../../connectors/onenote-notes/port";

/** The signed-in user, as the gateway receives them from the validated sign-in (F-004). */
export interface SignedInUser {
  /** The user's F-004 `oid`: their id in the hub. */
  reference: string;
  /** The user's own delegated token. Never logged, never kept. */
  token: string;
}

/** Simulated mode only: the user's own run token on the notes mock, or undefined for a user the run does not know. */
export type NotesTokenFor = (claims: { oid: string }) => string | undefined;

/** The port's read operations with the caller already filled in. */
export interface UserNotes {
  listOwnNotebooks(): ReturnType<NotesPort["listOwnNotebooks"]>;
  listSections(notebookRef: string): ReturnType<NotesPort["listSections"]>;
  listPages(sectionRef: string, cursor?: string): ReturnType<NotesPort["listPages"]>;
  readPage(pageRef: string): ReturnType<NotesPort["readPage"]>;
}

export interface NotesGateway {
  /** Notes as one signed-in user, for one web request. */
  forUser(user: SignedInUser, requestIdentifier: string): UserNotes;
}

/** Builds the gateway. `tokenFor` is given in simulated mode only; without it the user's own token is sent as it is. */
export function createNotesGateway(connector: NotesPort, tokenFor?: NotesTokenFor): NotesGateway {
  return {
    forUser(user, requestIdentifier) {
      const userToken = tokenFor ? tokenFor({ oid: user.reference }) ?? "" : user.token;
      const context = {
        identity: { kind: "signed-in" as const, reference: user.reference },
        userToken,
        requestContext: { requestIdentifier },
      };
      return {
        listOwnNotebooks: () => connector.listOwnNotebooks(context),
        listSections: (notebookRef) => connector.listSections(context, notebookRef),
        listPages: (sectionRef, cursor) => connector.listPages(context, sectionRef, cursor),
        readPage: (pageRef) => connector.readPage(context, pageRef),
      };
    },
  };
}
