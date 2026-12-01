// CON-01, the Entra directory connector (FR-006, FR-008, FR-014 to FR-019, NFR-INT-03).
// What it does for each listing, in order:
//   1. checks that what it is about to send is approved for the target (data classes, FR-016);
//   2. makes no call while its circuit is open (FR-014);
//   3. reads the pages one by one, each with a time limit and retries (F-002 `retryConnectorCall`), following
//      `@odata.nextLink` only to the same address;
//   4. keeps one item per id, skips members that are not users, and refuses a reply of the wrong shape as bad data.
// It acts as the service and sends the request identifier as `client-request-id` (FR-017).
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
  BadGraphData, GROUP_SELECT_FIELDS, MEMBER_SELECT_FIELDS, USER_SELECT_FIELDS,
  mapGraphGroup, mapGraphMember, mapGraphUser, readPage,
} from "./graph-mapping";
import type { DirectoryConnector, DirectoryDiagnostic } from "./index";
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
const OUTBOUND_CLASSES = { requestIdentifier: "security", selectFieldNames: "general", groupObjectId: "general-personal" };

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

  async function list<T>(listing: Listing<T>, context: RequestContext): Promise<ConnectorResult<T[]>> {
    const startedAt = Date.now();
    let retryCount = 0;
    let skippedMemberCount = 0;
    let duplicateCount = 0;
    let pageCount = 0;
    let omittedFieldNames: string[] = [];

    const finish = (outcome: string) => options.onDiagnostic({
      ...createPayloadFreeDiagnostic({
        target: "CON-01", operation: listing.operation, outcome, durationMilliseconds: Date.now() - startedAt, retryCount,
        omittedFieldNames, requestIdentifier: context.requestIdentifier, correlationIdentifier: context.correlationIdentifier,
      }),
      identity, skippedMemberCount, duplicateCount, pageCount,
    });
    const fail = (category: SharedErrorCategory, retryAfterMilliseconds?: number) => {
      finish(category);
      return createFailureResult({
        operation: listing.operation, category, durationMilliseconds: Date.now() - startedAt, retryCount, retryAfterMilliseconds,
        omittedFieldNames: omittedFieldNames.length > 0 ? omittedFieldNames : undefined,
      });
    };

    // 1. Only what the target is approved for goes out (FR-016).
    const outbound = {
      requestIdentifier: context.requestIdentifier,
      selectFieldNames: listing.selectFields.join(","),
      ...(listing.groupObjectId ? { groupObjectId: listing.groupObjectId } : {}),
    };
    const filtered = filterDataClasses({
      value: outbound, approvedDataClasses: OUTBOUND_CLASSES, targetApprovedDataClasses: allowedClasses, processingLocation: settings.processingLocation,
    });
    if (filtered.omittedFieldNames.length > 0) {
      omittedFieldNames = filtered.omittedFieldNames;
      return fail("forbidden");
    }

    // 2. While the circuit is open, nothing is called (FR-014).
    if (!circuit.canPass()) return fail("unavailable");

    // 3 and 4. Read the pages.
    const items = new Map<string, T>();
    const origin = new URL(settings.graphBaseUrl).origin;
    let url: string | undefined = firstPageUrl(listing);
    try {
      while (url) {
        if (!rateLimiter.tryAcquire()) return fail("throttled", 1000);
        const pageUrl: string = url;
        let tries = 0;
        let body: unknown;
        try {
          body = await retryConnectorCall(
            () => withTimeout(() => { tries += 1; return fetchPageOnce(pageUrl, context); }, limits.timeoutMilliseconds),
            { retryLimit: limits.retryLimit, backOffMilliseconds: limits.backOffMilliseconds, timeoutMilliseconds: retryBudget },
          );
        } finally {
          // The tries after the first are the retries, whether or not the page was read in the end.
          retryCount += Math.max(0, tries - 1);
        }
        pageCount += 1;
        const page = readPage(body);
        for (const raw of page.items) {
          const item = listing.mapItem(raw);
          if (item === undefined) { skippedMemberCount += 1; continue; }
          const id = listing.idOf(item);
          if (items.has(id)) duplicateCount += 1;
          else items.set(id, item);
        }
        // A next link to another address would send the service token there: refused.
        if (page.nextLink !== undefined && new URL(page.nextLink).origin !== origin) throw new BadGraphData("The next link leaves the directory's address.");
        url = page.nextLink;
      }
    } catch (error) {
      if (error instanceof BadGraphData) return fail("bad_data");
      const category = (error as { category?: SharedErrorCategory }).category ?? "unavailable";
      // The listing has failed all its tries: when the service is out of reach, stop calling it for a while.
      if (category === "unavailable" || category === "timeout") circuit.recordFailure();
      return fail(category, (error as { retryAfterMilliseconds?: number }).retryAfterMilliseconds);
    }
    circuit.recordSuccess();
    finish("success");
    return createSuccessResult({ operation: listing.operation, value: [...items.values()], durationMilliseconds: Date.now() - startedAt, retryCount });
  }

  return {
    listUsers: (context) => list({ operation: "listUsers", path: "/users", selectFields: USER_SELECT_FIELDS, mapItem: mapGraphUser, idOf: (user) => user.objectId }, context),
    listGroups: (context) => list({ operation: "listGroups", path: "/groups", selectFields: GROUP_SELECT_FIELDS, mapItem: mapGraphGroup, idOf: (group) => group.objectId }, context),
    listGroupMembers: (groupObjectId, context) =>
      list({ operation: "listGroupMembers", path: "/groups", selectFields: MEMBER_SELECT_FIELDS, groupObjectId, mapItem: mapGraphMember, idOf: (member) => member.objectId }, context),
  };
}
