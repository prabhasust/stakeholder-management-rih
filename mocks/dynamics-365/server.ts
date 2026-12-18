// The Dynamics 365 mock: stands in for the Dataverse Web API CON-19 reads (SYS-015; FR-019 to FR-025). Test code, never
// deployed (SIM-MCK-18). Over TLS 1.2 or higher on loopback. What it applies and leaves out: description.ts.
//
// One call goes: check the user's token (DYN-01) -> the run's fault -> method and address (DYN-05) -> headers and
// $select (DYN-03) -> read what this user may see (DYN-02) and page it (DYN-04) -> record the call (DYN-06) -> reply.
import type { IncomingMessage, ServerResponse } from "node:http";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { listenOnLoopback, type ListeningOutlookMock } from "../outlook-mail/server";
import { ERROR_CODES, errorReply } from "../record-store/reply";
import { verifyMockToken } from "../shared/mock-token-verifier";
import { callerRequestIdentifier } from "../shared/request-log";
import type { MockRunManager } from "../shared/run-manager";
import { loadMockSeed } from "../shared/seed-loader";
import { describeDynamicsMock, type DynamicsMockDescription } from "./description";
import {
  badRequest, DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, methodNotAllowed, noSuchResource, replyBeforeWork,
  unauthorised, unavailable, type DynamicsReply,
} from "./faults";
import { ACCOUNT_SELECT, CONTACT_SELECT, DEFAULT_PAGE_SIZE, isUserToken, MAXIMUM_PAGE_SIZE } from "./rules";
import { DynamicsStore, type DynamicsRecord, type EntitySet, type ReceivedCall } from "./store";
import { DYNAMICS_AUDIENCE, type DynamicsIdentity } from "./tokens";

const SEED_NAME = "sys-015";
export const DEFAULT_DYNAMICS_MOCK_PORT = 3455;
export const DYNAMICS_RUN_PERSONA = "MOCK-TEST-PERSONA";
const CONTRACT_PATH = "specs/039-dynamics-365-power-apps/contracts/dynamics-365-webapi.openapi.yaml";
const ADDRESS = /^\/api\/data\/v9\.2\/(accounts|contacts)(?:\(([^()/]*)\))?$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAXIMUM_TOP = 5000;

export interface DynamicsMockOptions {
  manager: MockRunManager;
  /** Who signs the users' tokens, and so what the mock trusts (DYN-01). */
  identity: DynamicsIdentity;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
}

export interface DynamicsStatusView {
  runId: string;
  faultMode: string;
  accountCount: number;
  contactCount: number;
  callsReceived: number;
  refusedCalls: number;
}

export interface DynamicsMock {
  /** Makes a run and makes it the one the HTTPS interface serves; throws when the seed is not at the pack's version. */
  createRun(settings?: { simulationNow?: Date }): { runId: string };
  /** Returns the run to its seed state with an empty log (SIM-MCK-06). */
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningOutlookMock>;
  describe(): DynamicsMockDescription;
  hasRun(runId: string): boolean;
  statusView(runId: string): DynamicsStatusView;
  /** DYN-06, in the order received. */
  receivedCalls(runId: string): ReceivedCall[];
}

function send(response: ServerResponse, reply: DynamicsReply): void {
  response.writeHead(reply.status, { "Content-Type": "application/json", ...reply.headers });
  response.end(reply.bytes ?? JSON.stringify(reply.body));
}

const encodeToken = (offset: number, pageSize: number): string => Buffer.from(`offset:${offset}:size:${pageSize}`).toString("base64url");

function decodeToken(token: string): { offset: number; pageSize: number } | undefined {
  const match = /^offset:([0-9]{1,7}):size:([0-9]{1,3})$/.exec(Buffer.from(token, "base64url").toString("utf8"));
  return match ? { offset: Number(match[1]), pageSize: Number(match[2]) } : undefined;
}

const selectOf = (entitySet: EntitySet): string => (entitySet === "accounts" ? ACCOUNT_SELECT : CONTACT_SELECT);
const schemaOf = (entitySet: EntitySet): string => (entitySet === "accounts" ? "Account" : "Contact");

/** What the interface gives for one record: its columns and a version tag. */
const shownRecord = (record: DynamicsRecord) => ({ "@odata.etag": `W/"${record.itemId.slice(-6)}"`, ...record.columns });

export function createDynamicsMock(options: DynamicsMockOptions): DynamicsMock {
  const { manager, identity } = options;
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfter = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  const contract = loadOpenApiContract(CONTRACT_PATH);
  // The loader refuses a seed built from another pack version (SYN-SEED-04); this mock then does not serve.
  const loadSeed = () => loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
  manager.registerStateFactory(SEED_NAME, () => new DynamicsStore(loadSeed()));
  let servingRunId = "";

  const storeOf = (runId: string): DynamicsStore => {
    const store = manager.getBackendState<DynamicsStore>(runId);
    if (!store) throw new Error(`The Dynamics 365 mock has no run ${runId}`);
    return store;
  };

  /** DYN-01: the `oid` of a user token this identity signed, for the Dynamics environment; otherwise nothing. */
  function callerOf(request: IncomingMessage): string | undefined {
    const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? "")?.[1];
    if (!token) return undefined;
    try {
      const claims = verifyMockToken(token, identity.trust());
      return claims.aud === DYNAMICS_AUDIENCE && isUserToken(claims) ? String(claims.oid) : undefined;
    } catch {
      return undefined;
    }
  }

  /** A reply that breaks the contract is the mock's own fault and must not look like the environment's data. */
  function checked(status: number, schemaName: string, body: unknown, headers?: Record<string, string>): DynamicsReply {
    return contract.validate(schemaName, body).length === 0 ? { status, body, headers } : unavailable();
  }

  /** DYN-04: the page size the caller asked for, or an error. */
  function pageSizeOf(request: IncomingMessage): number | DynamicsReply {
    const prefer = request.headers.prefer;
    if (prefer === undefined) return DEFAULT_PAGE_SIZE;
    const match = /^odata\.maxpagesize=([0-9]{1,4})$/.exec(String(prefer));
    const size = match ? Number(match[1]) : 0;
    return size >= 1 && size <= MAXIMUM_PAGE_SIZE ? size : badRequest("The page size is not allowed.");
  }

  /** The duplicate fault: the fixture's account shows again on the page after its own (spec §5). */
  function withRepeat(list: DynamicsRecord[], store: DynamicsStore, pageSize: number): DynamicsRecord[] {
    const at = list.findIndex((record) => record.id === store.duplicateAccountId);
    if (at < 0) return list;
    const repeatAt = Math.min(list.length, (Math.floor(at / pageSize) + 1) * pageSize);
    return [...list.slice(0, repeatAt), list[at], ...list.slice(repeatAt)];
  }

  function listRecords(request: IncomingMessage, url: URL, entitySet: EntitySet, store: DynamicsStore, caller: string, faultMode: string): DynamicsReply {
    const size = pageSizeOf(request);
    if (typeof size !== "number") return size;
    const skipToken = url.searchParams.get("$skiptoken");
    const resumed = skipToken === null ? { offset: 0, pageSize: size } : decodeToken(skipToken);
    const topText = url.searchParams.get("$top");
    const top = topText === null ? undefined : Number(topText);
    if (resumed === undefined || (top !== undefined && !(Number.isInteger(top) && top >= 1 && top <= MAXIMUM_TOP))) {
      return badRequest("The request is not valid.");
    }
    if (faultMode === "bad_data") return { status: 200, bytes: Buffer.from(store.malformedPayload, "utf8") };
    const seen = store.visibleTo(entitySet, caller);
    const all = faultMode === "duplicate" && entitySet === "accounts" ? withRepeat(seen, store, resumed.pageSize) : seen;
    const wanted = top === undefined ? all : all.slice(0, top);
    const page = wanted.slice(resumed.offset, resumed.offset + resumed.pageSize);
    const body: Record<string, unknown> = { "@odata.context": `$metadata#${entitySet}(${selectOf(entitySet)})`, value: page.map(shownRecord) };
    if (resumed.offset + resumed.pageSize < wanted.length) {
      const next = new URLSearchParams({ $select: selectOf(entitySet), $skiptoken: encodeToken(resumed.offset + resumed.pageSize, resumed.pageSize) });
      if (top !== undefined) next.set("$top", String(top));
      body["@odata.nextLink"] = `https://${request.headers.host ?? "127.0.0.1"}/api/data/v9.2/${entitySet}?${next.toString().replace(/%24/g, "$").replace(/%2C/g, ",")}`;
    }
    const applied = request.headers.prefer === undefined ? undefined : { "Preference-Applied": `odata.maxpagesize=${resumed.pageSize}` };
    return checked(200, entitySet === "accounts" ? "AccountPage" : "ContactPage", body, applied);
  }

  function readRecord(entitySet: EntitySet, id: string, store: DynamicsStore, caller: string, faultMode: string): DynamicsReply {
    if (!UUID.test(id)) return badRequest("The record id is not valid.");
    if (faultMode === "bad_data") return { status: 200, bytes: Buffer.from(store.malformedPayload, "utf8") };
    // DYN-02: a record the user may not read gives the same answer as one that does not exist.
    const record = store.readableBy(entitySet, id, caller);
    return record ? checked(200, schemaOf(entitySet), shownRecord(record)) : errorReply(404, ERROR_CODES.notFound, "The record does not exist.");
  }

  /** Method, address, headers and $select, then the operation. */
  function answer(request: IncomingMessage, url: URL, store: DynamicsStore, caller: string, faultMode: string): DynamicsReply {
    const address = ADDRESS.exec(url.pathname);
    if (!address) return noSuchResource();
    if (request.method !== "GET") return methodNotAllowed();
    const entitySet = address[1] as EntitySet;
    const requestId = request.headers["x-ms-client-request-id"];
    if (typeof requestId !== "string" || !UUID.test(requestId) || request.headers["odata-version"] !== "4.0") return badRequest("The request headers are not valid.");
    if (url.searchParams.get("$select") !== selectOf(entitySet)) return badRequest("The $select is not the mapped columns.");
    return address[2] === undefined ? listRecords(request, url, entitySet, store, caller, faultMode) : readRecord(entitySet, address[2], store, caller, faultMode);
  }

  /** DYN-06 and F-002's request log: what arrived and how it was answered. */
  function remember(request: IncomingMessage, url: URL, store: DynamicsStore, caller: string | undefined, status: number): void {
    const requestId = callerRequestIdentifier(request.headers);
    store.received.push({
      method: request.method ?? "",
      path: url.pathname,
      query: [...url.searchParams],
      ...(caller === undefined ? {} : { callerOid: caller }),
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
    const caller = callerOf(request);
    const reply = caller === undefined ? unauthorised() : replyBeforeWork(faultMode, retryAfter) ?? answer(request, url, store, caller, faultMode);
    remember(request, url, store, caller, reply.status);
    // The work is done and recorded before the wait, as when a real service is slow to answer.
    if (faultMode === "slow") await new Promise((resolve) => setTimeout(resolve, slowDelay));
    send(response, reply);
  }

  return {
    createRun(settings = {}) {
      loadSeed();
      servingRunId = manager.create(DYNAMICS_RUN_PERSONA, SEED_NAME, settings.simulationNow ?? new Date()).runId;
      return { runId: servingRunId };
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run ? manager.reset(runId, run.personaId) : false;
    },
    listen: (port) => listenOnLoopback(port, handle, unavailable()),
    describe: () => describeDynamicsMock({ slowDelayMilliseconds: slowDelay, retryAfterSeconds: retryAfter }),
    hasRun: (runId) => manager.getBackendState(runId) instanceof DynamicsStore,
    statusView(runId) {
      const store = storeOf(runId);
      return {
        runId,
        faultMode: manager.getRun(runId)?.faultMode ?? "none",
        accountCount: store.accounts.length,
        contactCount: store.contacts.length,
        callsReceived: store.received.length,
        refusedCalls: store.received.filter((call) => call.status === 401).length,
      };
    },
    receivedCalls: (runId) => structuredClone(storeOf(runId).received),
  };
}
