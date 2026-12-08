// POST /webhooks/saas (contracts/saas-webhook.openapi.yaml). The caller is the SaaS product, not a user: the signature
// is the only thing that lets a delivery in. The checks run cheapest first (data-model §5.2), and nothing is stored
// or looked at until the signature has passed.
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { WebhookDelivery } from "../../../../packages/saas-domain/types";
import { acceptDelivery } from "../../../../packages/saas-domain/webhook-deliveries";
import { sendProblem, type ProblemKind } from "../api/problem";
import { ClientRateLimit } from "../api/rate-limit";
import type { LogReason } from "../logging/auth-log";
import { WEBHOOK_SECRET_NAME, webhookWindowSeconds, type SaasWebhookSettings } from "./settings";
import { createWebhookRefusals, type WebhookReporting } from "./webhook-refusals";
import { checkSignature } from "./webhook-signature";

export const SAAS_WEBHOOK_PATH = "/webhooks/saas";

const MAX_BODY_BYTES = 4_096;
const DEFAULT_REQUESTS_PER_MINUTE = 60;
const CALLER_REQUEST_ID = /^[A-Za-z0-9._-]{1,64}$/;
const EVENT_ID = /^[A-Za-z0-9:-]{1,64}$/;
const RECORD_ID = /^[A-Za-z0-9._-]{1,64}$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const MAX_DATE_TIME_CHARACTERS = 40;
const FIELD_COUNT = 4;

/**
 * Throws at start-up when the secret is missing or empty, or the window is too wide: a backend that cannot check
 * signatures properly must not run.
 */
export function createWebhookEntryPoint(settings: SaasWebhookSettings, reporting: WebhookReporting) {
  if (!readableSecret(settings)) throw new Error(`The backend needs a non-empty secret "${WEBHOOK_SECRET_NAME}".`);
  const windowSeconds = webhookWindowSeconds(settings.windowSeconds);
  const rateLimit = new ClientRateLimit({ requests: settings.requestsPerMinute ?? DEFAULT_REQUESTS_PER_MINUTE, unit: "minute" });
  const refusals = createWebhookRefusals(reporting);

  async function refuse(response: ServerResponse, kind: ProblemKind, reason: LogReason, requestId: string): Promise<void> {
    await refusals.refused(reason, requestId);
    sendProblem(response, kind, requestId);
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const requestId = requestIdOf(request);
    response.setHeader("x-content-type-options", "nosniff");

    const address = request.socket.remoteAddress ?? "unknown";
    if (!rateLimit.allow(address)) {
      await refusals.throttled(address, requestId);
      return sendProblem(response, "throttled", requestId, rateLimit.retryAfterSeconds());
    }
    const mediaType = (request.headers["content-type"] ?? "").split(";")[0]!.trim().toLowerCase();
    if (mediaType !== "application/json") return refuse(response, "unsupported_media_type", "unsupported_media_type", requestId);
    const rawBody = await readBody(request);
    if (rawBody === "too_large") return refuse(response, "payload_too_large", "body_too_large", requestId);

    const secret = readableSecret(settings);
    if (!secret) return refuse(response, "unavailable", "webhook_secret_unavailable", requestId);
    const header = request.headers["srih-signature"];
    // Node joins a repeated header into one string with commas, which then fails the header's pattern.
    const signature = checkSignature(typeof header === "string" ? header : undefined, rawBody, secret, reporting.clock.now(), windowSeconds);
    if (signature !== "ok") return refuse(response, "not_signed_in", signature, requestId);

    const delivery = deliveryOf(rawBody);
    if (!delivery) return refuse(response, "bad_request", "bad_request", requestId);
    try {
      await acceptDelivery(settings.inbox, delivery, { receivedAt: reporting.clock.now().toISOString(), requestIdentifier: requestId });
    } catch {
      // Not stored, so not acknowledged: the product sends it again.
      return refuse(response, "unavailable", "inbox_unavailable", requestId);
    }
    response.statusCode = 202;
    response.setHeader("content-type", "application/json");
    response.setHeader("cache-control", "no-store");
    response.setHeader("x-request-id", requestId);
    response.end(JSON.stringify({ status: "accepted" }));
  }

  return { handle, flush: refusals.flush };
}

function readableSecret(settings: SaasWebhookSettings): string | undefined {
  try {
    return settings.secrets.getSecret(WEBHOOK_SECRET_NAME) || undefined;
  } catch {
    return undefined;
  }
}

/** The caller's identifier when it is safe to log, otherwise a new one. */
function requestIdOf(request: IncomingMessage): string {
  const sent = request.headers["x-request-id"];
  return typeof sent === "string" && CALLER_REQUEST_ID.test(sent) ? sent : randomUUID();
}

/** The body as received, which is what was signed. A larger one is read to its end and thrown away. */
async function readBody(request: IncomingMessage): Promise<Buffer | "too_large"> {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += (chunk as Buffer).length;
    if (bytes <= MAX_BODY_BYTES) chunks.push(chunk as Buffer);
  }
  return bytes > MAX_BODY_BYTES ? "too_large" : Buffer.concat(chunks);
}

/** The contract's `WebhookDelivery`: exactly these four fields. */
function deliveryOf(rawBody: Buffer): WebhookDelivery | undefined {
  let value: unknown;
  try {
    value = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Object.keys(value).length !== FIELD_COUNT) return undefined;
  const { eventId, recordId, changedAt, eventType } = value as Record<string, unknown>;
  const matches = (field: unknown, pattern: RegExp): field is string => typeof field === "string" && pattern.test(field);
  if (!matches(eventId, EVENT_ID) || !matches(recordId, RECORD_ID) || !matches(changedAt, DATE_TIME)) return undefined;
  if (changedAt.length > MAX_DATE_TIME_CHARACTERS || Number.isNaN(Date.parse(changedAt)) || eventType !== "record.changed") return undefined;
  return { eventId, recordId, changedAt, eventType };
}
