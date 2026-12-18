// The portal site mock: stands in for the Dataverse table behind a Power Pages site that CON-21 reads (SYS-019; FR-019 to
// FR-025). Test code, never deployed (SIM-MCK-18). Over TLS 1.2 or higher on loopback. What it applies and leaves out:
// description.ts.
//
// One call goes: check CON-21's token (PRT-01) -> the run's fault -> method and address (PRT-02) -> headers, $select,
// $orderby and $filter (PRT-03) -> read what the service may see and page it -> record the call (PRT-05) -> reply.
import type { IncomingMessage, ServerResponse } from "node:http";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { listenOnLoopback, type ListeningOutlookMock } from "../outlook-mail/server";
import { ERROR_CODES, errorReply } from "../record-store/reply";
import { verifyMockToken } from "../shared/mock-token-verifier";
import { callerRequestIdentifier } from "../shared/request-log";
import type { MockRunManager } from "../shared/run-manager";
import { loadMockSeed } from "../shared/seed-loader";
import { describePortalMock, type PortalMockDescription } from "./description";
import {
  badRequest, DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, methodNotAllowed, noSuchResource, replyBeforeWork,
  unauthorised, unavailable, type PortalReply,
} from "./faults";
import {
  createdOnFilter, DEFAULT_PAGE_SIZE, isPortalReaderToken, MAXIMUM_PAGE_SIZE, SUBMISSION_ENTITY_SET, SUBMISSION_ORDER, SUBMISSION_SELECT,
} from "./rules";
import { PortalStore, type ReceivedCall, type Submission } from "./store";
import type { PortalIdentity } from "./tokens";

const SEED_NAME = "sys-019";
export const DEFAULT_PORTAL_MOCK_PORT = 3456;
export const PORTAL_RUN_PERSONA = "MOCK-TEST-PERSONA";
const CONTRACT_PATH = "specs/039-dynamics-365-power-apps/contracts/power-pages-submissions.openapi.yaml";
const ADDRESS = new RegExp(`^/api/data/v9\\.2/${SUBMISSION_ENTITY_SET}(?:\\(([^()/]*)\\))?$`);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface PortalMockOptions {
  manager: MockRunManager;
  /** Who signs the application token, and so what the mock trusts (PRT-01). */
  identity: PortalIdentity;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
}

export interface PortalStatusView {
  runId: string;
  faultMode: string;
  submissionCount: number;
  callsReceived: number;
  refusedCalls: number;
}

export interface PortalMock {
  /** Makes a run and makes it the one the HTTPS interface serves; throws when the seed is not at the pack's version. */
  createRun(settings?: { simulationNow?: Date }): { runId: string };
  /** Returns the run to its seed state with an empty log (SIM-MCK-06). */
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningOutlookMock>;
  describe(): PortalMockDescription;
  hasRun(runId: string): boolean;
  statusView(runId: string): PortalStatusView;
  /** PRT-05, in the order received. */
  receivedCalls(runId: string): ReceivedCall[];
}

function send(response: ServerResponse, reply: PortalReply): void {
  response.writeHead(reply.status, { "Content-Type": "application/json", ...reply.headers });
  response.end(reply.bytes ?? JSON.stringify(reply.body));
}

const encodeToken = (offset: number, pageSize: number): string => Buffer.from(`offset:${offset}:size:${pageSize}`).toString("base64url");

function decodeToken(token: string): { offset: number; pageSize: number } | undefined {
  const match = /^offset:([0-9]{1,7}):size:([0-9]{1,3})$/.exec(Buffer.from(token, "base64url").toString("utf8"));
  return match ? { offset: Number(match[1]), pageSize: Number(match[2]) } : undefined;
}

const shownSubmission = (submission: Submission) => ({ "@odata.etag": `W/"${submission.id.slice(-6)}"`, ...submission.columns });

export function createPortalMock(options: PortalMockOptions): PortalMock {
  const { manager, identity } = options;
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfter = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  const contract = loadOpenApiContract(CONTRACT_PATH);
  // The loader refuses a seed built from another pack version (SYN-SEED-04); this mock then does not serve.
  const loadSeed = () => loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
  manager.registerStateFactory(SEED_NAME, (_seed, simulationNow) => new PortalStore(loadSeed(), simulationNow));
  let servingRunId = "";

  const storeOf = (runId: string): PortalStore => {
    const store = manager.getBackendState<PortalStore>(runId);
    if (!store) throw new Error(`The portal site mock has no run ${runId}`);
    return store;
  };

  /** PRT-01: whether the token is CON-21's own, signed by the identity mock's keys. */
  function isReader(request: IncomingMessage): boolean {
    const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? "")?.[1];
    if (!token) return false;
    try {
      return isPortalReaderToken(verifyMockToken(token, identity.trust()));
    } catch {
      return false;
    }
  }

  /** A reply that breaks the contract is the mock's own fault and must not look like the site's data. */
  function checked(status: number, schemaName: string, body: unknown, headers?: Record<string, string>): PortalReply {
    return contract.validate(schemaName, body).length === 0 ? { status, body, headers } : unavailable();
  }

  function pageSizeOf(request: IncomingMessage): number | PortalReply {
    const prefer = request.headers.prefer;
    if (prefer === undefined) return DEFAULT_PAGE_SIZE;
    const match = /^odata\.maxpagesize=([0-9]{1,4})$/.exec(String(prefer));
    const size = match ? Number(match[1]) : 0;
    return size >= 1 && size <= MAXIMUM_PAGE_SIZE ? size : badRequest("The page size is not allowed.");
  }

  /** PRT-04: the fixture's submission shows again on the page after its own. */
  function withRepeat(list: Submission[], store: PortalStore, pageSize: number): Submission[] {
    const at = list.findIndex((submission) => submission.id === store.duplicateSubmissionId);
    if (at < 0) return list;
    const repeatAt = Math.min(list.length, (Math.floor(at / pageSize) + 1) * pageSize);
    return [...list.slice(0, repeatAt), list[at], ...list.slice(repeatAt)];
  }

  function listSubmissions(request: IncomingMessage, url: URL, store: PortalStore, faultMode: string): PortalReply {
    const query = url.searchParams;
    if (query.get("$select") !== SUBMISSION_SELECT || query.get("$orderby") !== SUBMISSION_ORDER) return badRequest("The query is not the one copied.");
    const filterText = query.get("$filter");
    const since = filterText === null ? Number.NEGATIVE_INFINITY : createdOnFilter(filterText);
    const size = pageSizeOf(request);
    if (since === undefined) return badRequest("The $filter is not allowed.");
    if (typeof size !== "number") return size;
    const skipToken = query.get("$skiptoken");
    const resumed = skipToken === null ? { offset: 0, pageSize: size } : decodeToken(skipToken);
    if (resumed === undefined) return badRequest("The request is not valid.");
    if (faultMode === "bad_data") return { status: 200, bytes: Buffer.from(store.malformedPayload, "utf8") };
    const seen = store.readableSince(since);
    const all = faultMode === "duplicate" ? withRepeat(seen, store, resumed.pageSize) : seen;
    const page = all.slice(resumed.offset, resumed.offset + resumed.pageSize);
    const body: Record<string, unknown> = { "@odata.context": `$metadata#${SUBMISSION_ENTITY_SET}(${SUBMISSION_SELECT})`, value: page.map(shownSubmission) };
    if (resumed.offset + resumed.pageSize < all.length) {
      const next = new URLSearchParams({ $select: SUBMISSION_SELECT, $orderby: SUBMISSION_ORDER });
      if (filterText !== null) next.set("$filter", filterText);
      next.set("$skiptoken", encodeToken(resumed.offset + resumed.pageSize, resumed.pageSize));
      body["@odata.nextLink"] = `https://${request.headers.host ?? "127.0.0.1"}/api/data/v9.2/${SUBMISSION_ENTITY_SET}?${next.toString()}`;
    }
    const applied = request.headers.prefer === undefined ? undefined : { "Preference-Applied": `odata.maxpagesize=${resumed.pageSize}` };
    return checked(200, "SubmissionPage", body, applied);
  }

  function readSubmission(url: URL, id: string, store: PortalStore, faultMode: string): PortalReply {
    if (url.searchParams.get("$select") !== SUBMISSION_SELECT || !UUID.test(id)) return badRequest("The request is not valid.");
    if (faultMode === "bad_data") return { status: 200, bytes: Buffer.from(store.malformedPayload, "utf8") };
    // A submission the service may not read gives the same answer as one that does not exist.
    const submission = store.readable(id);
    return submission ? checked(200, "Submission", shownSubmission(submission)) : errorReply(404, ERROR_CODES.notFound, "The record does not exist.");
  }

  /** Method, address, headers, then the operation. */
  function answer(request: IncomingMessage, url: URL, store: PortalStore, faultMode: string): PortalReply {
    const address = ADDRESS.exec(url.pathname);
    // PRT-02: any other entity set or address is 404.
    if (!address) return noSuchResource();
    if (request.method !== "GET") return methodNotAllowed();
    const requestId = request.headers["x-ms-client-request-id"];
    if (typeof requestId !== "string" || !UUID.test(requestId) || request.headers["odata-version"] !== "4.0") return badRequest("The request headers are not valid.");
    return address[1] === undefined ? listSubmissions(request, url, store, faultMode) : readSubmission(url, address[1], store, faultMode);
  }

  /** PRT-05 and F-002's request log: what arrived and how it was answered; no reply, no token. */
  function remember(request: IncomingMessage, url: URL, store: PortalStore, status: number): void {
    const requestId = callerRequestIdentifier(request.headers);
    store.received.push({
      method: request.method ?? "",
      path: url.pathname,
      query: [...url.searchParams],
      requestId,
      headerNames: Object.keys(request.headers),
      status,
    });
    manager.recordRequest(servingRunId, {
      requestIdentifier: requestId, fieldNames: [...url.searchParams.keys()], dataClasses: [],
      outcome: `${request.method} ${url.pathname}:${status}`, origin: "hub",
    });
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    const store = storeOf(servingRunId);
    const faultMode = manager.getRun(servingRunId)?.faultMode ?? "none";
    const reply = !isReader(request) ? unauthorised() : replyBeforeWork(faultMode, retryAfter) ?? answer(request, url, store, faultMode);
    remember(request, url, store, reply.status);
    // The work is done and recorded before the wait, as when a real site is slow to answer.
    if (faultMode === "slow") await new Promise((resolve) => setTimeout(resolve, slowDelay));
    send(response, reply);
  }

  return {
    createRun(settings = {}) {
      loadSeed();
      servingRunId = manager.create(PORTAL_RUN_PERSONA, SEED_NAME, settings.simulationNow ?? new Date()).runId;
      return { runId: servingRunId };
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run ? manager.reset(runId, run.personaId) : false;
    },
    listen: (port) => listenOnLoopback(port, handle, unavailable()),
    describe: () => describePortalMock({ slowDelayMilliseconds: slowDelay, retryAfterSeconds: retryAfter }),
    hasRun: (runId) => manager.getBackendState(runId) instanceof PortalStore,
    statusView(runId) {
      const store = storeOf(runId);
      return {
        runId,
        faultMode: manager.getRun(runId)?.faultMode ?? "none",
        submissionCount: store.submissions.length,
        callsReceived: store.received.length,
        refusedCalls: store.received.filter((call) => call.status === 401).length,
      };
    },
    receivedCalls: (runId) => structuredClone(storeOf(runId).received),
  };
}
