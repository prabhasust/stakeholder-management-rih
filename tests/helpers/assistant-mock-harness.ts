// Test harness for F-019's assistant mock (SYS-009): asks one question the way CON-11 does (a new conversation, then
// the question in it) and reads the reply stream. The stream parser and the contract check here are written apart from
// the mock and the connector, so they are an independent reading of the vendor contract (T-CTR-01 mock half).
import { readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import { randomUUID } from "node:crypto";
import Ajv2020 from "ajv/dist/2020";
import { parse } from "yaml";
import { createAssistantMock, type AssistantMock, type AssistantMockOptions } from "../../mocks/assistant/server";
import { createStandaloneIdentity, type AssistantIdentity } from "../../mocks/assistant/tokens";
import { MockRunManager } from "../../mocks/shared/run-manager";

export const VENDOR_CONTRACT = "specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml";
export const AGENT_PATH = "/copilotstudio/dataverse-backed/authenticated/bots/srih_hubAssistant/conversations";
export const API_VERSION = "2022-03-01-preview";

export interface MockReply {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  text: string;
}

/** Where the mock listens and what a call to it needs. */
export interface AssistantTarget {
  url: string;
  certificatePem: string;
}

/** One HTTPS call to the mock; `headers` are sent as given. */
export function sendToMock(target: AssistantTarget, method: string, path: string, headers: Record<string, string>, body?: unknown): Promise<MockReply> {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : Buffer.from(JSON.stringify(body));
    const outgoing = httpsRequest(`${target.url}${path}`, {
      method,
      ca: target.certificatePem,
      headers: { ...headers, ...(payload ? { "content-type": "application/json", "content-length": String(payload.length) } : {}) },
    }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode ?? 0, headers: response.headers, text: Buffer.concat(chunks).toString("utf8") }));
    });
    outgoing.on("error", reject);
    outgoing.end(payload);
  });
}

export interface AskOptions {
  token: string | undefined;
  runCredential: string | undefined;
  requestId?: string;
}

export interface AskResult {
  start: MockReply;
  /** Undefined when the start did not give a conversation id. */
  ask: MockReply | undefined;
  /** The activities of the ask reply, or undefined when it is not a whole stream. */
  activities: Activity[] | undefined;
  /** Milliseconds from the first call to the last reply. */
  elapsedMilliseconds: number;
}

/** One question as CON-11 asks it: start a conversation, then send the question into it. */
export async function askMock(target: AssistantTarget, question: string, options: AskOptions): Promise<AskResult> {
  const requestId = options.requestId ?? randomUUID();
  const headers: Record<string, string> = {
    accept: "text/event-stream",
    "x-ms-client-request-id": requestId,
    ...(options.token === undefined ? {} : { authorization: `Bearer ${options.token}` }),
    ...(options.runCredential === undefined ? {} : { "x-srih-mock-run": options.runCredential }),
  };
  const startedAt = Date.now();
  const start = await sendToMock(target, "POST", `${AGENT_PATH}?api-version=${API_VERSION}`, headers, { emitStartConversationEvent: false });
  const conversationId = start.headers["x-ms-conversationid"];
  if (start.status !== 200 || typeof conversationId !== "string") return { start, ask: undefined, activities: undefined, elapsedMilliseconds: Date.now() - startedAt };
  const ask = await sendToMock(target, "POST", `${AGENT_PATH}/${encodeURIComponent(conversationId)}?api-version=${API_VERSION}`, headers, {
    activity: { type: "message", text: question, textFormat: "plain" },
  });
  return { start, ask, activities: ask.status === 200 ? parseStream(ask.text) : undefined, elapsedMilliseconds: Date.now() - startedAt };
}

export interface Activity {
  id?: string;
  type: string;
  name?: string;
  text?: string;
  entities?: Array<{ "@type": string; position?: number; appearance?: { name?: string; url?: string } }>;
  [key: string]: unknown;
}

/** Reads a server-sent event stream: `event: activity` blocks, then `event: end`. Undefined when it is not that. */
export function parseStream(text: string): Activity[] | undefined {
  const activities: Activity[] = [];
  let ended = false;
  for (const block of text.split("\n\n")) {
    if (block.trim() === "") continue;
    if (ended) return undefined;
    const event = /^event: (.+)$/m.exec(block)?.[1];
    const data = /^data: (.+)$/m.exec(block)?.[1];
    if (event === "end") { ended = true; continue; }
    if (event !== "activity" || data === undefined) return undefined;
    try { activities.push(JSON.parse(data) as Activity); } catch { return undefined; }
  }
  return ended ? activities : undefined;
}

// ----- an independent contract check with undeclared properties refused -----

type Schema = Record<string, unknown>;
let vendorDocument: Schema | undefined;
const checks = new Map<string, (value: unknown) => string[]>();

/** A copy of a schema in which every object that lists its properties allows no other property. */
function closed(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(closed);
  if (!schema || typeof schema !== "object") return schema;
  const copy = Object.fromEntries(Object.entries(schema as Schema).map(([key, value]) => [key, key === "properties"
    ? Object.fromEntries(Object.entries(value as Schema).map(([name, property]) => [name, closed(property)]))
    : closed(value)]));
  if (copy.properties && copy.additionalProperties === undefined) copy.additionalProperties = false;
  return copy;
}

/** Why `value` does not fit the named contract schema with no undeclared property; empty when it fits. */
export function vendorSchemaProblems(schemaName: "Activity" | "Error", value: unknown): string[] {
  let check = checks.get(schemaName);
  if (!check) {
    vendorDocument ??= parse(readFileSync(VENDOR_CONTRACT, "utf8")) as Schema;
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    const components = closed((vendorDocument as { components: Schema }).components) as { schemas: Schema };
    const validate = ajv.compile({ ...(components.schemas[schemaName] as Schema), components });
    check = (candidate) => (validate(candidate) ? [] : (validate.errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message ?? ""}`));
    checks.set(schemaName, check);
  }
  return check(value);
}

// ----- the mock on its own, for the security tests -----

export interface RunningAssistantMock extends AssistantTarget {
  mock: AssistantMock;
  manager: MockRunManager;
  identity: AssistantIdentity;
  close(): Promise<void>;
}

/** Starts the assistant mock alone on a free port, with a stand-in identity trust of its own. */
export async function startAssistantMockAlone(options: Partial<AssistantMockOptions> = {}): Promise<RunningAssistantMock> {
  const manager = options.manager ?? new MockRunManager();
  const identity = options.identity ?? createStandaloneIdentity();
  const mock = createAssistantMock({ ...options, manager, identity });
  const listening = await mock.listen(0);
  return { mock, manager, identity, url: listening.url, certificatePem: listening.certificatePem, close: listening.close };
}
