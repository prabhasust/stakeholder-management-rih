// What the three Dataverse adapters share: how they call CON-08 and what they do when a call fails (T105 to T107).
// Each adapter keeps to canonical field names; the mapping to Dataverse columns is the connector's, not ours.
import type { CallContext, RecordStorePort, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { TableName } from "../../../../packages/canonical-model/types";

/** What an adapter needs: the connector's port, and who the call is made as. */
export interface DataverseAdapterDependencies {
  port: RecordStorePort;
  /** The call context for one call. CON-08 acts as a signed-in user and refuses a service identity. */
  callContext: () => CallContext;
}

/** A call to the store failed. The message names the operation and the shared category, never a value (FR-012). */
export class StoreCallFailed extends Error {
  public constructor(public readonly operation: string, public readonly category: string) {
    super(`The store call ${operation} failed: ${category}`);
  }
}

const PAGE_SIZE = 100;

/**
 * Whether a create was accepted: true when it was, false when the store refused it as a conflict, which for these
 * four tables means a row with the same alternate key is already there (another writer looked first, then wrote).
 * Any other failure is thrown.
 */
export function createdOrAlreadyThere(result: ConnectorResult<unknown>): boolean {
  if (result.status === "failure" && result.error.category === "conflict") return false;
  unwrap(result);
  return true;
}

/** The value of a successful result, or a thrown `StoreCallFailed`. */
export function unwrap<T>(result: ConnectorResult<T>): T {
  if (result.status === "failure") throw new StoreCallFailed(result.operation, result.error.category);
  return result.value;
}

/** Every row of a table whose fields equal `where`, in the order the store returns them, page by page. */
export async function listAll(
  deps: DataverseAdapterDependencies,
  table: TableName,
  where: Record<string, string>,
  fields: string[],
): Promise<StoredRecord[]> {
  const rows: StoredRecord[] = [];
  let cursor: string | undefined;
  do {
    const page = unwrap(await deps.port.listRecords(deps.callContext(), table, { where, fields, pageSize: PAGE_SIZE, cursor }));
    rows.push(...page.records);
    cursor = page.nextCursor;
  } while (cursor !== undefined);
  return rows;
}

/** The one row whose fields equal `where`, or nothing. */
export async function findOne(
  deps: DataverseAdapterDependencies,
  table: TableName,
  where: Record<string, string>,
  fields: string[],
): Promise<StoredRecord | undefined> {
  return (await listAll(deps, table, where, fields))[0];
}

/** A column the adapter may not change is refused here, before anything is sent. */
export function refuseOtherColumns(update: object, allowed: readonly string[], table: string): void {
  for (const column of Object.keys(update)) {
    if (!allowed.includes(column)) throw new Error(`${table}: ${column} cannot be updated`);
  }
}
