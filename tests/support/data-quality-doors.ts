// F-031: what the data quality door tests share. It names the contract, lists its operations with sample paths and statuses, and
// signs in a seeded user by role. Test-only: nothing here is loaded by the hub or a mock.
import { randomUUID } from "node:crypto";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

export const DATA_QUALITY_CONTRACT = "specs/031-data-quality-stewardship-and/contracts/data-quality-bff.openapi.yaml";

/**
 * The operations whose door a later task builds. Until then each answers 501, and the generic door inventory
 * (door-inventory.test.ts) lets exactly these through. Each door task removes its operation from this list; the data quality
 * inventory fails if a built door is still listed, so the list only shrinks and is empty when F-031's doors are done.
 * Built so far: getRecordDataQuality, assignSteward, listStewardCandidates (T040, T041) and listDataQualityItems (T042, for the
 * `no-steward` list; the other four lists answer 501 until their own tasks, so the door stays listed while any list is unbuilt).
 */
export const DATA_QUALITY_DOORS_NOT_BUILT: readonly string[] = [];

/** The first seeded user who holds a role (role ids are F-006's; a test names the role it needs). */
export function seededUserWithRole(role: string): string {
  const user = seededUsers().find((candidate) => candidate.roles.includes(role));
  if (!user) throw new Error(`No seeded user holds ${role}.`);
  return user.hubUserId;
}

export const tokenForRole = (system: StartedSystem, role: string): Promise<string> => system.tokenFor(seededUserWithRole(role));

/** One declared operation with its path filled with sample values, and the statuses its contract declares. */
export interface DeclaredOperation { method: string; path: string; name: string; takesBody: boolean; declared: string[] }

/**
 * Sample values for the path parameters: a list and a record type the contract allows. The list is the last one built (the order of the
 * phases), so `listDataQualityItems` answers 501 until every list is built and then leaves the not-built list.
 */
const SAMPLE_PATH_VALUES: Record<string, string> = { list: "leaver-handover", recordType: "person" };

export function declaredOperations(): DeclaredOperation[] {
  const document = loadContractFile(DATA_QUALITY_CONTRACT);
  return operationsOf(document).map(({ method, path, operation }) => {
    const resolved = dereference(DATA_QUALITY_CONTRACT, operation) as Json;
    return {
      method,
      path: path.replace(/\{([^}]+)\}/g, (_whole, name: string) => SAMPLE_PATH_VALUES[name] ?? randomUUID()),
      name: String(resolved.operationId),
      takesBody: resolved.requestBody !== undefined,
      declared: Object.keys((resolved.responses ?? {}) as Json),
    };
  });
}

/** Calls one declared operation with a fresh Idempotency-Key. A body is sent only where the contract has one. */
export const callDeclared = (system: StartedSystem, token: string, operation: DeclaredOperation, extra: Record<string, string> = {}): Promise<DoorReply> =>
  callBackend(system, token, operation.method, operation.path, {
    ...(operation.takesBody ? { body: {} } : {}),
    headers: { "idempotency-key": randomUUID(), "if-match": "\"1\"", ...extra },
  });
