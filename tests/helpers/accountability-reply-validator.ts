// F-026 T001 (FR-017, NFR-INT-09, FR-010): checks one reply of an accountability door against the contract.
// Every object in the contract sets additionalProperties: false, so a reply that carries a property the contract does
// not declare fails here. The door tests and the reply-schema test (T063) call `validateAccountabilityReply`.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { dereference, loadContractFile, type Json } from "./openapi-refs";

export const ACCOUNTABILITY_CONTRACT = "specs/026-accountability-view/contracts/accountability-bff.openapi.yaml";

/** The three doors, by the operation id the contract gives them. */
export type AccountabilityDoor = "list" | "board" | "owners";

const PATH_OF: Record<AccountabilityDoor, string> = {
  list: "/api/v1/accountability",
  board: "/api/v1/accountability/board",
  owners: "/api/v1/accountability/owners",
};

type Check = (value: unknown) => boolean;
type CheckWithErrors = Check & { errors?: unknown };

const compiled = new Map<string, CheckWithErrors>();

function checkFor(door: AccountabilityDoor, status: number): CheckWithErrors | undefined {
  const key = `${door}:${status}`;
  const cached = compiled.get(key);
  if (cached) return cached;
  const operation = (loadContractFile(ACCOUNTABILITY_CONTRACT).paths as Record<string, Json>)[PATH_OF[door]].get as Json;
  const response = (operation.responses as Json)[String(status)];
  if (response === undefined) return undefined;
  const landed = dereference(ACCOUNTABILITY_CONTRACT, response) as Json;
  const schema = ((landed.content as Json | undefined)?.["application/json"] ?? (landed.content as Json | undefined)?.["application/problem+json"]) as
    | Json
    | undefined;
  if (schema === undefined) return undefined;
  // OpenAPI words such as x-data-class are not JSON Schema, so strict mode is off.
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const check = ajv.compile(schema.schema as Json) as CheckWithErrors;
  compiled.set(key, check);
  return check;
}

/**
 * Problems found in one reply, as short sentences; an empty list means the reply matches the contract.
 * A status the contract does not declare for the door is itself a problem.
 */
export function validateAccountabilityReply(door: AccountabilityDoor, status: number, body: unknown): string[] {
  const check = checkFor(door, status);
  if (check === undefined) return [`${door} door: the contract declares no body for status ${status}`];
  if (check(body)) return [];
  return [`${door} door, status ${status}: ${JSON.stringify(check.errors)}`];
}
