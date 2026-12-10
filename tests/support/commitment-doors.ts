// F-021: what the commitment door tests share. It calls the commitment doors on a started system as a seeded user, checks
// replies against the commitment contract, and reads the commitment answer key, so every expected value comes from the pack
// (FR-033). Test-only: nothing here is loaded by the hub or a mock.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import type { CommitmentAnswerKey } from "../../data/synthetic/commitment-answer-key";
import { layoutCommitments, type CommitmentLayout, type LaidCommitment } from "../../data/synthetic/commitment-layout";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { dereference, followRef, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

export const COMMITMENT_CONTRACT = "specs/021-commitments-and-obligations/contracts/commitment-bff.openapi.yaml";

/**
 * The operations whose door a later task builds. Until then each answers 501, and the generic door inventory
 * (door-inventory.test.ts) lets exactly these through. Each door task removes its operation from this list; the
 * commitment inventory fails if a built door is still listed, so the list only shrinks and is empty when F-021 is done.
 */
export const COMMITMENT_DOORS_NOT_BUILT: readonly string[] = [];

let loadedKey: CommitmentAnswerKey | undefined;
export function commitmentKey(): CommitmentAnswerKey {
  loadedKey ??= JSON.parse(readFileSync("data/synthetic/answer-key/commitment-answer-key.json", "utf8")) as CommitmentAnswerKey;
  return loadedKey;
}

/** The key's entries whose case id starts with the given text; fails when there are none, so no test checks nothing. */
export function entriesFor(...prefixes: string[]): CommitmentAnswerKey["entries"] {
  const found = commitmentKey().entries.filter((entry) => prefixes.some((prefix) => entry.caseId === prefix || entry.caseId.startsWith(`${prefix}-`)));
  if (found.length === 0) throw new Error(`The commitment answer key has no entry for ${prefixes.join(", ")}.`);
  return found;
}

let loadedLayout: CommitmentLayout | undefined;
/** The pack's commitment plan resolved to rows: for the ids a test needs (a commitment, a user, a role). */
export function commitmentLayout(): CommitmentLayout {
  loadedLayout ??= layoutCommitments((JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers);
  return loadedLayout;
}

export function laidCommitment(caseId: string): LaidCommitment {
  const commitment = commitmentLayout().commitments.find((candidate) => candidate.caseId === caseId);
  if (!commitment) throw new Error(`No commitment ${caseId} in the pack.`);
  return commitment;
}

export interface WriteHeaders {
  /** The Idempotency-Key; a new one when not given. `null` sends none. */
  key?: string | null;
  /** The If-Match version. */
  version?: string;
  requestId?: string;
}

function headersOf(options: WriteHeaders): Record<string, string> {
  const headers: Record<string, string> = {};
  if (options.key !== null) headers["idempotency-key"] = options.key ?? randomUUID();
  if (options.version !== undefined) headers["if-match"] = options.version;
  return headers;
}

const BASE = "/api/v1/commitments";

const queryOf = (parameters: Record<string, string | number | boolean | undefined>) => {
  const query = new URLSearchParams(Object.entries(parameters).flatMap(([name, value]) => (value === undefined ? [] : [[name, String(value)]])));
  return query.size === 0 ? "" : `?${query.toString()}`;
};

export const commitmentDoors = {
  list: (system: StartedSystem, token: string, parameters: Record<string, string | number | boolean | undefined> = {}) =>
    callBackend(system, token, "GET", `${BASE}${queryOf(parameters)}`),
  board: (system: StartedSystem, token: string, parameters: Record<string, string | number | boolean | undefined> = {}) =>
    callBackend(system, token, "GET", `${BASE}/board${queryOf(parameters)}`),
  summary: (system: StartedSystem, token: string) => callBackend(system, token, "GET", `${BASE}/mine/summary`),
  removed: (system: StartedSystem, token: string, parameters: Record<string, string | number | boolean | undefined> = {}) =>
    callBackend(system, token, "GET", `${BASE}/removed${queryOf(parameters)}`),
  get: (system: StartedSystem, token: string, id: string, requestId?: string) => callBackend(system, token, "GET", `${BASE}/${id}`, { requestId }),
  /** Any changing door: the method, the path under `/api/v1/commitments` and, where the contract has one, the body. */
  change: (system: StartedSystem, token: string, method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body: unknown, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, method, `${BASE}${path}`, { body, headers: headersOf(options), requestId: options.requestId }),
};

const validators = new Map<string, (value: unknown) => string[]>();

/** The errors of a body against one named schema of the commitment contract (cross-file references followed). */
export function commitmentContractErrors(schemaName: string, body: unknown): string[] {
  let validate = validators.get(schemaName);
  if (!validate) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const compiled = ajv.compile(dereference(COMMITMENT_CONTRACT, followRef(COMMITMENT_CONTRACT, `#/components/schemas/${schemaName}`).node) as Json);
    validate = (value: unknown) => (compiled(value) ? [] : (compiled.errors ?? []).map((error) => `${error.instancePath} ${error.message}`));
    validators.set(schemaName, validate);
  }
  return validate(body);
}
