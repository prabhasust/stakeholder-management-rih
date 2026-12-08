// F-041 T028: T-WH-02, T-WH-03, T-WH-04, T-WH-07, T-WH-09 and T-WH-12, what the entry point refuses and how each
// refusal is reported (FR-005, FR-006, FR-009; NFR-004, NFR-SEC-L01, NFR-SEC-S03; SC-003, threat EP-01).
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import type { SecurityEvent } from "../../packages/security-domain/src/ports/records";
import { delivery, postDelivery, signatureFor, startWebhookBackend, type Delivered } from "../helpers/saas-webhook";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const contract = loadOpenApiContract("specs/041-saas-product-connector/contracts/saas-webhook.openapi.yaml");
const MARKER = "recognisable-body-marker";

let system: StartedSystem;
let secret: string;

beforeAll(async () => {
  system = await startSystem({ saas: {}, write: () => undefined });
  secret = system.saas.secrets.getSecret("saas-webhook-secret");
}, 240_000);

afterAll(async () => {
  await system?.stop();
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Posts one delivery and gathers all that it left behind. */
async function refused(body: string, options: Delivered = {}) {
  const written = vi.spyOn(process.stdout, "write");
  const eventsBefore = (await system.hubSecurityEvents()).length;
  const countsBefore = await system.saas.webhookCounts();
  const requestId = randomUUID();

  const reply = await postDelivery(system.addresses.backend!, system.certificate, secret, body, { requestId, ...options });

  const lines = written.mock.calls.map(([line]) => String(line)).filter((line) => line.includes(requestId));
  written.mockRestore();
  const events = (await system.hubSecurityEvents()).slice(eventsBefore);
  expect(await system.saas.webhookCounts(), "nothing is stored").toEqual(countsBefore);
  return { reply, lines, events, requestId };
}

function expectReported(result: Awaited<ReturnType<typeof refused>>, reason: string): void {
  expect(result.lines).toHaveLength(1);
  expect(JSON.parse(result.lines[0]!)).toMatchObject({ eventType: "request.refused", outcome: "refused", reason });
  expect(result.events.map((event: SecurityEvent) => event.type)).toEqual(["access.denied"]);
  expect(JSON.stringify(result.events)).toContain(`door=webhook-entry-point;requestId=${result.requestId};rows=1`);
  expect(JSON.stringify(result.events) + result.lines.join()).not.toContain(MARKER);
  expect(contract.validate("Problem", result.reply.json())).toEqual([]);
  expect(result.reply.text).not.toContain(MARKER);
  // Why a signature failed is for the log only. Other reasons are the public name of their problem type.
  if (reason.startsWith("signature") || reason.startsWith("sending")) expect(result.reply.text).not.toContain(reason);
}

const withMarker = (): string => JSON.stringify(delivery({ recordId: MARKER }));

describe("T-WH-02 to T-WH-04 deliveries that are not signed as they must be", () => {
  it.each([
    ["no signature", "signature_missing", () => null],
    ["another secret", "signature_mismatch", (body: string) => signatureFor("another-secret", body)],
    ["a body changed after signing", "signature_mismatch", (body: string) => signatureFor(secret, `${body} `)],
    ["a malformed header", "signature_malformed", () => "t=now,v1=nothing"],
    ["a time 301 seconds past", "sending_time_outside_window", (body: string) => signatureFor(secret, body, -301)],
    ["a time 302 seconds ahead", "sending_time_outside_window", (body: string) => signatureFor(secret, body, 302)],
  ] as const)("answers 401 with one body for %s", async (_case, reason, signature) => {
    const body = withMarker();

    const result = await refused(body, { signature: signature(body) });

    expect(result.reply.status).toBe(401);
    expect(result.reply.json()).toMatchObject({ type: "urn:srih:problem:not_signed_in", title: "You are not signed in." });
    expectReported(result, reason);
  }, 60_000);

  it("accepts a delivery sent 299 seconds ago", async () => {
    const body = JSON.stringify(delivery());

    const reply = await postDelivery(system.addresses.backend!, system.certificate, secret, body, { signature: signatureFor(secret, body, -299) });

    expect(reply.status).toBe(202);
  }, 60_000);
});

describe("T-WH-07 signed but not what the contract says", () => {
  it.each([
    ["a missing field", delivery({ changedAt: undefined, recordId: MARKER })],
    ["a wrong type", delivery({ recordId: 7, eventId: MARKER })],
    ["another event type", delivery({ eventType: "record.deleted", recordId: MARKER })],
    ["an extra property", delivery({ note: MARKER })],
    ["an event id the job store cannot hold", delivery({ eventId: "evt_1", recordId: MARKER })],
    ["no JSON at all", MARKER],
  ])("answers 400 for %s", async (_case, body) => {
    const result = await refused(typeof body === "string" ? body : JSON.stringify(body));

    expect(result.reply.status).toBe(400);
    expect(result.reply.json().type).toBe("urn:srih:problem:bad_request");
    expectReported(result, "bad_request");
  }, 60_000);
});

describe("T-WH-09 size, type and rate", () => {
  it("answers 413 over 4,096 bytes and 415 for anything but JSON", async () => {
    const large = await refused(`${MARKER}${"x".repeat(4_097 - MARKER.length)}`);
    const text = await refused(withMarker(), { contentType: "text/plain" });

    expect([large.reply.status, large.reply.json().type]).toEqual([413, "urn:srih:problem:payload_too_large"]);
    expectReported(large, "body_too_large");
    expect([text.reply.status, text.reply.json().type]).toEqual([415, "urn:srih:problem:unsupported_media_type"]);
    expectReported(text, "unsupported_media_type");
  }, 60_000);

  it("throttles after 60 a minute and counts every refusal into the events, sent at the latest on stop", async () => {
    const backend = await startWebhookBackend({ secrets: new LocalVaultStandIn({ "saas-webhook-secret": "test-only-secret" }) });
    const replies = [];
    for (let sent = 0; sent < 70; sent += 1) {
      replies.push(await postDelivery(backend.address, backend.certificate, "test-only-secret", JSON.stringify(delivery())));
    }
    const rowsOf = (events: SecurityEvent[]): number[] => events.map((event) => Number(/rows=(\d+)/.exec(JSON.stringify(event))?.[1]));
    expect(rowsOf(await backend.events())).toEqual([1]);

    await backend.close();

    expect(replies.filter((reply) => reply.status === 202)).toHaveLength(60);
    const throttled = replies.filter((reply) => reply.status === 429);
    expect(throttled).toHaveLength(10);
    expect(Number(throttled[0]!.headers["retry-after"])).toBe(60);
    expect(contract.validate("Problem", throttled[0]!.json())).toEqual([]);
    expect(backend.logLines.filter((line) => (line as { reason?: string }).reason === "throttled")).toHaveLength(10);
    await vi.waitFor(async () => expect(rowsOf(await backend.events())).toEqual([1, 9]));
  }, 90_000);
});

describe("T-WH-12 no secret, no backend", () => {
  it.each([
    ["no secret", new LocalVaultStandIn({})],
    ["an empty secret", new LocalVaultStandIn({ "saas-webhook-secret": "" })],
  ])("does not start with %s, and names it", async (_case, secrets) => {
    await expect(startWebhookBackend({ secrets })).rejects.toThrow(/saas-webhook-secret/);
  });
});
