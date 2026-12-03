// A CON-08 stand-in for the documents gateway tests: it answers `readRecord` with the parent's scope and sensitivity, or
// with a failure, and records every read. The documents gateway uses no other CON-08 operation.
import type { CallContext, RecordStorePort } from "../../connectors/record-store/port";
import { createFailureResult, createSuccessResult } from "../../connectors/shared/result";

export interface ParentRead { table: string; id: string; userToken: string; requestIdentifier: string }

export function recordStoreStandIn(parent: { scope: string; sensitivity: string } | { failWith: "not_found" | "unavailable" }, reads: ParentRead[]): RecordStorePort {
  const notUsed = async (): Promise<never> => { throw new Error("not used by the documents gateway"); };
  return {
    health: notUsed, capabilities: () => createSuccessResult({ operation: "capabilities", value: [] }),
    createRecord: notUsed, listRecords: notUsed, updateRecord: notUsed, archiveRecord: notUsed, associate: notUsed,
    searchRecords: notUsed, listChangesSince: notUsed, readChangeHistory: notUsed,
    async readRecord(context: CallContext, table, id) {
      reads.push({ table, id, userToken: context.userToken, requestIdentifier: context.requestContext.requestIdentifier });
      if ("failWith" in parent) return createFailureResult({ operation: "readRecord", category: parent.failWith, durationMilliseconds: 0, retryCount: 0 });
      return createSuccessResult({ operation: "readRecord", value: { id, version: "1", scope: parent.scope, sensitivity: parent.sensitivity } });
    },
  };
}
