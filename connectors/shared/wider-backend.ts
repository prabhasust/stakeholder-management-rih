// What the three wider-backend connectors share (F-042: CON-24 warehouse, CON-25 reference database, CON-26 reporting tool;
// contracts/wider-backend-ports.md section 1; data-model section 1). Types that every port uses, the read of a target's
// catalogue record, the refusals that come first in every operation, and the wire answer a client gives back.
// It holds no mode, no address and no target-specific rule: those are in each connector's own folder.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { createFailureResult, type ConnectorFailureResult } from "./result";
import { parseRetryAfter } from "./retry";
import { processingLocationOf, readinessOf, type ConnectorReadiness } from "./readiness";
import type { RequestContext } from "./request-context";
import type { ConnectorIdentity, SharedErrorCategory } from "./types";

export const CATALOGUE_PATH = "governance/semantics/integration-catalogue.yaml";

/** The person on whose behalf a call is made, with their token for THIS target's audience (FR-015). Never logged. */
export interface CallContext {
  identity: ConnectorIdentity;
  userToken?: string;
  requestContext: RequestContext;
}

/** Limits a caller may tighten for one call. They never loosen the connector's own (data-model section 1). */
export interface CallLimits {
  maxAttempts?: number;
  timeoutMilliseconds?: number;
}

/** The part of a catalogue record that decides what may be sent (data-model section 1). */
export interface TargetRecord {
  approvedDataClasses: string[];
  processingLocation: "Australia" | undefined;
}

/** A field not sent. Never a value (FR-012, DC-08). A record left out whole has `fieldName: "(record)"`. */
export interface DroppedFieldLogEntry {
  fieldName: string;
  dataClass: string;
  recordId: string;
  requestIdentifier: string;
}

/** A record a gateway hands to a connector: the table and every readable field, not masked. Structural, so F-006's `ExportRecord` fits. */
export interface ExportableRecord {
  table: string;
  record: Record<string, unknown> & { id: string };
}

/** The two setting-derived inputs of the row rules (data-model section 3.1). */
export interface ExportRowRules {
  ringFencedScopes: readonly string[];
  tablesWithUnreadableOpinion: readonly string[];
}

/** One record left out of a load or push, and why (data-model section 3.3). */
export interface RefusedRow {
  sourceRecordId: string;
  reason: string;
}

/** What a client brings back from one HTTPS call. */
export type WiderResponse =
  | { kind: "reply"; status: number; headers: Readonly<Record<string, string | undefined>>; body: string }
  | { kind: "too_large" }
  | { kind: "timeout" }
  | { kind: "connection_failed" };

/** Who is asking, as the client sends it: the person's token and the request id (`x-ms-client-request-id`). */
export interface WiderAttempt {
  userToken: string;
  requestIdentifier: string;
}

/** The catalogue record of a target, read from the file every time it is asked (a person's change takes effect at once). */
export function readTargetRecord(systemId: string, cataloguePath: string = CATALOGUE_PATH): TargetRecord {
  const catalogue = parse(readFileSync(cataloguePath, "utf8")) as Record<string, unknown>;
  const systems = Object.values(catalogue).filter(Array.isArray).flat() as Array<{ id?: string; data_classes?: string[]; residency?: string }>;
  const entry = systems.find((system) => system.id === systemId);
  return { approvedDataClasses: [...(entry?.data_classes ?? [])], processingLocation: processingLocationOf(entry?.residency) };
}

/** Readiness of a target record (OI-01, NFR-ARC-02). */
export const readinessOfRecord = (record: TargetRecord): ConnectorReadiness => readinessOf(record);

/** Step 1 of the refusal order: a blocked connector gives `not_allowed` with the rule id, before anything else is looked at. */
export function refusalForReadiness(operation: string, readiness: ConnectorReadiness, startedAt: number): ConnectorFailureResult | undefined {
  if (readiness.state === "ready") return undefined;
  return createFailureResult({ operation, category: "not_allowed", ruleId: readiness.ruleId, durationMilliseconds: Date.now() - startedAt, retryCount: 0 });
}

/** Step 2: the caller must be a signed-in person with a token. A service identity or no token is `unauthorised` (FR-015). */
export function refusalForIdentity(operation: string, context: CallContext, startedAt: number): ConnectorFailureResult | undefined {
  if (context.identity?.kind === "signed-in" && typeof context.userToken === "string" && context.userToken.length > 0) return undefined;
  return createFailureResult({ operation, category: "unauthorised", durationMilliseconds: Date.now() - startedAt, retryCount: 0 });
}

/** A `bad_data` refusal of the hub's own input, naming the field and never its value. */
export function refusalForInput(operation: string, fieldName: string, startedAt: number, ruleId?: string): ConnectorFailureResult {
  return createFailureResult({ operation, category: "bad_data", fieldName, ruleId, durationMilliseconds: Date.now() - startedAt, retryCount: 0 });
}

/** The failure a target's answer stands for, from its status alone; no text of the reply is read (FR-011). */
export function categoryOfResponse(response: WiderResponse): { category: SharedErrorCategory; retryAfterMilliseconds?: number } | undefined {
  if (response.kind === "timeout") return { category: "timeout" };
  if (response.kind === "connection_failed") return { category: "unavailable" };
  if (response.kind === "too_large") return { category: "bad_data" };
  if (response.status >= 200 && response.status < 300) return undefined;
  switch (response.status) {
    case 400: return { category: "bad_data" };
    case 401: return { category: "unauthorised" };
    case 403: return { category: "forbidden" };
    case 404: return { category: "not_found" };
    case 409: return { category: "conflict" };
    case 429: {
      const header = response.headers["retry-after"];
      return { category: "throttled", ...(header === undefined ? {} : { retryAfterMilliseconds: parseRetryAfter(header, 0) }) };
    }
    // A 502 with a body that is not JSON is the malformed answer of F-002's bad-data mode (FR-011): an answer the hub cannot read.
    case 502: return { category: jsonOf(response) === undefined ? "bad_data" : "unavailable" };
    case 500: case 503: case 504: return { category: "unavailable" };
    // A status the contract does not name is an answer the hub cannot read.
    default: return { category: "bad_data" };
  }
}

/** The body of a reply as JSON, or `undefined` when it is not JSON. */
export function jsonOf(response: WiderResponse): unknown {
  if (response.kind !== "reply") return undefined;
  try {
    return JSON.parse(response.body);
  } catch {
    return undefined;
  }
}

/** `loadId` and `pushId`-style ids are checked here so a path is never built from text the contract would refuse. */
export const LOAD_ID_PATTERN = /^LOAD-[A-Za-z0-9-]{1,60}$/;
