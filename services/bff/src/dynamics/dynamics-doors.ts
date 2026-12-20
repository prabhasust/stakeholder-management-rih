// F-039 T036 (contracts/f039-bff.openapi.yaml): the four Dynamics 365 read doors, onto CON-19. Each call is the signed-in
// user's own: the user's token for Dynamics 365 is passed to the connector, which asks Dynamics 365 as that user, so what
// comes back is what that user may read there (FR-001, FR-002). Nothing is cached and nothing is written (FR-018).
// A disabled connector is a 503 whose cause is only in the log, so a caller cannot tell why (FR-013).
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { DynamicsPort } from "../../../../connectors/dynamics-365/port";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { ProblemKind } from "../api/problem";
import type { LogReason } from "../logging/auth-log";
import type { F039Operation } from "../api/f039-doors";

/** What the doors need beyond the connector: the user's token for Dynamics 365. */
export interface DynamicsServices {
  connector: DynamicsPort;
  /** The signed-in user's token for Dynamics 365; undefined when none can be had, which the door answers as unavailable. */
  userTokenFor(claims: VerifiedClaims): Promise<string | undefined>;
}

export type DynamicsOperation = Exclude<F039Operation, "callAppAction">;

export type DynamicsDoorOutcome =
  | { kind: "reply"; body: unknown }
  | { kind: "problem"; problem: ProblemKind; reason: LogReason; retryAfterSeconds?: number; field?: string };

export interface DynamicsDoorCall {
  claims: VerifiedClaims;
  requestId: string;
  operation: DynamicsOperation;
  path: string;
  query: URLSearchParams;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE_TOKEN = /^[A-Za-z0-9_-]{1,512}$/;
const PAGE_SIZE_MAXIMUM = 50;
/** The longest wait the hub asks of a caller (the contract's Retry-After range is 1 to 60). */
const LONGEST_RETRY_AFTER_SECONDS = 60;

/** The connector's own reasons for being off. Dynamics 365 never says these, so they are never a 403. */
const DISABLED_RULES: readonly string[] = ["live_refused", "setting_missing", "location_not_approved", "no_class_approved"];
/** The connector's reasons for refusing the caller's input: a 400, with the field the input was for. */
const INPUT_RULES: Record<string, string | undefined> = { page_token_invalid: "pageToken", page_size_not_allowed: "pageSize", id_not_valid: undefined };

const problem = (kind: ProblemKind, reason: LogReason, extra: { retryAfterSeconds?: number; field?: string } = {}): DynamicsDoorOutcome =>
  ({ kind: "problem", problem: kind, reason, ...extra });

/** The id in the address, or nothing when it is not valid percent-encoding. */
function lastSegment(path: string): string | undefined {
  try {
    return decodeURIComponent(path.slice(path.lastIndexOf("/") + 1));
  } catch {
    return undefined;
  }
}

/** The page size and token of a list call, or the field that is wrong. */
function pageOf(query: URLSearchParams): { pageSize?: number; pageToken?: string } | { badField: string | undefined } {
  const names = [...query.keys()];
  const unknown = names.find((name) => name !== "pageSize" && name !== "pageToken");
  if (unknown !== undefined) return { badField: undefined };
  if (query.getAll("pageSize").length > 1) return { badField: "pageSize" };
  if (query.getAll("pageToken").length > 1) return { badField: "pageToken" };
  const size = query.get("pageSize");
  const token = query.get("pageToken");
  if (size !== null && (!/^\d{1,3}$/.test(size) || Number(size) < 1 || Number(size) > PAGE_SIZE_MAXIMUM)) return { badField: "pageSize" };
  if (token !== null && !PAGE_TOKEN.test(token)) return { badField: "pageToken" };
  return { ...(size === null ? {} : { pageSize: Number(size) }), ...(token === null ? {} : { pageToken: token }) };
}

/** What a failed connector call means to the caller, and the reason for the log (the cause is in the log only). */
function outcomeOfFailure(result: Extract<ConnectorResult<unknown>, { status: "failure" }>): DynamicsDoorOutcome {
  const { category, ruleId, retryAfterMilliseconds } = result.error;
  switch (category) {
    case "unauthorised": return problem("not_signed_in", "target_refused");
    case "forbidden":
      return ruleId !== undefined && DISABLED_RULES.includes(ruleId) ? problem("unavailable", "connector_disabled") : problem("not_allowed", "target_refused");
    case "not_found": return problem("not_found", "target_refused");
    case "throttled": {
      const seconds = Math.ceil((retryAfterMilliseconds ?? 0) / 1000);
      return problem("throttled", "target_failed", { retryAfterSeconds: Math.min(LONGEST_RETRY_AFTER_SECONDS, Math.max(1, seconds)) });
    }
    case "timeout": return problem("timeout", "target_failed");
    case "bad_data":
      if (ruleId !== undefined && ruleId in INPUT_RULES) return problem("bad_request", "bad_request", { field: INPUT_RULES[ruleId] });
      return problem("bad_data", "target_failed");
    default: return problem("unavailable", "target_failed");
  }
}

function outcomeOf<T>(result: ConnectorResult<T>, body: (value: T) => unknown): DynamicsDoorOutcome {
  return result.status === "success" ? { kind: "reply", body: body(result.value) } : outcomeOfFailure(result);
}

/** A page as the contract has it: the items and the token. The connector's own list of omitted names stays in its log. */
const pageBody = (page: { items: unknown[]; nextPageToken: string | null }) => ({ items: page.items, nextPageToken: page.nextPageToken });

export async function serveDynamicsDoor(services: DynamicsServices | undefined, call: DynamicsDoorCall): Promise<DynamicsDoorOutcome> {
  const { operation, query } = call;
  const isList = operation === "listDynamicsAccounts" || operation === "listDynamicsContacts";
  const id = isList ? undefined : lastSegment(call.path);
  // Input limits first: nothing is asked of Dynamics 365 for input that is not valid.
  if (!isList && (query.size > 0 || id === undefined || !UUID.test(id))) {
    return problem("bad_request", "bad_request", { field: query.size > 0 ? undefined : operation === "readDynamicsAccount" ? "accountId" : "contactId" });
  }
  const page = isList ? pageOf(query) : undefined;
  if (page !== undefined && "badField" in page) return problem("bad_request", "bad_request", { field: page.badField });
  if (services === undefined) return problem("unavailable", "connector_disabled");

  const userToken = await services.userTokenFor(call.claims);
  if (userToken === undefined) return problem("unavailable", "target_failed");
  const ctx = {
    identity: { kind: "signed-in" as const, reference: call.claims.oid }, userToken, requestContext: { requestIdentifier: call.requestId },
  };
  const { connector } = services;
  switch (operation) {
    case "listDynamicsAccounts": return outcomeOf(await connector.listAccounts(ctx, page ?? {}), pageBody);
    case "listDynamicsContacts": return outcomeOf(await connector.listContacts(ctx, page ?? {}), pageBody);
    case "readDynamicsAccount": return outcomeOf(await connector.readAccount(ctx, id!), (account) => account);
    case "readDynamicsContact": return outcomeOf(await connector.readContact(ctx, id!), (contact) => contact);
  }
}
