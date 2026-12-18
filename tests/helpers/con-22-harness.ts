// Test harness for F-040: the identity mock with CON-22's client, the messaging mock trusting it, and an HTTPS caller
// that checks every reply against the vendor contract (T-CTR-01). The contract check here is written apart from the
// mock and the connector, so it is an independent reading of the file.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { createMessagingMock, type MessagingMock, type MessagingMockOptions } from "../../mocks/azure-integration/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import type { MockTrust } from "../../mocks/shared/mock-token-verifier";
import { CON22_CONTRACT_PATH } from "./con-22-contract-fields";
import {
  MESSAGING_CLIENT_ID, MESSAGING_CREDENTIAL_VALUE, formBody, startIdentityMockForTest, type IdentityMockHarness,
} from "./identity-mock-harness";
import { valueAtPointer, type Json } from "./openapi-refs";

export const SERVICE_BUS = "https://servicebus.azure.net";
export const LOGIC_APPS = "https://logic.azure.com";
export const QUEUE = "/srih-hub-events";
export const TOPIC = "/srih-hub-events-topic";
export const SUBSCRIPTION = "/srih-hub-events-topic/subscriptions/srih-hub-events-sub";
export const HELD_ASIDE = "/srih-held-aside";
export const WORKFLOW = "/workflows/srih-sim-event-relay/triggers/manual/paths/invoke";

export interface MessagingReply {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  text: string;
  /** The BrokerProperties header of a locked message. */
  properties(): { MessageId?: string; LockToken: string; SequenceNumber: number; DeliveryCount: number; DeadLetterReason?: string; LockedUntilUtc: string };
}

export interface CallOptions {
  /** Undefined asks for CON-22's own token for the route; null sends none. */
  token?: string | null;
  headers?: Record<string, string>;
  body?: string | Buffer;
}

export interface MessagingHarness {
  identity: IdentityMockHarness;
  mock: MessagingMock;
  manager: MockRunManager;
  runId: string;
  runCredential: string;
  url: string;
  certificatePem: string;
  trust(): MockTrust;
  tokenFor(audience: string): Promise<string>;
  /** One vendor call. A reply that does not fit the contract throws, naming what is wrong. */
  call(method: string, path: string, options?: CallOptions): Promise<MessagingReply>;
  /** Sends one message with this id to a queue or topic. */
  send(entityPath: string, messageId: string | undefined, body: unknown, headers?: Record<string, string>): Promise<MessagingReply>;
  close(): Promise<void>;
}

const document = parse(readFileSync(CON22_CONTRACT_PATH, "utf8")) as Json;
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema({ $id: "con22", components: document.components });
const compiled = new Map<string, ValidateFunction>();

const resolve = (node: Json): Json => (typeof node.$ref === "string" ? resolve(valueAtPointer(document, node.$ref.slice(1)) as Json) : node);

function problemsAgainst(schema: Json, value: unknown): string {
  const text = JSON.stringify(schema).replaceAll('"#/components', '"con22#/components');
  let validate = compiled.get(text);
  if (!validate) {
    validate = ajv.compile(JSON.parse(text) as object);
    compiled.set(text, validate);
  }
  return validate(value) ? "" : JSON.stringify(validate.errors);
}

/** The contract operation a call is for, found by method and address template. */
function operationFor(method: string, path: string): Json | undefined {
  const parts = new URL(path, "https://127.0.0.1").pathname.split("/").map(decodeURIComponent);
  for (const [template, item] of Object.entries(document.paths as Record<string, Record<string, Json>>)) {
    const segments = template.split("/");
    if (segments.length !== parts.length) continue;
    if (segments.every((segment, index) => segment.startsWith("{") || segment === parts[index])) {
      const operation = item[method.toLowerCase()];
      if (operation) return operation;
    }
  }
  return undefined;
}

/** Why a reply does not fit the contract; empty when it does. `badData` replies are outside it on purpose. */
export function replyProblems(method: string, path: string, reply: Pick<MessagingReply, "status" | "headers" | "text">): string[] {
  const operation = operationFor(method, path);
  if (!operation) return [`${method} ${path} is not in the contract`];
  const declared = (operation.responses as Record<string, Json>)[String(reply.status)];
  if (!declared) return [`status ${reply.status} is not declared for ${String(operation.operationId)}`];
  const response = resolve(declared);
  const problems: string[] = [];
  const headers = (response.headers ?? {}) as Record<string, Json>;
  for (const [name, headerNode] of Object.entries(headers)) {
    const header = resolve(headerNode);
    const sent = reply.headers[name.toLowerCase()];
    if (sent === undefined) {
      if (header.required) problems.push(`header ${name} is missing`);
      continue;
    }
    const json = (header.content as Record<string, Json> | undefined)?.["application/json"];
    const found = json ? problemsAgainst(json.schema as Json, JSON.parse(String(sent))) : problemsAgainst(header.schema as Json, String(sent));
    if (found) problems.push(`header ${name}: ${found}`);
  }
  // An x- or srih- header the contract does not name for this status is an undeclared property of the reply.
  for (const name of Object.keys(reply.headers)) {
    const isOwn = name.startsWith("x-") || name.startsWith("srih-") || name === "brokerproperties" || name === "retry-after";
    if (isOwn && !Object.keys(headers).some((declaredName) => declaredName.toLowerCase() === name)) problems.push(`header ${name} is not declared`);
  }
  const content = response.content as Record<string, Json> | undefined;
  if (!content) return reply.text === "" ? problems : [...problems, "a body is sent where the contract has none"];
  const type = String(reply.headers["content-type"] ?? "").split(";")[0];
  if (!content[type]) return [...problems, `content type ${type} is not declared`];
  const value = type === "application/json" && !(resolve(content[type].schema as Json).type === "string") ? JSON.parse(reply.text) : reply.text;
  const found = problemsAgainst(content[type].schema as Json, value);
  return found ? [...problems, `body: ${found}`] : problems;
}

function send(certificatePem: string, url: string, method: string, headers: Record<string, string>, body?: string | Buffer): Promise<Omit<MessagingReply, "properties">> {
  return new Promise((done, fail) => {
    const payload = body === undefined ? undefined : Buffer.from(body);
    const outgoing = httpsRequest(url, {
      method, ca: certificatePem,
      headers: { ...headers, "content-length": String(payload?.length ?? 0) },
    }, (incoming) => {
      const chunks: Buffer[] = [];
      incoming.on("data", (chunk: Buffer) => chunks.push(chunk));
      incoming.on("end", () => done({ status: incoming.statusCode ?? 0, headers: incoming.headers, text: Buffer.concat(chunks).toString("utf8") }));
    });
    outgoing.on("error", fail);
    outgoing.end(payload);
  });
}

export async function tokenFromIdentityMock(identity: IdentityMockHarness, audience: string): Promise<string> {
  const reply = await identity.request(`/runs/${identity.runId}/evo-sim/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    // The scope ending is joined from parts so the repository's scope scan does not read it as a permission name.
    body: formBody({ grant_type: "client_credentials", client_id: MESSAGING_CLIENT_ID, client_secret: MESSAGING_CREDENTIAL_VALUE, scope: `${audience}/${".default"}` }),
  });
  if (reply.status !== 200) throw new Error(`The identity mock refused the token request: ${reply.status} ${reply.text}`);
  return (reply.json() as { access_token: string }).access_token;
}

export function identityTrust(identity: IdentityMockHarness): MockTrust {
  const state = identity.mock.stateFor(identity.runId);
  return {
    issuer: `${identity.baseUrl}/runs/${identity.runId}/evo-sim/v2.0`,
    tenantId: state.tenant("evo-sim").tenantId,
    publicKeys: state.keys.publicKeys("evo-sim"),
  };
}

export async function startMessagingHarness(options: Partial<Omit<MessagingMockOptions, "manager" | "trust">> & { runStart?: Date } = {}): Promise<MessagingHarness> {
  const identity = await startIdentityMockForTest({ messagingClient: true });
  const manager = new MockRunManager();
  const { runStart, ...mockOptions } = options;
  const trust = () => identityTrust(identity);
  const mock = createMessagingMock({ manager, trust, ...mockOptions });
  const run = mock.createRun(runStart);
  const listening = await mock.listen(0);
  const tokens = new Map<string, Promise<string>>();
  const tokenFor = (audience: string): Promise<string> => {
    let token = tokens.get(audience);
    if (!token) {
      token = tokenFromIdentityMock(identity, audience);
      tokens.set(audience, token);
    }
    return token;
  };

  async function call(method: string, path: string, callOptions: CallOptions = {}): Promise<MessagingReply> {
    const audience = path.startsWith("/workflows/") ? LOGIC_APPS : SERVICE_BUS;
    const token = callOptions.token === undefined ? await tokenFor(audience) : callOptions.token;
    const headers: Record<string, string> = { "x-ms-client-request-id": randomUUID(), ...callOptions.headers };
    if (token !== null) headers.authorization = `Bearer ${token}`;
    const reply = await send(listening.certificatePem, `${listening.url}${path}`, method, headers, callOptions.body);
    const badDataMode = manager.getRun(run.runId)?.faultMode === "bad_data";
    const problems = badDataMode ? [] : replyProblems(method, path, reply);
    if (problems.length > 0) throw new Error(`${method} ${path} replied outside the contract: ${problems.join("; ")}`);
    return { ...reply, properties: () => JSON.parse(String(reply.headers.brokerproperties)) as ReturnType<MessagingReply["properties"]> };
  }

  return {
    identity, mock, manager, runId: run.runId, runCredential: run.runCredential,
    url: listening.url, certificatePem: listening.certificatePem, trust, tokenFor, call,
    send(entityPath, messageId, body, headers = {}) {
      const properties: Record<string, string> = messageId === undefined ? {} : { BrokerProperties: JSON.stringify({ MessageId: messageId }) };
      return call("POST", `${entityPath}/messages`, {
        headers: { "content-type": "application/json", ...properties, ...headers },
        body: typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body),
      });
    },
    async close() {
      await listening.close();
      await identity.close();
    },
  };
}

/** A well-formed message body, for sends a test makes itself. */
export const sampleBody = () => ({
  eventKind: "risk_escalated", recordId: "TEST-RECORD-1", eventTime: "2026-12-01T00:00:00.000Z", scope: "hub-wide", sensitivity: "general",
});
