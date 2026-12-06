// The connector's side of the record store contract (FR-007, SIM-CON-03).
// The records mock reads the same file through mocks/shared/contract-loader.ts.
import { loadMergedOpenApiContract, loadOpenApiContract, type OpenApiContract } from "../shared/openapi-contract";

export const RECORD_STORE_CONTRACT_PATH =
  "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";

/** F-006's additions to the slice: the access log table, the bound scope-change action and the count-only read. */
export const ACCESS_OVERLAY_CONTRACT_PATH = "specs/006-access-model/contracts/record-store-access.openapi.yaml";

/**
 * F-005's slice with F-006's overlay merged into it (FR-015, FR-017). The overlay keeps F-005's shared components
 * (ODataError, ClientRequestId, Throttled); a name it defined a second time would be an error. The connector checks
 * every call against this merged contract, and the records mock reads the same two files.
 */
export function loadAccessContracts(): RecordStoreContract {
  return loadMergedOpenApiContract(RECORD_STORE_CONTRACT_PATH, ACCESS_OVERLAY_CONTRACT_PATH);
}

export type RecordStoreContract = OpenApiContract;

/** Loads the record store contract; the connector refuses to start without it. */
export function loadContract(path: string = RECORD_STORE_CONTRACT_PATH): RecordStoreContract {
  return loadOpenApiContract(path);
}

/** Returns the problems found in a reply; an empty list means the reply fits the contract. */
export function validateAgainstContract(
  contract: RecordStoreContract,
  schemaName: string,
  value: unknown,
): string[] {
  return contract.validate(schemaName, value);
}
