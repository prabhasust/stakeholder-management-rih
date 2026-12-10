// F-023: what the risk door tests share. It calls the risk doors on a started system as a seeded user, checks replies
// against the risk contract, and reads the risk answer key, so every expected value comes from the pack (FR-027).
// Test-only: nothing here is loaded by the hub or a mock.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import type { RiskAnswerKey } from "../../data/synthetic/risk-answer-key";
import { layoutRisks, type LaidRisk, type RiskLayout } from "../../data/synthetic/risk-layout";
import { canberraDateOf } from "../../packages/commitment-rules";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { dereference, followRef, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

export const RISK_CONTRACT = "specs/023-risk-and-escalation-register/contracts/risk-bff.openapi.yaml";

let loadedKey: RiskAnswerKey | undefined;
export function riskKey(): RiskAnswerKey {
  loadedKey ??= JSON.parse(readFileSync("data/synthetic/answer-key/risk-answer-key.json", "utf8")) as RiskAnswerKey;
  return loadedKey;
}

/** The key's entries whose case id starts with the given text; fails when there are none, so no test checks nothing. */
export function entriesFor(...prefixes: string[]): RiskAnswerKey["entries"] {
  const found = riskKey().entries.filter((entry) => prefixes.some((prefix) => entry.caseId === prefix || entry.caseId.startsWith(`${prefix}-`)));
  if (found.length === 0) throw new Error(`The risk answer key has no entry for ${prefixes.join(", ")}.`);
  return found;
}

let loadedLayout: RiskLayout | undefined;
/** The pack's risk plan resolved to rows: for the ids a test needs (a risk, a user, a category). */
export function riskLayout(): RiskLayout {
  loadedLayout ??= layoutRisks((JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers);
  return loadedLayout;
}

export function laidRisk(caseId: string): LaidRisk {
  const risk = riskLayout().risks.find((candidate) => candidate.caseId === caseId);
  if (!risk) throw new Error(`No risk ${caseId} in the pack.`);
  return risk;
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * A date the records mock returned, moved back to the pack's own calendar. The mock moves every seeded date by the days
 * between the pack's day T and today (SYN-TIM-01), and the answer key is written in pack dates. Today is the Canberra day,
 * as the mock counts it (canberraDateOf, F-021), so the move agrees at every hour of the UTC day.
 */
export function packDate(returned: string): string {
  const anchor = Date.parse((JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { calendarAnchorT: string }).calendarAnchorT);
  const days = Math.round((Date.parse(canberraDateOf(new Date())) - anchor) / DAY);
  return new Date(Date.parse(returned) - days * DAY).toISOString();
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

const BASE = "/api/v1/risks";

const queryOf = (parameters: Record<string, string | number | boolean | undefined>) => {
  const query = new URLSearchParams(Object.entries(parameters).flatMap(([name, value]) => (value === undefined ? [] : [[name, String(value)]])));
  return query.size === 0 ? "" : `?${query.toString()}`;
};

export const riskDoors = {
  list: (system: StartedSystem, token: string, parameters: Record<string, string | number | boolean | undefined> = {}) =>
    callBackend(system, token, "GET", `${BASE}${queryOf(parameters)}`),
  matrix: (system: StartedSystem, token: string, parameters: Record<string, string | number | boolean | undefined> = {}) =>
    callBackend(system, token, "GET", `${BASE}/matrix${queryOf(parameters)}`),
  escalated: (system: StartedSystem, token: string) => callBackend(system, token, "GET", `${BASE}/escalated`),
  settings: (system: StartedSystem, token: string) => callBackend(system, token, "GET", `${BASE}/settings`),
  get: (system: StartedSystem, token: string, id: string, requestId?: string) => callBackend(system, token, "GET", `${BASE}/${id}`, { requestId }),
  contacts: (system: StartedSystem, token: string, level: string) => callBackend(system, token, "GET", `${BASE}/settings/escalation-contacts/${level}`),
  /** Any changing door: the method, the path under `/api/v1/risks` and, where the contract has one, the body. */
  change: (system: StartedSystem, token: string, method: "POST" | "PUT" | "PATCH", path: string, body: unknown, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, method, `${BASE}${path}`, { body, headers: headersOf(options), requestId: options.requestId }),
};

const validators = new Map<string, (value: unknown) => string[]>();

/** The errors of a body against one named schema of the risk contract (cross-file references followed). */
export function riskContractErrors(schemaName: string, body: unknown): string[] {
  let validate = validators.get(schemaName);
  if (!validate) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const compiled = ajv.compile(dereference(RISK_CONTRACT, followRef(RISK_CONTRACT, `#/components/schemas/${schemaName}`).node) as Json);
    validate = (value: unknown) => (compiled(value) ? [] : (compiled.errors ?? []).map((error) => `${error.instancePath} ${error.message}`));
    validators.set(schemaName, validate);
  }
  return validate(body);
}
