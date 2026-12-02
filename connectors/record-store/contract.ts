// The connector's side of the record store contract (FR-007, SIM-CON-03).
// The records mock reads the same file through mocks/shared/contract-loader.ts.
import { loadOpenApiContract, type OpenApiContract } from "../shared/openapi-contract";

export const RECORD_STORE_CONTRACT_PATH =
  "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";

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
