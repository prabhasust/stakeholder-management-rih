// F-045 T003 (FR-016, NFR-001): checks one reply of a policy watch door against the contract.
// Every object in the contract sets additionalProperties: false, so a reply that carries a property the contract does
// not declare fails here. The door tests and the harness (T017, T018) call `validatePolicyWatchReply`.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { dereference, loadContractFile, operationsOf, type Json } from "./openapi-refs";

export const POLICY_WATCH_CONTRACT = "specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml";
export const POLICY_WATCH_ANSWER_KEY_SCHEMA = "specs/045-policy-and-consultation-watch/contracts/policy-watch-answer-key.schema.json";

/** The seven operation ids of the contract, in the order the contract lists them (DEC-F045-16). */
export const POLICY_WATCH_OPERATION_IDS = [
  "listWatchItems",
  "getWatchItem",
  "decideSuggestion",
  "linkWatchItem",
  "removeWatchLink",
  "recordReceipt",
  "listLinkedWatchItems",
] as const;

export type PolicyWatchOperationId = (typeof POLICY_WATCH_OPERATION_IDS)[number];

type CheckWithErrors = ((value: unknown) => boolean) & { errors?: unknown };

const compiled = new Map<string, CheckWithErrors>();

/** The operation ids found in the contract file, as written. */
export function operationIdsInContract(): string[] {
  return operationsOf(loadContractFile(POLICY_WATCH_CONTRACT)).map((entry) => String(entry.operation.operationId));
}

function operationFor(operationId: PolicyWatchOperationId): Json {
  const found = operationsOf(loadContractFile(POLICY_WATCH_CONTRACT)).find((entry) => entry.operation.operationId === operationId);
  if (found === undefined) throw new Error(`The contract has no operation ${operationId}.`);
  return found.operation;
}

function checkFor(operationId: PolicyWatchOperationId, status: number): CheckWithErrors | undefined {
  const key = `${operationId}:${status}`;
  const cached = compiled.get(key);
  if (cached) return cached;
  const response = (operationFor(operationId).responses as Json)[String(status)];
  if (response === undefined) return undefined;
  const landed = dereference(POLICY_WATCH_CONTRACT, response) as Json;
  const content = landed.content as Json | undefined;
  const media = (content?.["application/json"] ?? content?.["application/problem+json"]) as Json | undefined;
  if (media === undefined) return undefined;
  // OpenAPI words such as x-data-class are not JSON Schema, so strict mode is off.
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const check = ajv.compile(media.schema as Json) as CheckWithErrors;
  compiled.set(key, check);
  return check;
}

/**
 * Problems found in one reply, as short sentences; an empty list means the reply matches the contract.
 * A status the contract does not declare for the operation is itself a problem.
 */
export function validatePolicyWatchReply(operationId: PolicyWatchOperationId, status: number, body: unknown): string[] {
  const check = checkFor(operationId, status);
  if (check === undefined) return [`${operationId}: the contract declares no body for status ${status}`];
  if (check(body)) return [];
  return [`${operationId}, status ${status}: ${JSON.stringify(check.errors)}`];
}
