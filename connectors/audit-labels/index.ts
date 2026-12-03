// CON-12: reads the Microsoft 365 audit log and reads and applies document labels (SYS-010).
// It has no business rule and no access decision: it maps, limits, retries and reports (connector-specifications.md).
// Two kinds of access, as the product owner decided at OD-3 (convergence feedback 1):
//  - the audit read uses the service's own application permission (AuditLogsQuery-SharePoint.Read.All and
//    AuditLogsQuery-Entra.Read.All), because the forward job runs with no user;
//  - every label call acts for the signed-in user (Files.ReadWrite.All to apply, Files.Read.All to read, both delegated):
//    the backend-for-frontend hands over the user's token with the call, and the connector never keeps it.
// The label lists are settings, so listing them calls nobody. Live mode is refused on every path.
import type {
  AuditLabelsPort,
  AuditRecord,
  AuditWindow,
  Clock,
  DocumentLabels,
  DocumentRef,
  LabelCaller,
  LabelChange,
  RetentionLabelInfo,
  SensitivityLabelInfo,
} from "../../packages/security-domain/src/ports";
import { assertLabelChangeAllowed, LabelRefused, type LabelSettings } from "../../packages/security-domain/src/labels/label-mapping";
import { CircuitBreaker } from "../shared/circuit-breaker";
import { mapTargetStatusToErrorCategory } from "../shared/errors";
import { selectConnectorMode } from "../shared/mode";
import { createPayloadFreeDiagnostic, createRequestContext, type ConnectorDiagnostic } from "../shared/request-context";
import { parseRetryAfter, retryConnectorCall } from "../shared/retry";
import { SHARED_ERROR_CATEGORIES } from "../shared/result";
import { createTargetRateLimiter, type TargetRateLimiter } from "../shared/types";
import type { ConnectorEnvironment, ConnectorMode, SharedErrorCategory } from "../shared/types";
import { ConnectorFailure } from "./failure";
import {
  APPROVED_DATA_CLASSES,
  assignCostPerCallUsd,
  AUDIT_LABELS_LIMITS,
  callBudgetMilliseconds,
  FAILED_CALLS_BEFORE_BREAKER_OPENS,
  JITTER_RATIO,
  REQUESTS_PER_SECOND,
  type AuditLabelsLimits,
} from "./limits";
import {
  fromWireAuditRecord,
  fromWireDocumentLabels,
  toWireAssignLabel,
  toWireAuditQuery,
  toWireRetentionLabel,
} from "./mapping";

export { AUDIT_LABELS_LIMITS } from "./limits";

const QUERIES_PATH = "/v1.0/security/auditLog/queries";
const DIAGNOSTICS_KEPT = 200;
const TARGET = "SYS-010";
const DRIVE_OR_ITEM = /^[A-Za-z0-9!_-]{1,128}$/;
/** A query that is not finished is asked about again this many times, then the read is left for the next run. */
const QUERY_POLL_LIMIT = 3;
/** A guard against a reply that never stops giving a next page. */
const PAGE_LIMIT = 1000;
const PAGE_SIZE = 100;

type TokenKind = "application" | "delegated";

export interface AuditLabelsOptions {
  /** The address setting `auditLabelsAddress`. In simulated mode it is the mock run address plus `/m365`. */
  address: string;
  /** The service's own key for the audit read: a mock token in simulated mode, a managed-identity token at the client. Never logged. */
  bearer: string;
  environment: ConnectorEnvironment;
  mode: ConnectorMode;
  limits: Omit<AuditLabelsLimits, "monthlyLabelCallCap"> & { monthlyLabelCallCap?: number };
  /** The connector reads time only from here, so a test can move the breaker period and the month. */
  clock: Clock;
  /** The label lists and the call cap, which are settings (decisions 2, 4 and 6). */
  labels: LabelSettings;
}

/** Only these two are tried again inside one call. A throttled reply goes back to the caller with the tool's wait. */
function isRetriedInsideTheCall(category: SharedErrorCategory): boolean {
  return category === "timeout" || category === "unavailable";
}

/** The shared retry helper reports its own time-out as a plain object with a category; anything unknown counts as unavailable. */
function asConnectorFailure(thrown: unknown): ConnectorFailure {
  if (thrown instanceof ConnectorFailure) return thrown;
  const category = (thrown as { category?: unknown } | null)?.category;
  const known = SHARED_ERROR_CATEGORIES.find((candidate) => candidate === category);
  return new ConnectorFailure(known ?? "unavailable");
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

interface WireRequest {
  method: "GET" | "POST" | "PATCH";
  url: string;
  kind: TokenKind;
  bearer: string;
  body?: unknown;
  /** Called before each try, so a metered call is counted for every try that is sent. */
  beforeEachTry?: () => void;
}

interface WireReply {
  status: number;
  body: unknown;
}

type Send = (request: WireRequest) => Promise<WireReply>;

export class AuditLabelsConnector implements AuditLabelsPort {
  private readonly breaker: CircuitBreaker;
  private readonly rateLimiter: TargetRateLimiter;
  private readonly recentDiagnostics: ConnectorDiagnostic[] = [];
  private readonly address: string;
  private readonly monthlyLabelCallCap: number;
  private failedCallsInARow = 0;
  private assignMonth = "";
  private assignCalls = 0;

  public constructor(private readonly options: AuditLabelsOptions) {
    // Each of these refuses before anything is sent: no call is made by a connector that may not be enabled.
    selectConnectorMode(options.environment, options.mode);
    if (options.limits.processingLocation !== "Australia") {
      throw new Error("The audit and labels connector cannot be enabled until its processing location is recorded as Australia.");
    }
    new URL(options.address);
    if (options.bearer.trim() === "") throw new Error("The audit and labels connector needs its key.");

    this.address = options.address.replace(/\/+$/, "");
    this.monthlyLabelCallCap = options.limits.monthlyLabelCallCap ?? options.labels.monthlyLabelCallCap;
    this.breaker = new CircuitBreaker(options.limits.circuitBreakerOpenMilliseconds);
    this.rateLimiter = createTargetRateLimiter({
      ...options.limits,
      processingLocation: "Australia",
      approvedDataClasses: APPROVED_DATA_CLASSES,
      rateLimit: { requests: REQUESTS_PER_SECOND, unit: "second" },
    });
  }

  /** Ready to call: the settings were accepted and the breaker is not open. It makes no call: the real check is not known. */
  public async health(): Promise<{ ok: boolean; mode: ConnectorMode }> {
    return { ok: this.breaker.canPass(this.now()), mode: this.options.mode };
  }

  public capabilities(): readonly string[] {
    return ["readAuditEvents", "listSensitivityLabels", "listRetentionLabels", "applyLabels", "readLabels"];
  }

  /** Payload-free record of each call, newest last (CF-11). */
  public diagnostics(): readonly ConnectorDiagnostic[] {
    return this.recentDiagnostics;
  }

  /** The metered assign calls sent in the current calendar month. A new month starts again at zero. */
  public labelCallsThisMonth(): number {
    this.startNewMonthIfNeeded();
    return this.assignCalls;
  }

  /** What those calls cost the client so far: nothing in simulated mode, the metered price in sandbox and live. */
  public labelCostThisMonthUsd(): number {
    return this.labelCallsThisMonth() * assignCostPerCallUsd(this.options.mode);
  }

  // --- the configured lists: settings, in every mode (decisions 2 and 6) ---

  public async listSensitivityLabels(): Promise<SensitivityLabelInfo[]> {
    return this.options.labels.sensitivityLabels.map((label) => ({ id: label.id, name: label.name }));
  }

  public async listRetentionLabels(): Promise<RetentionLabelInfo[]> {
    return this.options.labels.retentionLabels.map((label) => ({ ...label }));
  }

  // --- the audit read: the service's own application permission (decision 1) ---

  /**
   * Starts a query for the window, waits for it, and reads every page. A record that is not in the declared form fails the
   * whole read, so a window is never half taken; a record id that appears twice is taken once.
   */
  public async readAuditEvents(window: AuditWindow, context: { requestIdentifier?: string } = {}): Promise<AuditRecord[]> {
    return this.perform("readAuditEvents", context.requestIdentifier, async (send) => {
      const created = await send({ method: "POST", url: this.url(QUERIES_PATH), kind: "application", bearer: this.options.bearer, body: toWireAuditQuery(window) });
      const queryId = this.queryIdOf(created.body);
      await this.waitForQuery(send, queryId, created.body);

      const records = new Map<string, AuditRecord>();
      let next: string | undefined = `${this.url(`${QUERIES_PATH}/${encodeURIComponent(queryId)}/records`)}?$top=${PAGE_SIZE}`;
      for (let pages = 0; next !== undefined; pages += 1) {
        if (pages >= PAGE_LIMIT) throw new ConnectorFailure("bad_data");
        const page = await send({ method: "GET", url: next, kind: "application", bearer: this.options.bearer });
        const { value, nextLink } = this.readPage(page.body);
        for (const wire of value) {
          const record = fromWireAuditRecord(wire);
          if (!records.has(record.id)) records.set(record.id, record);
        }
        next = nextLink;
      }
      return [...records.values()];
    });
  }

  private queryIdOf(created: unknown): string {
    const id = (created as { id?: unknown } | undefined)?.id;
    if (typeof id !== "string" || !/^[A-Za-z0-9-]{1,64}$/.test(id)) throw new ConnectorFailure("bad_data");
    return id;
  }

  /** Microsoft runs a query in the background; the mock finishes it at once. The real delay cannot be proved in simulation. */
  private async waitForQuery(send: Send, queryId: string, created: unknown): Promise<void> {
    let status = (created as { status?: unknown }).status;
    for (let polls = 0; status !== "succeeded"; polls += 1) {
      if (status === "failed" || typeof status !== "string") throw new ConnectorFailure("bad_data");
      // Not finished yet: the read is left for the next run, and the window does not move.
      if (polls >= QUERY_POLL_LIMIT) throw new ConnectorFailure("unavailable");
      await new Promise((resolve) => setTimeout(resolve, this.options.limits.backOffMilliseconds));
      const reply = await send({ method: "GET", url: this.url(`${QUERIES_PATH}/${encodeURIComponent(queryId)}`), kind: "application", bearer: this.options.bearer });
      status = (reply.body as { status?: unknown } | undefined)?.status;
    }
  }

  private readPage(body: unknown): { value: unknown[]; nextLink: string | undefined } {
    const page = body as { value?: unknown; "@odata.nextLink"?: unknown } | undefined;
    if (!page || !Array.isArray(page.value)) throw new ConnectorFailure("bad_data");
    const nextLink = page["@odata.nextLink"];
    if (nextLink === undefined) return { value: page.value, nextLink: undefined };
    // The next page must be on the address this connector was given: a reply cannot send the key anywhere else.
    if (typeof nextLink !== "string" || !nextLink.startsWith(`${this.address}/`)) throw new ConnectorFailure("bad_data");
    return { value: page.value, nextLink };
  }

  // --- the label calls: for the signed-in user (decision 3) ---

  /**
   * Applies the sensitivity label and/or the retention label for the signed-in user. A label that is not on the configured
   * list, a change with no user token and a call over the month's cap are each refused before any call is made (`LabelRefused`).
   */
  public async applyLabels(
    document: DocumentRef,
    change: LabelChange,
    caller: LabelCaller,
    context: { requestIdentifier?: string } = {},
  ): Promise<void> {
    const requestIdentifier = context.requestIdentifier ?? createRequestContext().requestIdentifier;
    this.refuseBeforeCalling("applyLabels", requestIdentifier, () => {
      this.assertUserContext(caller);
      assertLabelChangeAllowed(this.options.labels, change);
      if (change.sensitivityLabelId !== undefined && this.labelCallsThisMonth() >= this.monthlyLabelCallCap) {
        throw new LabelRefused("call_cap_reached");
      }
    });
    const wireAssign = change.sensitivityLabelId === undefined ? undefined : toWireAssignLabel(change as LabelChange & Record<string, unknown>);

    await this.perform("applyLabels", requestIdentifier, async (send) => {
      if (wireAssign) {
        const reply = await send({
          method: "POST",
          url: this.documentUrl(document, "assignSensitivityLabel"),
          kind: "delegated",
          bearer: caller.userToken,
          body: wireAssign.wire,
          beforeEachTry: () => this.countAssignCall(),
        });
        // Microsoft accepts the change and finishes it later (202); anything else on a good status is not what was agreed.
        if (reply.status !== 202) throw new ConnectorFailure("bad_data");
      }
      if (change.retentionLabelName !== undefined) {
        const reply = await send({
          method: "PATCH",
          url: this.documentUrl(document, "retentionLabel"),
          kind: "delegated",
          bearer: caller.userToken,
          body: toWireRetentionLabel(change.retentionLabelName),
        });
        if ((reply.body as { name?: unknown } | undefined)?.name !== change.retentionLabelName) throw new ConnectorFailure("bad_data");
      }
    }, wireAssign?.omittedFieldNames);
  }

  /** The labels on a document, read for the signed-in user. A document the user may not see is `not_found`, the same as one the hub does not hold. */
  public async readLabels(document: DocumentRef, caller: LabelCaller, context: { requestIdentifier?: string } = {}): Promise<DocumentLabels> {
    const requestIdentifier = context.requestIdentifier ?? createRequestContext().requestIdentifier;
    this.refuseBeforeCalling("readLabels", requestIdentifier, () => this.assertUserContext(caller));

    return this.perform("readLabels", requestIdentifier, async (send) => {
      const extract = await send({ method: "POST", url: this.documentUrl(document, "extractSensitivityLabels"), kind: "delegated", bearer: caller.userToken });
      let retention: WireReply | undefined;
      try {
        retention = await send({ method: "GET", url: this.documentUrl(document, "retentionLabel"), kind: "delegated", bearer: caller.userToken });
      } catch (thrown) {
        // The file has no retention label: the sensitivity read already showed the user may see the file.
        if (asConnectorFailure(thrown).category !== "not_found") throw thrown;
      }
      return fromWireDocumentLabels(extract.body, retention?.body);
    });
  }

  // --- the machinery ---

  private now(): number {
    return this.options.clock.now().getTime();
  }

  private url(path: string): string {
    return `${this.address}${path}`;
  }

  private documentUrl(document: DocumentRef, operation: string): string {
    if (!DRIVE_OR_ITEM.test(document.driveId) || !DRIVE_OR_ITEM.test(document.itemId)) {
      throw new Error("A document is named by a drive identifier and an item identifier of letters, digits, !, _ and -");
    }
    return this.url(`/v1.0/drives/${document.driveId}/items/${document.itemId}/${operation}`);
  }

  private assertUserContext(caller: LabelCaller): void {
    if (typeof caller?.userToken !== "string" || caller.userToken.trim() === "") throw new LabelRefused("no_user_context");
  }

  private startNewMonthIfNeeded(): void {
    const month = this.options.clock.now().toISOString().slice(0, 7);
    if (month !== this.assignMonth) {
      this.assignMonth = month;
      this.assignCalls = 0;
    }
  }

  private countAssignCall(): void {
    this.startNewMonthIfNeeded();
    this.assignCalls += 1;
  }

  /** Runs the checks that stop a label call before it leaves; a refusal is noted without any label name and rethrown. */
  private refuseBeforeCalling(operation: string, requestIdentifier: string, check: () => void): void {
    try {
      check();
    } catch (thrown) {
      if (thrown instanceof LabelRefused) this.note(operation, thrown.reason, Date.now(), 0, 0, [], requestIdentifier);
      throw thrown;
    }
  }

  /** Set when the breaker is open; undefined when the call may go. */
  private reasonToStopTheCall(): ConnectorFailure | undefined {
    return this.breaker.canPass(this.now()) ? undefined : new ConnectorFailure("unavailable");
  }

  /** Repeated failure of the tool itself opens the breaker. A throttled or refused call does not count. */
  private countFailure(category: SharedErrorCategory): void {
    if (category !== "unavailable" && category !== "timeout") return;
    this.failedCallsInARow += 1;
    if (this.failedCallsInARow >= FAILED_CALLS_BEFORE_BREAKER_OPENS) this.breaker.recordFailure(this.now());
  }

  private note(operation: string, outcome: string, startedAt: number, requests: number, tries: number, omittedFieldNames: string[], requestIdentifier: string): void {
    this.recentDiagnostics.push(createPayloadFreeDiagnostic({
      target: TARGET,
      operation,
      outcome,
      durationMilliseconds: Date.now() - startedAt,
      retryCount: Math.max(0, tries - requests),
      omittedFieldNames,
      requestIdentifier,
    }));
    if (this.recentDiagnostics.length > DIAGNOSTICS_KEPT) this.recentDiagnostics.shift();
  }

  /** One operation: the breaker check, each request with its retries, and one payload-free note of how it went. */
  private async perform<T>(
    operation: string,
    requestIdentifierGiven: string | undefined,
    work: (send: Send) => Promise<T>,
    omittedFieldNames: string[] = [],
  ): Promise<T> {
    const requestIdentifier = requestIdentifierGiven ?? createRequestContext().requestIdentifier;
    const startedAt = Date.now();
    let requests = 0;
    let tries = 0;

    // A call stopped here never leaves the connector, and does not count as a failure of the tool.
    const stopped = this.reasonToStopTheCall();
    if (stopped) {
      this.note(operation, stopped.category, startedAt, 0, 0, omittedFieldNames, requestIdentifier);
      throw stopped;
    }

    const send: Send = async (request) => {
      if (!this.rateLimiter.tryAcquire(this.now())) throw new ConnectorFailure("throttled", 1_000);
      requests += 1;
      return retryConnectorCall(
        () => {
          tries += 1;
          request.beforeEachTry?.();
          return this.sendOnce(request, requestIdentifier);
        },
        {
          retryLimit: this.options.limits.retryLimit,
          backOffMilliseconds: this.options.limits.backOffMilliseconds,
          timeoutMilliseconds: callBudgetMilliseconds(this.options.limits),
          isEligible: isRetriedInsideTheCall,
          jitterRatio: JITTER_RATIO,
        },
      );
    };

    try {
      const result = await work(send);
      this.breaker.recordSuccess();
      this.failedCallsInARow = 0;
      this.note(operation, "success", startedAt, requests, tries, omittedFieldNames, requestIdentifier);
      return result;
    } catch (thrown) {
      const failure = asConnectorFailure(thrown);
      this.countFailure(failure.category);
      this.note(operation, failure.category, startedAt, requests, tries, omittedFieldNames, requestIdentifier);
      throw failure;
    }
  }

  /** One try of one request. A good status gives the reply; anything else is a `ConnectorFailure` with a shared category. */
  private async sendOnce(request: WireRequest, requestIdentifier: string): Promise<WireReply> {
    const headers: Record<string, string> = {
      authorization: `Bearer ${request.bearer}`,
      "client-request-id": requestIdentifier,
    };
    if (request.body !== undefined) headers["content-type"] = "application/json";
    // A mock token cannot carry its own kind, so in the simulation the call states it. A real call never sends this.
    if (this.options.mode === "simulated") headers["x-mock-token-kind"] = request.kind;

    let response: Response;
    try {
      response = await fetch(request.url, {
        method: request.method,
        headers,
        body: request.body === undefined ? undefined : JSON.stringify(request.body),
        signal: AbortSignal.timeout(this.options.limits.timeoutMilliseconds),
      });
    } catch (thrown) {
      const timedOut = thrown instanceof Error && (thrown.name === "TimeoutError" || thrown.name === "AbortError");
      throw new ConnectorFailure(timedOut ? "timeout" : "unavailable");
    }

    if (response.status >= 200 && response.status < 300) {
      const text = await response.text();
      if (text === "") return { status: response.status, body: undefined };
      try {
        return { status: response.status, body: JSON.parse(text) as unknown };
      } catch {
        throw new ConnectorFailure("bad_data");
      }
    }
    await readJson(response); // the reply body is never used: only the status and Retry-After are
    const category = mapTargetStatusToErrorCategory(response.status);
    const retryAfter = category === "throttled"
      ? parseRetryAfter(response.headers.get("retry-after") ?? undefined, this.options.limits.backOffMilliseconds)
      : undefined;
    throw new ConnectorFailure(category, retryAfter);
  }
}
