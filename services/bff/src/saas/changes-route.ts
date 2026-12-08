// GET /api/v1/saas/changes: product ids and change times of records changed since a time, never their content
// (FR-001, FR-018; DEC-F041-07). Each request reads the product through all its pages and returns one page of ours.
import type { ConnectorError } from "../../../../connectors/shared/result";
import type { ProblemKind } from "../api/problem";
import { refusalOfNonAdministrator, type AdministratorCheck, type SaasCaller } from "./administrator-only";
import type { SaasBackendServices } from "./settings";

const PARAMETERS = ["changedSince", "pageSize", "cursor"];
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/;
const CURSOR = /^[A-Za-z0-9_-]{1,200}$/;
const LONGEST_RETRY_AFTER_SECONDS = 60;

export interface Change {
  productId: string;
  changedAt: string;
}

export type ChangesOutcome =
  | { kind: "reply"; body: { changes: Change[]; nextCursor: string | null } }
  | { kind: "problem"; problem: ProblemKind; field?: string; retryAfterSeconds?: number };

interface ChangesQuery {
  changedSince: string;
  pageSize: number;
  after?: Change;
}

/** Oldest change first, then by id, so a cursor always means the same place. */
const compare = (left: Change, right: Change): number =>
  Date.parse(left.changedAt) - Date.parse(right.changedAt) || left.productId.localeCompare(right.productId);

const cursorOf = (change: Change): string => Buffer.from(`${change.changedAt}|${change.productId}`).toString("base64url");

function readCursor(cursor: string): Change | undefined {
  if (!CURSOR.test(cursor)) return undefined;
  const [changedAt = "", productId = ""] = Buffer.from(cursor, "base64url").toString("utf8").split("|");
  return DATE_TIME.test(changedAt) && productId !== "" ? { changedAt, productId } : undefined;
}

/** The query, or the name of the parameter at fault. */
function readQuery(query: URLSearchParams): ChangesQuery | { field: string } {
  const unknown = [...query.keys()].find((name) => !PARAMETERS.includes(name) || query.getAll(name).length > 1);
  if (unknown !== undefined) return { field: unknown.slice(0, 64) };
  const changedSince = query.get("changedSince") ?? "";
  if (!DATE_TIME.test(changedSince) || Number.isNaN(Date.parse(changedSince))) return { field: "changedSince" };
  const pageSize = Number(query.get("pageSize") ?? 50);
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) return { field: "pageSize" };
  const cursor = query.get("cursor");
  if (cursor === null) return { changedSince, pageSize };
  const after = readCursor(cursor);
  return after ? { changedSince, pageSize, after } : { field: "cursor" };
}

/** What a product failure means to our caller. The product refusing the hub is never the caller being refused. */
export function problemOfProductFailure(error: ConnectorError): { problem: ProblemKind; retryAfterSeconds?: number } {
  if (error.category === "timeout") return { problem: "timeout" };
  if (error.category === "bad_data") return { problem: "bad_data" };
  if (error.category !== "throttled") return { problem: "unavailable" };
  const seconds = Math.ceil((error.retryAfterMilliseconds ?? 1000) / 1000);
  return { problem: "throttled", retryAfterSeconds: Math.min(LONGEST_RETRY_AFTER_SECONDS, Math.max(1, seconds)) };
}

export async function readSaasChanges(
  check: AdministratorCheck, saas: SaasBackendServices, caller: SaasCaller, query: URLSearchParams,
): Promise<ChangesOutcome> {
  const refused = await refusalOfNonAdministrator(check, caller, "read");
  if (refused) return { kind: "problem", problem: refused };
  const asked = readQuery(query);
  if ("field" in asked) return { kind: "problem", problem: "bad_request", field: asked.field };

  const context = { requestContext: { requestIdentifier: caller.requestId }, actingAs: "service" as const };
  const read = await saas.product.readChangedRecords(context, { changedSince: asked.changedSince });
  if (read.status === "failure") return { kind: "problem", ...problemOfProductFailure(read.error) };

  const all = read.value.map(({ productId, changedAt }) => ({ productId, changedAt })).sort(compare);
  const { after } = asked;
  const remaining = after ? all.filter((change) => compare(change, after) > 0) : all;
  const changes = remaining.slice(0, asked.pageSize);
  const nextCursor = remaining.length > changes.length ? cursorOf(changes[changes.length - 1] as Change) : null;
  return { kind: "reply", body: { changes, nextCursor } };
}
