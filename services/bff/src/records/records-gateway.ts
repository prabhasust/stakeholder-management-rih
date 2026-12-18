// The BFF records gateway (FR-001, FR-012): passes the signed-in user's identity and the web app's request
// identifier to the record store connector, so the store judges every call as that user. It adds no HTTP
// route; F-013 adds the routes that call it. It holds no token between calls and caches nothing.
import type { InteractionStorePort, RecordStorePort } from "../../../../connectors/record-store/port";
import { createFailureResult } from "../../../../connectors/shared/result";

export interface SignedInUser {
  /** The user's id in the hub, for diagnostics. */
  reference: string;
  /** The user's own delegated token for the record store. */
  token: string;
}

/** The port's operations with the caller already filled in. */
type AsUser<Port, Skipped extends keyof Port = never> = {
  [Operation in Exclude<keyof Port, Skipped>]: Port[Operation] extends (context: never, ...rest: infer Rest) => infer Result
    ? (...rest: Rest) => Result
    : never;
};

/** F-016 CR-F016-02 D: `disassociate` is the one operation of F-016's port that access-controlled changes use. */
export type UserRecordStore = AsUser<RecordStorePort, "capabilities"> & Pick<AsUser<InteractionStorePort>, "disassociate" | "listRelated">
  // F-016 T035: the restore of a removed interaction. Optional so a store that cannot restore (a test double) needs none;
  // the gateway always supplies it, answering "unavailable" when the connector has none.
  // CR-F016-09: the hidden-links question is optional the same way.
  & Partial<Pick<AsUser<InteractionStorePort>, "restoreRecord" | "hasHiddenLinks">>;

export interface RecordsGateway {
  /** The record store as one signed-in user, for one web request. */
  forUser(user: SignedInUser, requestIdentifier: string): UserRecordStore;
}

/** One line of the gateway's log: the operation and the request id, never a record value or a token (FR-012). */
export interface GatewayLogEntry {
  operation: string;
  requestIdentifier: string;
}

export function createRecordsGateway(connector: RecordStorePort & Partial<InteractionStorePort>, log: (entry: GatewayLogEntry) => void = () => undefined): RecordsGateway {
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
        // A connector with no `disassociate` cannot take a topic off: the reply says unavailable (fail closed).
        disassociate: (...rest) => noted("disassociate", async () => connector.disassociate?.(context, ...rest)
          ?? createFailureResult({ operation: "disassociate", category: "unavailable", durationMilliseconds: 0, retryCount: 0 })),
        restoreRecord: (...rest) => noted("restoreRecord", async () => connector.restoreRecord?.(context, ...rest)
          ?? createFailureResult({ operation: "restoreRecord", category: "unavailable", durationMilliseconds: 0, retryCount: 0 })),
        // A connector that cannot answer is "unavailable", so a confirm or a date change is not made on a guess.
        hasHiddenLinks: (...rest) => noted("hasHiddenLinks", async () => connector.hasHiddenLinks?.(context, ...rest)
          ?? createFailureResult({ operation: "hasHiddenLinks", category: "unavailable", durationMilliseconds: 0, retryCount: 0 })),
        // The topics of an interaction (F-016): a connector with no `listRelated` cannot read them, so the reply is unavailable.
        listRelated: (...rest) => noted("listRelated", async () => connector.listRelated?.(context, ...rest)
          ?? createFailureResult({ operation: "listRelated", category: "unavailable", durationMilliseconds: 0, retryCount: 0 })),
        searchRecords: (...rest) => noted("searchRecords", () => connector.searchRecords(context, ...rest)),
        listChangesSince: (...rest) => noted("listChangesSince", () => connector.listChangesSince(context, ...rest)),
        readChangeHistory: (...rest) => noted("readChangeHistory", () => connector.readChangeHistory(context, ...rest)),
      };
    },
  };
}
