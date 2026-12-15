// The SaaS product mock: stands in for the generic product CON-23 calls (SYS-017; FR-019, FR-020). Test code, never
// deployed (SIM-MCK-18). Over TLS 1.2 or higher on loopback. What it applies and leaves out: description.ts.
//
// One call goes: read the body -> check the key (SM-02) -> the run's fault -> check the request against the contract
// -> read or offer -> record what was received (SM-06) -> reply.
import type { IncomingMessage, ServerResponse } from "node:http";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { listenOnLoopback, type ListeningOutlookMock } from "../outlook-mail/server";
import { BodyTooLargeError, readRawBody, sameCredential } from "../shared/http-helpers";
import type { MockRunManager } from "../shared/run-manager";
import { loadMockSeed } from "../shared/seed-loader";
import { DEFAULT_ACCESS_SETTINGS } from "./access-rules";
import { describeSaasMock, type SaasMockDescription } from "./description";
import {
  DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, productError, replyBeforeWork, type SaasReply,
} from "./faults";
import type { ReceivedCall } from "./received-fields";
import { SaasStore, type OfferedRecord, type ProductRecord } from "./store";
import { sendDeliveries, type DeliveryReply, type DeliveryVariant, type WebhookTarget } from "./webhook-sender";

const SEED_NAME = "sys-017";
export const DEFAULT_SAAS_MOCK_PORT = 3448;
export const SAAS_RUN_PERSONA = "MOCK-TEST-PERSONA";
const MAX_BODY_BYTES = 16_384;
/** A body over the limit is still read this far, so the record shows what was sent. Past it, nothing is kept. */
const MAX_RECORDED_BYTES = 262_144;
const REQUEST_ID = /^[A-Za-z0-9._-]{1,64}$/;
const IDEMPOTENCY_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_PAGE_SIZE = 50;
const MAXIMUM_PAGE_SIZE = 100;

export interface SaasMockOptions {
  manager: MockRunManager;
  /** The made-up credentials of this start, held by the caller's stand-in for the vault. */
  serviceKey: string;
  webhookSecret: string;
  /** Where webhooks go; asked at each delivery because the hub starts after the mock. */
  webhookTarget?: () => WebhookTarget | undefined;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  serviceIdentityScopes?: readonly string[];
  /** The mock's own copy of the ring-fenced scopes: the seed holds no such list. */
  ringFencedScopes?: readonly string[];
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
}

export interface SaasStatusView {
  runId: string;
  faultMode: string;
  recordCount: number;
  offersReceived: number;
  refusedCalls: number;
  webhookDeliveriesSent: number;
}

export interface SaasProductMock {
  /** Makes a run and makes it the one the HTTPS interface serves. */
  createRun(settings?: { simulationNow?: Date }): { runId: string };
  resetRun(runId: string): boolean;
  listen(port: number): Promise<ListeningOutlookMock>;
  describe(): SaasMockDescription;
  hasRun(runId: string): boolean;
  statusView(runId: string): SaasStatusView;
  receivedCalls(runId: string): ReceivedCall[];
  offeredRecords(runId: string): OfferedRecord[];
  protectedTitles(runId: string): string[];
  /** Test control: more changed records, for paging cases larger than the seed. */
  addRecords(runId: string, records: readonly ProductRecord[]): void;
  /** SM-09, the control action `deliver`. */
  deliver(runId: string, action: { variant: DeliveryVariant; eventId: string }): Promise<DeliveryReply[]>;
}

interface Call {
  request: IncomingMessage;
  url: URL;
  body: Buffer;
}

/** The body as a JSON object, or undefined when it is something else. No body is an empty object. */
function jsonObject(body: Buffer): Record<string, unknown> | undefined {
  try {
    const value: unknown = body.length > 0 ? JSON.parse(body.toString("utf8")) : {};
    return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
  } catch {
    return undefined;
  }
}

function send(response: ServerResponse, reply: SaasReply): void {
  response.writeHead(reply.status, { "Content-Type": "application/json", ...reply.headers });
  response.end(reply.bytes ?? JSON.stringify(reply.body));
}

const encodeCursor = (offset: number): string => Buffer.from(`offset:${offset}`).toString("base64url");

function decodeCursor(cursor: string | null): number | undefined {
  if (cursor === null) return 0;
  const match = /^offset:([0-9]{1,7})$/.exec(Buffer.from(cursor, "base64url").toString("utf8"));
  return match ? Number(match[1]) : undefined;
}

export function createSaasProductMock(options: SaasMockOptions): SaasProductMock {
  const { manager } = options;
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfter = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  const access = {
    serviceIdentityScopes: options.serviceIdentityScopes ?? DEFAULT_ACCESS_SETTINGS.serviceIdentityScopes,
    ringFencedScopes: options.ringFencedScopes ?? DEFAULT_ACCESS_SETTINGS.ringFencedScopes,
  };
  const contract = loadOpenApiContract("specs/041-saas-product-connector/contracts/saas-product.openapi.yaml");
  // The loader refuses a seed built from another pack version (SM-03, SYN-SEED-04).
  const loadSeed = () => loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
  manager.registerStateFactory(SEED_NAME, (_seed, simulationNow) => new SaasStore(loadSeed(), simulationNow, access));
  let servingRunId = "";

  const storeOf = (runId: string): SaasStore => {
    const store = manager.getBackendState<SaasStore>(runId);
    if (!store) throw new Error(`The SaaS mock has no run ${runId}`);
    return store;
  };

  function mayCall(request: IncomingMessage): boolean {
    const key = request.headers["x-api-key"];
    // SM-02: any other kind of credential is refused, even beside the right key.
    return request.headers.authorization === undefined && typeof key === "string" && sameCredential(key, options.serviceKey);
  }

  /** A reply that breaks the contract is the mock's own fault and must not look like the product's data. */
  function checked(status: number, schemaName: string, body: unknown): SaasReply {
    return contract.validate(schemaName, body).length === 0 ? { status, body } : productError(503, "unavailable");
  }

  function readRecords(call: Call, store: SaasStore, faultMode: string): SaasReply {
    const query = call.url.searchParams;
    const since = Date.parse(query.get("changedSince") ?? "");
    const pageSize = Number(query.get("pageSize") ?? DEFAULT_PAGE_SIZE);
    const offset = decodeCursor(query.get("cursor"));
    if (Number.isNaN(since) || offset === undefined || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAXIMUM_PAGE_SIZE) {
      return productError(400, "invalid_request");
    }
    if (faultMode === "bad_data") return { status: 200, bytes: Buffer.from(store.malformedPayload, "utf8") };
    const changed = store.changedSince(since);
    const page = changed.slice(offset, offset + pageSize);
    const repeated = faultMode === "duplicate" ? page.filter((record) => record.id === store.duplicateRecordId) : [];
    const nextCursor = offset + pageSize < changed.length ? encodeCursor(offset + pageSize) : null;
    return checked(200, "RecordPage", { records: [...page, ...repeated], nextCursor });
  }

  function offerRecord(call: Call, store: SaasStore, faultMode: string): SaasReply {
    const key = call.request.headers["idempotency-key"];
    const offer = jsonObject(call.body) ?? {};
    if (typeof key !== "string" || !IDEMPOTENCY_KEY.test(key) || contract.validate("RecordOffer", offer).length > 0) {
      return productError(400, "invalid_request");
    }
    if (typeof offer.subject === "string" && store.protectedTitles.has(offer.subject)) return productError(403, "not_allowed");
    if (faultMode === "bad_data") return { status: 201, bytes: Buffer.from(store.malformedPayload, "utf8") };
    const result = store.offer(key, offer);
    return checked(result.created ? 201 : 200, "RecordCreated", { id: result.id });
  }

  function answer(call: Call, store: SaasStore, faultMode: string): SaasReply {
    const requestId = call.request.headers["x-request-id"];
    if (typeof requestId !== "string" || !REQUEST_ID.test(requestId)) return productError(400, "invalid_request");
    if (call.url.pathname !== "/saas/records") return productError(400, "invalid_request");
    if (call.request.method === "GET") return readRecords(call, store, faultMode);
    if (call.request.method === "POST") return offerRecord(call, store, faultMode);
    return productError(400, "invalid_request");
  }

  /** SM-06 and F-002's request log: what arrived and how it was answered. */
  function remember(call: Call, store: SaasStore, status: number): void {
    const { request } = call;
    const requestId = String(request.headers["x-request-id"] ?? "");
    const idempotencyKey = request.headers["idempotency-key"];
    const parsed = call.body.length > MAX_BODY_BYTES ? undefined : jsonObject(call.body);
    const fields = parsed ?? {};
    store.received.push({
      method: request.method ?? "",
      path: call.url.pathname,
      requestId,
      ...(typeof idempotencyKey === "string" ? { idempotencyKey } : {}),
      headerNames: Object.keys(request.headers),
      query: [...call.url.searchParams],
      fields,
      ...(parsed === undefined ? { unreadBody: call.body.toString("utf8") } : {}),
      status,
    });
    manager.recordRequest(servingRunId, {
      requestIdentifier: requestId, fieldNames: Object.keys(fields), dataClasses: [],
      outcome: `${request.method} ${call.url.pathname}:${status}`, origin: "hub",
    });
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    let body: Buffer = Buffer.alloc(0);
    let tooLargeToRecord = false;
    try {
      body = await readRawBody(request, MAX_RECORDED_BYTES);
    } catch (error) {
      if (!(error instanceof BodyTooLargeError)) throw error;
      tooLargeToRecord = true;
    }
    const tooLarge = tooLargeToRecord || body.length > MAX_BODY_BYTES;
    const call = { request, url, body };
    const run = manager.getRun(servingRunId);
    const store = storeOf(servingRunId);
    const faultMode = run?.faultMode ?? "none";
    const reply = !mayCall(request) ? productError(401, "not_signed_in")
      : tooLarge ? productError(413, "too_large")
        : replyBeforeWork(faultMode, retryAfter) ?? answer(call, store, faultMode);
    remember(call, store, reply.status);
    // The work is done and recorded before the wait, as when a real product is slow to answer.
    if (faultMode === "slow") await new Promise((resolve) => setTimeout(resolve, slowDelay));
    send(response, reply);
  }

  return {
    createRun(settings = {}) {
      loadSeed();
      servingRunId = manager.create(SAAS_RUN_PERSONA, SEED_NAME, settings.simulationNow ?? new Date()).runId;
      return { runId: servingRunId };
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run ? manager.reset(runId, run.personaId) : false;
    },
    listen: (port) => listenOnLoopback(port, handle, productError(503, "unavailable")),
    describe: () => describeSaasMock({ slowDelayMilliseconds: slowDelay, retryAfterSeconds: retryAfter }),
    hasRun: (runId) => manager.getBackendState(runId) instanceof SaasStore,
    statusView(runId) {
      const store = storeOf(runId);
      return {
        runId,
        faultMode: manager.getRun(runId)?.faultMode ?? "none",
        recordCount: store.records.length,
        offersReceived: store.offers.size,
        refusedCalls: store.received.filter((call) => call.status === 401 || call.status === 403).length,
        webhookDeliveriesSent: store.webhookDeliveriesSent,
      };
    },
    receivedCalls: (runId) => structuredClone(storeOf(runId).received),
    offeredRecords: (runId) => structuredClone([...storeOf(runId).offers.values()]),
    protectedTitles: (runId) => [...storeOf(runId).protectedTitles],
    addRecords(runId, records) {
      storeOf(runId).records.push(...structuredClone(records));
    },
    async deliver(runId, action) {
      const target = options.webhookTarget?.();
      if (!target) throw new Error("The SaaS mock has no hub address to deliver to");
      return sendDeliveries(storeOf(runId), target, options.webhookSecret, action);
    },
  };
}
