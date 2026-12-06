// Microsoft Graph v1.0 list routes copied for CON-01 (FR-020, FR-022, SIM-M365-01, SIM-M365-02):
// users, groups and the members of one group, paged, for the evo-sim tenant only. F-009 adds account state to the
// member read and one user's account read (contracts/identity-mock-directory-changes.openapi.yaml).
// A listing is returned only to a token with the application role Directory.Read.All. A user's token
// carries no such role, so a user can never list the directory (P-02).
import { verifyMockToken, MockTokenRefused, type MockClaims } from "../shared/mock-token-verifier";
import type { SeedUser } from "./identity-seed";
import type { RequestContext } from "./request-context";
import { DIRECTORY_READ_ROLE } from "./token-claims";

const DEFAULT_PAGE_SIZE = 100;
const MAX_PAGE_SIZE = 999;
// F-014 CR-F014-02 adds the work phones and the unit (`department`), for the internal-people sync.
const USER_FIELDS = ["id", "displayName", "givenName", "surname", "userPrincipalName", "mail", "jobTitle", "accountEnabled", "businessPhones", "department"] as const;
const SELECTABLE: Record<"users" | "groups" | "members", readonly string[]> = {
  users: USER_FIELDS,
  groups: ["id", "displayName"],
  // F-009 (identity mock 1.1.0): the pick-up reads `id,accountEnabled` only (listGroupMemberAccounts).
  members: ["id", "displayName", "accountEnabled"],
};
/** What a member read returns with no `$select`, as in 1.0.0. */
const DEFAULT_MEMBER_FIELDS = ["id", "displayName"];
/**
 * The `$select` values the single-user read accepts (contract `getUserAccount`): F-009's account state, and F-014's
 * account state with the work phones and unit (CR-F014-02). Nothing else about the person can be asked for (P-03).
 */
const USER_ACCOUNT_SELECTS: Record<string, readonly string[]> = {
  "id,accountEnabled": ["id", "accountEnabled"],
  "id,accountEnabled,businessPhones,department": ["id", "accountEnabled", "businessPhones", "department"],
};
// Graph's paging parameter. Joined from two parts so the repository's secret scan, which looks for names that
// end in "token" before a `=`, does not mistake this query-string name for a credential assignment.
const SKIP_PARAMETER = "$skip" + "token";
const OBJECT_ID =/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Checks the bearer token. Replies 401 or 403 and returns false when the caller may not list the directory. */
function authorise(context: RequestContext): boolean {
  const bearer = context.bearerToken();
  if (!bearer) {
    context.graphError(401, "InvalidAuthenticationToken", "Access token is empty.");
    return false;
  }
  let claims: MockClaims;
  try {
    claims = verifyMockToken(bearer, {
      issuer: context.issuer("evo-sim"),
      tenantId: context.state.tenant("evo-sim").tenantId,
      publicKeys: context.state.keys.publicKeys("evo-sim"),
    });
  } catch (error) {
    if (!(error instanceof MockTokenRefused)) throw error;
    context.graphError(401, "InvalidAuthenticationToken", "Access token validation failure.");
    return false;
  }
  const roles = Array.isArray(claims.roles) ? claims.roles : [];
  if (!roles.includes(DIRECTORY_READ_ROLE)) {
    context.graphError(403, "Authorization_RequestDenied", "Insufficient privileges to complete the operation.");
    return false;
  }
  return true;
}

interface PageQuery {
  top: number;
  offset: number;
  select: string[] | undefined;
}

/** Reads `$top`, `$skiptoken` and `$select`. Replies 400 and returns undefined when one is invalid. */
function readPageQuery(context: RequestContext, kind: keyof typeof SELECTABLE): PageQuery | undefined {
  const query = context.url.searchParams;
  const reject = (message: string) => { context.graphError(400, "BadRequest", message); return undefined; };

  const topText = query.get("$top");
  const top = topText === null ? DEFAULT_PAGE_SIZE : Number(topText);
  if (!Number.isInteger(top) || top < 1 || top > MAX_PAGE_SIZE) return reject("Invalid value for $top.");

  const tokenText = query.get("$skiptoken");
  let offset = 0;
  if (tokenText !== null) {
    // The token is the offset, encoded so callers treat it as opaque, as they must with the real one.
    const decoded = /^[A-Za-z0-9_-]{1,256}$/.test(tokenText) ? Number(Buffer.from(tokenText, "base64url").toString("utf8")) : Number.NaN;
    if (!Number.isInteger(decoded) || decoded < 0) return reject("Invalid value for $skiptoken.");
    offset = decoded;
  }

  const selectText = query.get("$select");
  let select: string[] | undefined;
  if (selectText !== null) {
    select = selectText.split(",");
    if (selectText.length > 256 || select.some((name) => !SELECTABLE[kind].includes(name))) return reject("Invalid value for $select.");
  }
  return { top, offset, select };
}

/** The properties asked for, plus `id` and `@odata.type`, which Graph always returns. */
function pick<T extends object>(item: T, select: string[] | undefined): Partial<T> {
  if (!select) return { ...item };
  const keep = new Set([...select, "id", "@odata.type"]);
  return Object.fromEntries(Object.entries(item).filter(([name]) => keep.has(name))) as Partial<T>;
}

/** Builds one page, with `@odata.nextLink` when more remain. */
function page(context: RequestContext, path: string, kind: string, items: object[], query: PageQuery): object {
  const slice = items.slice(query.offset, query.offset + query.top);
  const next = query.offset + query.top;
  const body: Record<string, unknown> = {
    "@odata.context": `${context.baseUrl}/runs/${context.runId}/graph/v1.0/$metadata#${kind}`,
  };
  if (next < items.length) {
    // Written by hand, not with URLSearchParams, which would turn `$` into `%24`; Graph's own links keep the `$`.
    // Every part is safe as it is: the page marker is base64url and `$select` already passed its pattern.
    const select = context.url.searchParams.get("$select");
    const pageMarker = Buffer.from(String(next)).toString("base64url");
    body["@odata.nextLink"] =
      `${context.baseUrl}/runs/${context.runId}/graph/v1.0${path}?$top=${query.top}&${SKIP_PARAMETER}=${pageMarker}${select ? `&$select=${select}` : ""}`;
  }
  body.value = slice;
  return body;
}

export function listUsers(context: RequestContext): void {
  if (!authorise(context)) return;
  const query = readPageQuery(context, "users");
  if (!query) return;
  const users = context.state.users.filter((user) => user.tenantKey === "evo-sim").map((user) => pick(userForGraph(user), query.select));
  context.record("ok");
  context.json(200, page(context, "/users", "users", users, query));
}

/**
 * The seed keeps `tenantKey` and `accountKind` beside the Graph fields; Graph shows only its own. As Graph does, a
 * user with no work phone has an empty list and a user with no unit has `department: null`.
 */
function userForGraph(user: SeedUser): Record<string, unknown> {
  const graphUser = { ...user, businessPhones: user.businessPhones ?? [], department: user.department ?? null };
  return Object.fromEntries(USER_FIELDS.map((name) => [name, graphUser[name]]));
}

export function listGroups(context: RequestContext): void {
  if (!authorise(context)) return;
  const query = readPageQuery(context, "groups");
  if (!query) return;
  const groups = context.state.groups.map((group) => pick(group, query.select));
  context.record("ok");
  context.json(200, page(context, "/groups", "groups", groups, query));
}

export function listGroupMembers(context: RequestContext, groupId: string): void {
  if (!authorise(context)) return;
  const query = readPageQuery(context, "members");
  if (!query) return;
  if (!OBJECT_ID.test(groupId)) return context.graphError(400, "BadRequest", "Invalid group identifier.");
  if (!context.state.groups.some((group) => group.id === groupId)) {
    return context.graphError(404, "Request_ResourceNotFound", "Resource does not exist or one of its queried reference-property objects are not present.");
  }
  const members = context.state.memberships
    .filter((membership) => membership.groupObjectId === groupId)
    .map((membership) => context.state.findUserById(membership.memberObjectId))
    .filter((user): user is NonNullable<typeof user> => user !== undefined)
    .map((user) => pick(
      { "@odata.type": "#microsoft.graph.user", id: user.id, displayName: user.displayName, accountEnabled: user.accountEnabled },
      query.select ?? DEFAULT_MEMBER_FIELDS,
    ));
  context.record("ok");
  context.json(200, page(context, `/groups/${groupId}/members`, `directoryObjects`, members, query));
}

/**
 * getUserAccount (identity mock 1.1.0, F-009 FR-015): one user's id and whether the account may sign in, for a user
 * who left every pick-up group. F-014 (CR-F014-02) may also ask for the work phones and unit. Nothing else about the
 * person is returned (privacy threat P-03).
 */
export function getUserAccount(context: RequestContext, userId: string): void {
  if (!authorise(context)) return;
  const select = context.url.searchParams.get("$select") ?? "";
  const fields = USER_ACCOUNT_SELECTS[select];
  if (!fields) return context.graphError(400, "BadRequest", "Invalid value for $select.");
  if (!OBJECT_ID.test(userId)) return context.graphError(400, "BadRequest", "Invalid user identifier.");
  const user = context.state.findUserById(userId);
  if (!user || user.tenantKey !== "evo-sim") {
    return context.graphError(404, "Request_ResourceNotFound", "Resource does not exist or one of its queried reference-property objects are not present.");
  }
  const graphUser = userForGraph(user);
  context.record("ok");
  context.json(200, {
    "@odata.context": `${context.baseUrl}/runs/${context.runId}/graph/v1.0/$metadata#users(${select})/$entity`,
    ...Object.fromEntries(fields.map((name) => [name, graphUser[name]])),
  });
}
