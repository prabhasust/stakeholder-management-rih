// The BFF records gateway (FR-001, FR-012): passes the signed-in user's identity and the web app's request
// identifier to the record store connector, so the store judges every call as that user. It adds no HTTP
// route; F-013 adds the routes that call it. It holds no token between calls and caches nothing.
import type { RecordStorePort } from "../../../../connectors/record-store/port";

export interface SignedInUser {
  /** The user's id in the hub, for diagnostics. */
  reference: string;
  /** The user's own delegated token for the record store. */
  token: string;
}

/** The port's operations with the caller already filled in. */
export type UserRecordStore = {
  [Operation in Exclude<keyof RecordStorePort, "capabilities">]: RecordStorePort[Operation] extends (context: never, ...rest: infer Rest) => infer Result
    ? (...rest: Rest) => Result
    : never;
};

export interface RecordsGateway {
  /** The record store as one signed-in user, for one web request. */
  forUser(user: SignedInUser, requestIdentifier: string): UserRecordStore;
}

/** One line of the gateway's log: the operation and the request id, never a record value or a token (FR-012). */
export interface GatewayLogEntry {
  operation: string;
  requestIdentifier: string;
}

export function createRecordsGateway(connector: RecordStorePort, log: (entry: GatewayLogEntry) => void = () => undefined): RecordsGateway {
  return {
    forUser(user, requestIdentifier) {
      const context = {
        identity: { kind: "signed-in" as const, reference: user.reference },
        userToken: user.token,
        requestContext: { requestIdentifier },
      };
      // The request id passes through unchanged; the entry is made as the call is sent.
      const noted = <Result>(operation: string, send: () => Result): Result => {
        log({ operation, requestIdentifier });
        return send();
      };
      return {
        health: () => noted("health", () => connector.health(context)),
        createRecord: (...rest) => noted("createRecord", () => connector.createRecord(context, ...rest)),
        readRecord: (...rest) => noted("readRecord", () => connector.readRecord(context, ...rest)),
        listRecords: (...rest) => noted("listRecords", () => connector.listRecords(context, ...rest)),
        updateRecord: (...rest) => noted("updateRecord", () => connector.updateRecord(context, ...rest)),
        archiveRecord: (...rest) => noted("archiveRecord", () => connector.archiveRecord(context, ...rest)),
        associate: (...rest) => noted("associate", () => connector.associate(context, ...rest)),
        searchRecords: (...rest) => noted("searchRecords", () => connector.searchRecords(context, ...rest)),
        listChangesSince: (...rest) => noted("listChangesSince", () => connector.listChangesSince(context, ...rest)),
        readChangeHistory: (...rest) => noted("readChangeHistory", () => connector.readChangeHistory(context, ...rest)),
      };
    },
  };
}
