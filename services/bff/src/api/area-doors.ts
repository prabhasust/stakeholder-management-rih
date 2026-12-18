// F-033 (T015): what the four new areas share: migration, OneNote import, knowledge sessions and Excel export
// (contracts/migration-bff.openapi.yaml). Each area has its own routes file and its own enable switch. A door of an
// area whose switch is off is refused 403 and logged before anything else is looked at; a door that is switched on and
// not built yet answers 501 until its task builds it. Kept apart from the routes files so they share one check.
import { refusal } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import type { SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import { refuse } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { VerifiedClaims } from "../auth/token-verifier";
import { createRegisterReader } from "../register/register-reads";
import type { RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problem, unavailable } from "./register-write-doors";

export type AreaName = "migration" | "onenote" | "knowledge" | "exports";
export const AREA_NAMES: readonly AreaName[] = ["migration", "onenote", "knowledge", "exports"];

/** The environment variable that switches each area (T015). */
export const AREA_SWITCH_VARIABLES: Record<AreaName, string> = {
  migration: "MIGRATION_ENABLED", onenote: "ONENOTE_IMPORT_ENABLED", knowledge: "KNOWLEDGE_SESSIONS_ENABLED", exports: "EXPORTS_ENABLED",
};

export type AreaSwitches = Record<AreaName, boolean>;

/**
 * Reads the four switches once, at start. ASSUMPTION (P16, fail closed): an unset switch is on in simulated mode (local
 * and test) and off in any other mode; only the exact words `true` and `false` count, and anything else is off.
 */
export function readAreaSwitches(environment: Record<string, string | undefined>, mode: string): AreaSwitches {
  const read = (area: AreaName): boolean => {
    const value = environment[AREA_SWITCH_VARIABLES[area]];
    if (value === undefined) return mode === "simulated";
    return value === "true";
  };
  return { migration: read("migration"), onenote: read("onenote"), knowledge: read("knowledge"), exports: read("exports") };
}

/** One declared operation of an area: its method, path, and what it takes. */
export interface AreaRoute {
  area: AreaName;
  operation: string;
  /** The first path value (a batch id or a session id), as sent; each door checks it. */
  id?: string;
  /** The second path value, where a path has two (a migration row inside its batch), as sent; the door checks it. */
  secondId?: string;
  /** The body limit in characters, for a door that takes a body. */
  bodyLimit?: number;
  /** True only where the contract declares 413: a body over the limit is then 413, elsewhere it is a bad request. */
  answersTooLarge?: boolean;
  takesQuery?: boolean;
}

export interface AreaRouteRow {
  method: "GET" | "POST";
  /** The path with `{…}` values written as `([^/]+)`. */
  path: string;
  operation: string;
  bodyLimit?: number;
  answersTooLarge?: boolean;
  takesQuery?: boolean;
}

/** Turns an area's table of rows into the function the server asks "which door is this request?". */
export function areaRouteFinder(area: AreaName, rows: readonly AreaRouteRow[]): (method: string | undefined, path: string) => AreaRoute | undefined {
  const compiled = rows.map((row) => ({ ...row, pattern: new RegExp(`^${row.path}$`) }));
  return (method, path) => {
    for (const { pattern, path: _path, method: rowMethod, ...rest } of compiled) {
      const match = rowMethod === method ? pattern.exec(path) : null;
      if (match) return { area, ...rest, id: match[1], ...(match[2] === undefined ? {} : { secondId: match[2] }) };
    }
    return undefined;
  };
}

export interface AreaDoorServices extends RegisterDoorServices {
  switches: AreaSwitches;
  /** F-008's outbox, for the `record.change` event of a change an area door makes (F-033 T052). */
  securityEvents?: SecurityEventOutbox;
}

export interface AreaDoorCall {
  claims: VerifiedClaims;
  requestId: string;
  route: AreaRoute;
  method: string;
  /** What the request carried, so a built door can read its query, its JSON body and its two headers (T041). */
  query: URLSearchParams;
  body?: unknown;
  headers?: { idempotencyKey?: string; ifMatch?: string };
}

/** One built door of an area. */
export type AreaDoor = (services: AreaDoorServices, call: AreaDoorCall) => Promise<RegisterDoorOutcome>;

/**
 * The table the refusal is logged against. ASSUMPTION: the access log names a table, and the four areas hold records
 * of these: batches, capture items (a page becomes one), sessions, and documents (a workbook is a file in the user's drive).
 */
const LOGGED_TABLE: Record<AreaName, TableName> = {
  migration: "migration-batch", onenote: "capture-item", knowledge: "knowledge-session", exports: "document",
};

const SWITCHED_OFF = (area: AreaName): RegisterDoorOutcome => ({
  kind: "problem", problem: { kind: "not_allowed", field: area, detail: "This part of the hub is switched off." },
});

/**
 * Serves a door of an area. Switched off: 403 `not_allowed`, one access-log entry, nothing else read. Switched on: the
 * door's own function when built, else `not_built` (the server answers 501).
 */
export async function serveAreaDoor(
  services: AreaDoorServices, call: AreaDoorCall, built: Partial<Record<string, AreaDoor>>,
): Promise<RegisterDoorOutcome> {
  const { area, operation } = call.route;
  if (!services.switches[area]) {
    const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
    if (!reader) return unavailable;
    const action = call.method === "GET" ? "view" : "create";
    const logged = await refuse(reader.request, operation, action, storeTableOf(LOGGED_TABLE[area]), refusal("action_not_allowed"));
    return logged.error.category === "log_unavailable" ? problem("log_unavailable") : SWITCHED_OFF(area);
  }
  const door = built[operation];
  return door ? door(services, call) : { kind: "not_built" };
}
