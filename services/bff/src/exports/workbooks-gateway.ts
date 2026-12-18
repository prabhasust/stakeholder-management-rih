// The BFF workbooks gateway (FR-035, FR-038; contracts/notes-workbooks-ports.md "Gateways"). It calls the Excel workbooks
// connector (CON-07) as the signed-in user, with that user's own token. It adds no HTTP route, holds no token between
// calls and caches nothing. A copy of the mail gateway pattern (F-017).
//
// In simulated mode the user's token is not a Graph token, so the gateway maps the user's F-004 `oid` to their own run
// token on the workbooks mock (`tokenFor`). A user the map does not know gets an empty token, and the connector refuses
// the call `unauthorised` before any request: the gateway fails closed and never falls back to another user's token.
import type { AllowedColumn, WorkbooksPort, WriteListRequest } from "../../../../connectors/excel-workbooks/port";

/** The signed-in user, as the gateway receives them from the validated sign-in (F-004). */
export interface SignedInUser {
  /** The user's F-004 `oid`: their id in the hub. */
  reference: string;
  /** The user's own delegated token. Never logged, never kept. */
  token: string;
}

/** Simulated mode only: the user's own run token on the workbooks mock, or undefined for a user the run does not know. */
export type WorkbooksTokenFor = (claims: { oid: string }) => string | undefined;

/** CON07_MODE as the BFF needs to know it: the export's About table carries a simulated-data note while it is `simulated`. */
export type WorkbooksMode = "simulated" | "sandbox" | "live";

/** The port's operations with the caller already filled in. */
export interface UserWorkbooks {
  /** Which mode the connector behind this gateway runs in. */
  readonly mode: WorkbooksMode;
  readTable(path: string, table: string, allowedColumns: readonly AllowedColumn[]): ReturnType<WorkbooksPort["readTable"]>;
  writeListTable(request: WriteListRequest): ReturnType<WorkbooksPort["writeListTable"]>;
}

export interface WorkbooksGateway {
  /** Workbooks as one signed-in user, for one web request. */
  forUser(user: SignedInUser, requestIdentifier: string): UserWorkbooks;
}

/**
 * Builds the gateway. `tokenFor` is given in simulated mode only; without it the user's own token is sent as it is.
 * `mode` says which mode the connector runs in; a caller that does not say is treated as live, the strictest (no note).
 */
export function createWorkbooksGateway(connector: WorkbooksPort, tokenFor?: WorkbooksTokenFor, mode: WorkbooksMode = "live"): WorkbooksGateway {
  return {
    forUser(user, requestIdentifier) {
      const userToken = tokenFor ? tokenFor({ oid: user.reference }) ?? "" : user.token;
      const context = {
        identity: { kind: "signed-in" as const, reference: user.reference },
        userToken,
        requestContext: { requestIdentifier },
      };
      return {
        mode,
        readTable: (path, table, allowedColumns) => connector.readTable(context, path, table, allowedColumns),
        writeListTable: (request) => connector.writeListTable(context, request),
      };
    },
  };
}
