// The job-control relay (F-009 T034; FR-001 to FR-003; data-model §11, port §7a, ADR-006, CR-F009-03).
// F-012's job-control operations reach the background service only through the backend, so they are decided on the
// CONFIRMED groups (the token's groups the last directory read agrees with), like every other request.
//
// Read in this order:
// 1. `matchRelayRoute`: is this one of the eight relay routes, and are its path, query and Idempotency-Key within the
//    contract's input limits? (pure; a bad input is 400 before anything else)
// 2. `decideRelay`: the three actions ask F-006's job-action decision; the reads ask for the hub_administrator or
//    support_admin role. A refusal sends nothing and never asks for an identity.
// 3. `relayJobControl`: forwards to `jobControl.baseUrl` with the identity from `tokenFor` (never the backend's own
//    bearer), `Idempotency-Key` and `X-Elevation-Ref` unchanged, and returns F-012's reply unchanged.
// The server (server.ts) runs the token check and the membership confirmation before any of this.
import { accessOf, decideAction, JOB_ACTION_TARGET, refusal, type Decision } from "../../../../packages/access-model";
import type { HubRoleId } from "../../../../packages/navigation-catalogue";
import { createAccessSettingsReader, type SettingsListStore } from "../access/access-settings-reader";

export type JobAction = "manual-trigger" | "send-back" | "discard";

/** Who is asking, as the backend's decision left them: the groups and roles the directory confirmed. */
export interface ConfirmedCaller {
  oid: string;
  confirmedGroups: readonly string[];
  roles: readonly HubRoleId[];
  requestId: string;
}

export interface RelayedRequest {
  method: "GET" | "POST";
  url: URL;
  headers: Record<string, string>;
  body?: string;
}

/** F-012's reply, passed back unchanged. */
export interface RelayedReply {
  status: number;
  body: string;
  contentType?: string;
  retryAfter?: string;
}

/** One relay log line: what was asked and what came back. Never a body, an object id or a token (P-06). */
export interface RelayLogLine {
  event: "job-control.relayed" | "job-control.refused";
  operationId: string;
  status: number;
  requestId: string;
}

/** What the backend needs to relay (port §7a). The base address comes from the profile's `jobControl`. */
export interface JobControlServices {
  /** F-006's job-action decision, asked with the CONFIRMED groups (data-model §11). */
  mayTakeJobAction(confirmedGroups: readonly string[], oid: string, action: JobAction): Promise<Decision>;
  /**
   * The caller's identity in the form F-012 accepts: an on-behalf-of token for the background service's audience when
   * hosted, a persona's mock token in simulation. Called only after the decision allows (G3 carry-in 1).
   */
  tokenFor(caller: ConfirmedCaller): Promise<string>;
  /** Sends one request to the background service. Defaults to `fetch` with the backend's call time limit. */
  send?(request: RelayedRequest): Promise<RelayedReply>;
  /** Where relay log lines go. Defaults to standard output. */
  log?(line: RelayLogLine): void;
}

// ----- 1. routes and input limits (contracts/bff-job-control-relay.openapi.yaml) -----

const PREFIX = "/api/job-control/v1";
const JOB_ID = /^[a-z0-9-]{3,64}$/;
const RUN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ITEM_REF = /^[A-Za-z0-9:-]{1,128}$/;
const MIN_IDEMPOTENCY_KEY = 8;
const MAX_IDEMPOTENCY_KEY = 128;
const MAX_CURSOR = 256;
const MAX_PAGE_SIZE = 100;
const MAX_ELEVATION_REF = 128;
/** The discard and manual-trigger bodies: at most 4096 bytes (contract, F-004 input limit). */
export const MAX_RELAY_BODY_CHARACTERS = 4096;

type BodyRule = "none" | "optional" | "required";

export interface RelayRoute {
  operationId: string;
  method: "GET" | "POST";
  /** The F-012 path after `/v1`, built only from validated path values. */
  backgroundPath: string;
  /** Present for the three actions the F-006 job-action decision guards. */
  action?: JobAction;
  body: BodyRule;
  /** Only the two list routes take `cursor` and `pageSize`. */
  query: URLSearchParams;
  idempotencyKey?: string;
  elevationRef?: string;
}

export type RelayMatch = { kind: "route"; route: RelayRoute } | { kind: "bad_request" };

interface RouteShape {
  operationId: string;
  method: "GET" | "POST";
  /** The path after the prefix, split into segments; `:name` is a path value checked by `values`. */
  segments: string[];
  action?: JobAction;
  body: BodyRule;
  takesQuery: boolean;
  takesElevationRef: boolean;
}

const SHAPES: readonly RouteShape[] = [
  { operationId: "relayListJobs", method: "GET", segments: ["jobs"], body: "none", takesQuery: false, takesElevationRef: false },
  { operationId: "relayStartJobNow", method: "POST", segments: ["jobs", ":jobId", "runs"], action: "manual-trigger", body: "optional", takesQuery: false, takesElevationRef: false },
  { operationId: "relayListRuns", method: "GET", segments: ["jobs", ":jobId", "runs"], body: "none", takesQuery: true, takesElevationRef: false },
  { operationId: "relayGetRun", method: "GET", segments: ["runs", ":runId"], body: "none", takesQuery: false, takesElevationRef: false },
  { operationId: "relayListHeldAsideItems", method: "GET", segments: ["held-aside-items"], body: "none", takesQuery: true, takesElevationRef: false },
  { operationId: "relaySendBackHeldAsideItem", method: "POST", segments: ["held-aside-items", ":itemRef", "send-back"], action: "send-back", body: "none", takesQuery: false, takesElevationRef: false },
  { operationId: "relayDiscardHeldAsideItem", method: "POST", segments: ["held-aside-items", ":itemRef", "discard"], action: "discard", body: "required", takesQuery: false, takesElevationRef: false },
  { operationId: "relayReadHeldAsideContent", method: "GET", segments: ["held-aside-items", ":itemRef", "content"], body: "none", takesQuery: false, takesElevationRef: true },
];

const VALUE_RULES: Record<string, RegExp> = { ":jobId": JOB_ID, ":runId": RUN_ID, ":itemRef": ITEM_REF };

/** Whether a request path is one of the relay's paths at all (any method). */
export function isRelayPath(pathname: string): boolean {
  return pathname === PREFIX || pathname.startsWith(`${PREFIX}/`);
}

/** The shape whose segments fit the path, with each path value as sent (still URL-encoded). */
function shapeOf(method: string | undefined, segments: string[]): { shape: RouteShape; values: string[] } | undefined {
  for (const shape of SHAPES) {
    if (shape.method !== method || shape.segments.length !== segments.length) continue;
    const fits = shape.segments.every((part, index) => part.startsWith(":") || part === segments[index]);
    if (fits) return { shape, values: segments.filter((_, index) => shape.segments[index].startsWith(":")) };
  }
  return undefined;
}

/**
 * A path value decoded (a client may send `:` as `%3A`), or undefined when it does not decode. The decoded value is
 * then checked against its pattern, which allows no `/`, `%` or space, so it is safe to put back into a path as is.
 */
function decodedValue(value: string): string | undefined {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

/** `cursor` (at most 256 characters) and `pageSize` (1 to 100), and nothing else. Undefined when the query breaks a limit. */
function listQueryOf(search: URLSearchParams): URLSearchParams | undefined {
  const query = new URLSearchParams();
  for (const [name, value] of search) {
    if (query.has(name)) return undefined;
    if (name === "cursor" && value.length >= 1 && value.length <= MAX_CURSOR) query.set(name, value);
    else if (name === "pageSize" && /^[0-9]{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= MAX_PAGE_SIZE) query.set(name, value);
    else return undefined;
  }
  return query;
}

/**
 * The relay route for a request, or `bad_request` when its path value, query or Idempotency-Key breaks the contract's
 * input limits, or undefined when it is not a relay route (404). Pure.
 */
export function matchRelayRoute(
  method: string | undefined,
  url: URL,
  headers: { idempotencyKey?: string; elevationRef?: string },
): RelayMatch | undefined {
  if (!isRelayPath(url.pathname)) return undefined;
  const found = shapeOf(method, url.pathname.slice(PREFIX.length + 1).split("/"));
  if (!found) return undefined;
  const { shape } = found;
  const values = found.values.map(decodedValue);
  const valueNames = shape.segments.filter((part) => part.startsWith(":"));
  const valuesAreValid = values.every((value, index) => value !== undefined && VALUE_RULES[valueNames[index]].test(value));
  if (!valuesAreValid) return { kind: "bad_request" };

  const query = shape.takesQuery ? listQueryOf(url.searchParams) : (url.search === "" ? new URLSearchParams() : undefined);
  if (!query) return { kind: "bad_request" };

  const { idempotencyKey, elevationRef } = headers;
  const keyIsValid = idempotencyKey !== undefined && idempotencyKey.length >= MIN_IDEMPOTENCY_KEY && idempotencyKey.length <= MAX_IDEMPOTENCY_KEY;
  if (shape.method === "POST" && !keyIsValid) return { kind: "bad_request" };
  const elevationIsValid = elevationRef === undefined || (shape.takesElevationRef && elevationRef.length >= 1 && elevationRef.length <= MAX_ELEVATION_REF);
  if (!elevationIsValid) return { kind: "bad_request" };

  // The F-012 path is rebuilt from the shape and the checked values only, so nothing else the caller sent reaches it.
  let valueIndex = 0;
  const backgroundPath = shape.segments.map((part) => (part.startsWith(":") ? values[valueIndex++] : part)).join("/");
  return {
    kind: "route",
    route: {
      operationId: shape.operationId, method: shape.method, backgroundPath: `/v1/${backgroundPath}`, action: shape.action,
      body: shape.body, query, idempotencyKey: shape.method === "POST" ? idempotencyKey : undefined, elevationRef,
    },
  };
}

// ----- 2. the decision on the confirmed groups (data-model §11) -----

/** F-012's person callers for the reads: `hub-administrator` and `ust-support`. */
const READ_ROLES: readonly HubRoleId[] = ["hub_administrator", "support_admin"];

/** Allowed or refused, before anything is sent. A refusal never asks for an identity. */
export async function decideRelay(route: RelayRoute, caller: ConfirmedCaller, services: JobControlServices): Promise<boolean> {
  if (route.action === undefined) return caller.roles.some((role) => READ_ROLES.includes(role));
  const decision = await services.mayTakeJobAction(caller.confirmedGroups, caller.oid, route.action);
  return decision.allowed;
}

/**
 * F-006's job-action decision, as its background door asks it (`services/background/src/adapters/access-decision-source.ts`):
 * "edit" on the job-action target, from the access settings read for each decision. Here the groups are the confirmed
 * ones. Settings that cannot be read give no role: the action is refused (fail closed, AM-10).
 */
export function createJobActionDecision(settingsStore: SettingsListStore): JobControlServices["mayTakeJobAction"] {
  const reader = createAccessSettingsReader();
  return async (confirmedGroups, oid) => {
    const read = await reader.read(settingsStore);
    if (read.kind === "store-unavailable") return refusal("settings_unusable");
    return decideAction(accessOf(confirmedGroups, read, oid), "edit", JOB_ACTION_TARGET);
  };
}

// ----- 3. the forward -----

/** The reply when the background service does not answer in time: F-012's own Problem shape (contract, cause 3). */
function dependencyUnavailable(requestId: string): RelayedReply {
  return {
    status: 503,
    contentType: "application/problem+json",
    body: JSON.stringify({
      type: "urn:srih:problem:dependency-unavailable", title: "The background service is not available.", status: 503, correlationId: requestId,
    }),
  };
}

/** Sends with `fetch`, stopping after the time limit. No retry: F-012 writes take an Idempotency-Key, so the caller may. */
export function createFetchSend(timeLimitMilliseconds: number): NonNullable<JobControlServices["send"]> {
  return async (request) => {
    const reply = await fetch(request.url, {
      method: request.method, headers: request.headers, body: request.body, signal: AbortSignal.timeout(timeLimitMilliseconds),
    });
    return {
      status: reply.status,
      body: await reply.text(),
      contentType: reply.headers.get("content-type") ?? undefined,
      retryAfter: reply.headers.get("retry-after") ?? undefined,
    };
  };
}

export type RelayOutcome = { kind: "refused" } | { kind: "relayed"; reply: RelayedReply };

/**
 * Decides, then forwards. `body` is the JSON the server already read within the input limit, or undefined.
 * The reply is F-012's, unchanged; a background service that does not answer gives the contract's 503.
 */
export async function relayJobControl(
  route: RelayRoute,
  body: unknown,
  caller: ConfirmedCaller,
  settings: { baseUrl: string; timeLimitMilliseconds: number },
  services: JobControlServices,
): Promise<RelayOutcome> {
  const log = services.log ?? ((line: RelayLogLine) => { process.stdout.write(`${JSON.stringify(line)}\n`); });
  const allowed = await decideRelay(route, caller, services);
  if (!allowed) {
    log({ event: "job-control.refused", operationId: route.operationId, status: 403, requestId: caller.requestId });
    return { kind: "refused" };
  }

  const url = new URL(`${settings.baseUrl.replace(/\/$/, "")}${route.backgroundPath}`);
  url.search = route.query.toString();
  const headers: Record<string, string> = {
    authorization: `Bearer ${await services.tokenFor(caller)}`,
    "x-request-id": caller.requestId,
  };
  if (route.idempotencyKey !== undefined) headers["idempotency-key"] = route.idempotencyKey;
  if (route.elevationRef !== undefined) headers["x-elevation-ref"] = route.elevationRef;
  if (body !== undefined) headers["content-type"] = "application/json";

  const send = services.send ?? createFetchSend(settings.timeLimitMilliseconds);
  let reply: RelayedReply;
  try {
    reply = await send({ method: route.method, url, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    reply = dependencyUnavailable(caller.requestId);
  }
  log({ event: "job-control.relayed", operationId: route.operationId, status: reply.status, requestId: caller.requestId });
  return { kind: "relayed", reply };
}
