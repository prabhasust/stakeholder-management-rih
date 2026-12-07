// CON-01, the Entra directory connector (FR-006, FR-008, FR-014 to FR-019, NFR-INT-03).
// What it does for each listing, in order:
//   1. checks that what it is about to send is approved for the target (data classes, FR-016);
//   2. makes no call while its circuit is open (FR-014);
//   3. reads the pages one by one, each with a time limit and retries (F-002 `retryConnectorCall`), following
//      `@odata.nextLink` only to the same address;
//   4. keeps one item per id, skips members that are not users, and refuses a reply of the wrong shape as bad data.
// It acts as the service and sends the request identifier as `client-request-id` (FR-017).
// F-009 adds the pick-up's two reads, account state only: every member of a group, and one user (port §1). Only a
// time-out, 429, 503 or 504 is retried; bad data and "not found" are reported at once. There is no write operation.
import { CircuitBreaker } from "../shared/circuit-breaker";
import { filterDataClasses } from "../shared/data-class-filter";
import { selectConnectorMode } from "../shared/mode";
import { createPayloadFreeDiagnostic, type RequestContext } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { retryConnectorCall, withTimeout } from "../shared/retry";
import type { SecretStore } from "../shared/secret-store";
import {
  createTargetRateLimiter, validateTargetLimits,
  type ConnectorEnvironment, type ConnectorIdentity, type ConnectorMode, type SharedErrorCategory, type TargetLimits,
} from "../shared/types";
import { createHttpClient, type HttpClient } from "./graph-http";
import {
  ACCOUNT_SELECT_FIELDS, ACCOUNT_WORK_CONTACT_SELECT_FIELDS, BadGraphData, GROUP_SELECT_FIELDS, MEMBER_SELECT_FIELDS,
  USER_SELECT_FIELDS, USER_WORK_CONTACT_SELECT_FIELDS,
  mapGraphGroup, mapGraphMember, mapGraphMemberAccount, mapGraphUser, mapGraphUserWithWorkContact, mapUserAccountReply,
  mapUserAccountWithWorkContactReply, readPage,
} from "./graph-mapping";
import type { DirectoryConnector, DirectoryDiagnostic, DirectoryMemberAccount, DirectoryReadOptions, DirectoryUser } from "./index";
import { createServiceTokenProvider } from "./service-token";

/** The profile's `directoryConnector` settings (environment-profile.schema.json). Times are in seconds. */
export interface DirectorySettings {
  graphBaseUrl: string;
  tokenUrl: string;
  clientId: string;
  credentialName: string;
  callTimeLimitSeconds: number;
  retryLimit: number;
  backOffSeconds: number;
  failurePeriodSeconds: number;
  pageSize: number;
  rateLimit: TargetLimits["rateLimit"];
  processingLocation: "Australia";
  approvedDataClasses: string[];
  /**
   * F-009 (port §1, Q7): groups CON-01 must never read, refused as `forbidden` before anything is sent. The backend
   * sets F-008's support group here; it is not a profile field.
   */
  refusedGroupIds?: readonly string[];
}

export interface DirectoryConnectorOptions {
  environment: ConnectorEnvironment;
  mode: ConnectorMode;
  settings: DirectorySettings;
  secrets: SecretStore;
  /** The identity mock's local certificate; used only in simulated mode. */
  trustedCertificate?: Buffer;
  /** Tests replace this to see or change what is sent. */
  http?: HttpClient;
  onDiagnostic: (diagnostic: DirectoryDiagnostic) => void;
}

// What each value sent to the target is. Field names and the request identifier are metadata, not record values; the
// connector specification (§5) lets every approved target receive them (assumption DG-25, for the security lead).
const METADATA_CLASSES = ["general", "security"];
const OUTBOUND_CLASSES = { requestIdentifier: "security", selectFieldNames: "general", groupObjectId: "general-personal", userObjectId: "general-personal" };
const DIRECTORY_OBJECT_ID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

// A reply can name a wait; this is the longest wait the retry budget has room for.
const LONGEST_RETRY_AFTER_MILLISECONDS = 60_000;

/** A call that failed in one of the shared ways. The retry helper reads `category` and `retryAfterMilliseconds`. */
class CallFailure extends Error {
  public constructor(
    public readonly category: SharedErrorCategory,
    public readonly retryAfterMilliseconds?: number,
  ) {
    super(category);
  }
}

interface Listing<T> {
  operation: string;
  path: string;
  selectFields: readonly string[];
  groupObjectId?: string;
  mapItem: (raw: unknown) => T | undefined;
  idOf: (item: T) => string;
}

export function createDirectoryConnector(options: DirectoryConnectorOptions): DirectoryConnector {
  const { settings } = options;
  // Refused here, before anything can be called: live mode where it is not allowed, a limit missing, a location outside Australia.
  selectConnectorMode(options.environment, options.mode);
  const limits: TargetLimits = {
    timeoutMilliseconds: Math.round(settings.callTimeLimitSeconds * 1000),
    retryLimit: settings.retryLimit,
    backOffMilliseconds: settings.backOffSeconds * 1000,
    circuitBreakerOpenMilliseconds: settings.failurePeriodSeconds * 1000,
    processingLocation: settings.processingLocation,
    approvedDataClasses: settings.approvedDataClasses,
    rateLimit: settings.rateLimit,
  };
  const missing = validateTargetLimits(limits);
  if (missing.length > 0) throw new Error(`CON-01 is not enabled: ${[...new Set(missing)].join(", ")} is missing or not valid.`);

  const http = options.http ?? createHttpClient(options.mode === "simulated" ? options.trustedCertificate : undefined);
  const tokens = createServiceTokenProvider(settings, options.secrets, http);
  const circuit = new CircuitBreaker(limits.circuitBreakerOpenMilliseconds);
  const rateLimiter = createTargetRateLimiter(limits);
  const identity: ConnectorIdentity = { kind: "service", reference: settings.clientId };
  const allowedClasses = [...new Set([...settings.approvedDataClasses, ...METADATA_CLASSES])];

  // The whole retry budget for one page: every try at its time limit, and every wait between them.
  const retryBudget =
    limits.timeoutMilliseconds * (limits.retryLimit + 1) +
    limits.retryLimit * (limits.backOffMilliseconds * 2 ** limits.retryLimit + LONGEST_RETRY_AFTER_MILLISECONDS);

  function firstPageUrl(listing: { path: string; selectFields: readonly string[]; groupObjectId?: string }): string {
    const path = listing.groupObjectId ? `/groups/${listing.groupObjectId}/members` : listing.path;
    return `${settings.graphBaseUrl}${path}?$select=${listing.selectFields.join(",")}&$top=${settings.pageSize}`;
  }

  /** One request for one page, once. Failures are thrown with their shared category. */
  async function fetchPageOnce(url: string, context: RequestContext): Promise<unknown> {
    for (let attempt = 0; ; attempt += 1) {
      const token = await tokens.getToken(context.requestIdentifier);
      const reply = await http({
        method: "GET",
        url,
        headers: { authorization: `Bearer ${token}`, accept: "application/json", "client-request-id": context.requestIdentifier },
      });
      // A 401 may only mean the token ended: get a new one once, then give up.
      if (reply.status === 401 && attempt === 0) { tokens.invalidate(); continue; }
      return readReply(reply.status, reply.headers, reply.text);
    }
  }

  function readReply(status: number, headers: Record<string, string>, text: string): unknown {
    if (status === 200) {
      try { return JSON.parse(text); } catch { throw new CallFailure("bad_data"); }
    }
    if (status === 401) throw new CallFailure("unauthorised");
    if (status === 403) throw new CallFailure("forbidden");
    if (status === 404) throw new CallFailure("not_found");
    if (status === 409) throw new CallFailure("conflict");
    if (status === 429) throw new CallFailure("throttled", (Number(headers["retry-after"]) || 0) * 1000 || undefined);
    // A server error in Graph's own error shape is "unavailable". Any other body from a server error is not Graph's.
    if (status >= 500) throw new CallFailure(hasGraphErrorShape(text) ? "unavailable" : "bad_data");
    throw new CallFailure("bad_data");
  }

  function hasGraphErrorShape(text: string): boolean {
    try {
      const body = JSON.parse(text) as { error?: { code?: unknown } };
      return typeof body.error?.code === "string";
    } catch { return false; }
  }

  /**
   * One call's bookkeeping: the counts its diagnostic reports, and `fail` / `succeed`, which write that diagnostic
   * once and build the result. Shared by the listings and the single-user read.
   */
  function startCall(operation: string, context: RequestContext) {
    const startedAt = Date.now();
    const counts = { retryCount: 0, skippedMemberCount: 0, duplicateCount: 0, pageCount: 0 };
    let omittedFieldNames: string[] = [];

    const finish = (outcome: string) => options.onDiagnostic({
      ...createPayloadFreeDiagnostic({
        target: "CON-01", operation, outcome, durationMilliseconds: Date.now() - startedAt, retryCount: counts.retryCount,
        omittedFieldNames, requestIdentifier: context.requestIdentifier, correlationIdentifier: context.correlationIdentifier,
      }),
      identity, skippedMemberCount: counts.skippedMemberCount, duplicateCount: counts.duplicateCount, pageCount: counts.pageCount,
    });
    const fail = (category: SharedErrorCategory, retryAfterMilliseconds?: number) => {
      finish(category);
      return createFailureResult({
        operation, category, durationMilliseconds: Date.now() - startedAt, retryCount: counts.retryCount, retryAfterMilliseconds,
        omittedFieldNames: omittedFieldNames.length > 0 ? omittedFieldNames : undefined,
      });
    };
    const succeed = <T>(value: T) => {
      circuit.recordSuccess();
      finish("success");
      return createSuccessResult({ operation, value, durationMilliseconds: Date.now() - startedAt, retryCount: counts.retryCount });
    };

    /** Steps 1 and 2: only approved values go out (FR-016), and nothing is called while the circuit is open (FR-014). */
    const refusalBeforeSending = (outbound: Record<string, string>): SharedErrorCategory | undefined => {
      const filtered = filterDataClasses({
        value: outbound, approvedDataClasses: OUTBOUND_CLASSES, targetApprovedDataClasses: allowedClasses, processingLocation: settings.processingLocation,
      });
      if (filtered.omittedFieldNames.length > 0) {
        omittedFieldNames = filtered.omittedFieldNames;
        return "forbidden";
      }
      return circuit.canPass() ? undefined : "unavailable";
    };

    /** A failure thrown while reading, as the result the caller gets. The circuit counts the service being out of reach. */
    const failFrom = (error: unknown) => {
      if (error instanceof BadGraphData) return fail("bad_data");
      const category = (error as { category?: SharedErrorCategory }).category ?? "unavailable";
      if (category === "unavailable" || category === "timeout") circuit.recordFailure();
      return fail(category, (error as { retryAfterMilliseconds?: number }).retryAfterMilliseconds);
    };

    return { counts, fail, succeed, failFrom, refusalBeforeSending };
  }

  /** One address read with its time limit and retries (F-002 `retryConnectorCall`). Throws the shared category. */
  async function readWithRetries(url: string, context: RequestContext, counts: { retryCount: number }): Promise<unknown> {
    let tries = 0;
    try {
      return await retryConnectorCall(
        () => withTimeout(() => { tries += 1; return fetchPageOnce(url, context); }, limits.timeoutMilliseconds),
        { retryLimit: limits.retryLimit, backOffMilliseconds: limits.backOffMilliseconds, timeoutMilliseconds: retryBudget },
      );
    } finally {
      // The tries after the first are the retries, whether or not the read succeeded in the end.
      counts.retryCount += Math.max(0, tries - 1);
    }
  }

  /** F-009 Q7: the support group is never read. Ids are compared without regard to case, as Entra ID does. */
  const refusedGroups = new Set((settings.refusedGroupIds ?? []).map((groupId) => groupId.toLowerCase()));

  async function list<T>(listing: Listing<T>, context: RequestContext): Promise<ConnectorResult<T[]>> {
    const call = startCall(listing.operation, context);
    if (listing.groupObjectId !== undefined && refusedGroups.has(listing.groupObjectId.toLowerCase())) return call.fail("forbidden");

    const refusal = call.refusalBeforeSending({
      requestIdentifier: context.requestIdentifier,
      selectFieldNames: listing.selectFields.join(","),
      ...(listing.groupObjectId ? { groupObjectId: listing.groupObjectId } : {}),
    });
    if (refusal) return call.fail(refusal);

    // 3 and 4. Read the pages.
    const items = new Map<string, T>();
    const origin = new URL(settings.graphBaseUrl).origin;
    let url: string | undefined = firstPageUrl(listing);
    try {
      while (url) {
        if (!rateLimiter.tryAcquire()) return call.fail("throttled", 1000);
        const body = await readWithRetries(url, context, call.counts);
        call.counts.pageCount += 1;
        const page = readPage(body);
        for (const raw of page.items) {
          const item = listing.mapItem(raw);
          if (item === undefined) { call.counts.skippedMemberCount += 1; continue; }
          const id = listing.idOf(item);
          if (items.has(id)) call.counts.duplicateCount += 1;
          else items.set(id, item);
        }
        // A next link to another address would send the service token there: refused.
        if (page.nextLink !== undefined && new URL(page.nextLink).origin !== origin) throw new BadGraphData("The next link leaves the directory's address.");
        url = page.nextLink;
      }
    } catch (error) {
      return call.failFrom(error);
    }
    return call.succeed([...items.values()]);
  }

  /**
   * F-009: one user's account state. No paging; the same retries, circuit and diagnostics as a listing.
   * F-014 (CR-F014-02): `{ workContact: true }` also asks for the work phones and unit, for the internal-people sync.
   */
  async function getUserAccount(userObjectId: string, context: RequestContext, read?: DirectoryReadOptions): Promise<ConnectorResult<DirectoryMemberAccount>> {
    const call = startCall("getUserAccount", context);
    // The id goes into the path, so anything but a directory object id is refused before a request is made.
    if (!DIRECTORY_OBJECT_ID.test(userObjectId)) return call.fail("bad_data");
    const selectFields = read?.workContact ? ACCOUNT_WORK_CONTACT_SELECT_FIELDS : ACCOUNT_SELECT_FIELDS;
    const refusal = call.refusalBeforeSending({
      requestIdentifier: context.requestIdentifier, selectFieldNames: selectFields.join(","), userObjectId,
    });
    if (refusal) return call.fail(refusal);
    if (!rateLimiter.tryAcquire()) return call.fail("throttled", 1000);
    try {
      const body = await readWithRetries(`${settings.graphBaseUrl}/users/${userObjectId}?$select=${selectFields.join(",")}`, context, call.counts);
      call.counts.pageCount = 1;
      const { account, duplicateCount } = read?.workContact
        ? mapUserAccountWithWorkContactReply(body, userObjectId)
        : mapUserAccountReply(body, userObjectId);
      call.counts.duplicateCount = duplicateCount;
      return call.succeed(account);
    } catch (error) {
      return call.failFrom(error);
    }
  }

  /** `GET /users`; the work phones and unit are asked for only with `{ workContact: true }` (CR-F014-02). */
  function listUsers(context: RequestContext, read?: DirectoryReadOptions): Promise<ConnectorResult<DirectoryUser[]>> {
    const listing = read?.workContact
      ? { selectFields: USER_WORK_CONTACT_SELECT_FIELDS, mapItem: mapGraphUserWithWorkContact }
      : { selectFields: USER_SELECT_FIELDS, mapItem: mapGraphUser };
    return list({ operation: "listUsers", path: "/users", ...listing, idOf: (user: DirectoryUser) => user.objectId }, context);
  }

  return {
    // The port's overloads give each caller the shape its option asks for; one function serves both.
    listUsers: listUsers as DirectoryConnector["listUsers"],
    listGroups: (context) => list({ operation: "listGroups", path: "/groups", selectFields: GROUP_SELECT_FIELDS, mapItem: mapGraphGroup, idOf: (group) => group.objectId }, context),
    listGroupMembers: (groupObjectId, context) =>
      list({ operation: "listGroupMembers", path: "/groups", selectFields: MEMBER_SELECT_FIELDS, groupObjectId, mapItem: mapGraphMember, idOf: (member) => member.objectId }, context),
    listGroupMemberAccounts: (groupObjectId, context) =>
      list({ operation: "listGroupMemberAccounts", path: "/groups", selectFields: ACCOUNT_SELECT_FIELDS, groupObjectId, mapItem: mapGraphMemberAccount, idOf: (member) => member.objectId }, context),
    getUserAccount: getUserAccount as DirectoryConnector["getUserAccount"],
  };
}
