// A CON-08 stand-in for the documents gateway tests: it answers `readRecord` with the parent's scope and sensitivity, or
// with a failure, and records every read. F-009 (T041): the gateway also reads the access settings (the setting table)
// as the user, to check each folder on the confirmed groups, so `listRecords` of the setting table lists the seeded
// settings rows. The documents gateway uses no other CON-08 operation.
import { readFileSync } from "node:fs";
import type { CallContext, RecordStorePort } from "../../connectors/record-store/port";
import { createFailureResult, createSuccessResult } from "../../connectors/shared/result";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { seededSettingRecords } from "../support/seeded-access-settings";

export interface ParentRead { table: string; id: string; userToken: string; requestIdentifier: string }

/**
 * F-009: confirmed groups that open every document folder (both team scopes, cleared to restricted), taken from the
 * seeded hub user the access answer key gives that access. F-007's tests are about the gateway's other duties, so
 * their user may open every folder and what they check is unchanged.
 */
export function groupsClearedForEveryFolder(): string[] {
  const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
  const user = key.seededHubUsers.find((candidate) =>
    candidate.clearance.network === "restricted" && candidate.clearance["retail-facing"] === "restricted" && candidate.roles.length > 0);
  if (!user) throw new Error("The access answer key holds no user cleared to restricted in both team scopes.");
  return [...user.groupIds];
}

export function recordStoreStandIn(parent: { scope: string; sensitivity: string } | { failWith: "not_found" | "unavailable" }, reads: ParentRead[]): RecordStorePort {
  const notUsed = async (): Promise<never> => { throw new Error("not used by the documents gateway"); };
  return {
    health: notUsed, capabilities: () => createSuccessResult({ operation: "capabilities", value: [] }),
    createRecord: notUsed, updateRecord: notUsed, archiveRecord: notUsed, associate: notUsed,
    searchRecords: notUsed, listChangesSince: notUsed, readChangeHistory: notUsed,
    async listRecords(_context: CallContext, table) {
      if (table !== "setting") return notUsed();
      return createSuccessResult({ operation: "listRecords", value: { records: seededSettingRecords() } });
    },
    async readRecord(context: CallContext, table, id) {
      reads.push({ table, id, userToken: context.userToken, requestIdentifier: context.requestContext.requestIdentifier });
      if ("failWith" in parent) return createFailureResult({ operation: "readRecord", category: parent.failWith, durationMilliseconds: 0, retryCount: 0 });
      return createSuccessResult({ operation: "readRecord", value: { id, version: "1", scope: parent.scope, sensitivity: parent.sensitivity } });
    },
  };
}
