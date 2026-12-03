// Test harness for F-007: starts the documents mock on a free loopback port and sends Graph-shaped requests to it.
// Replies are checked against the one contract file by `graphReplyProblems`, which is written here, apart from the
// mock and the connector, so it is an independent check (T-CTR-01).
import { readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { createDocumentsMock, type DocumentsMock, type DocumentsMockOptions } from "../../mocks/document-store/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { readGraphContract } from "./documents-schemas";

export type TokenKind = "delegated" | "application";

export interface GraphReply {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  /** The parsed JSON body, or undefined when the body was empty or not JSON. */
  body: unknown;
  bytes: Buffer;
}

export interface RunningDocumentsMock {
  mock: DocumentsMock;
  manager: MockRunManager;
  url: string;
  certificatePem: string;
  /** Sends one request as `token` of `kind`; `path` starts with `/v1.0` or is a full address the mock gave out. */
  send(token: string | undefined, kind: TokenKind, method: string, path: string, options?: { body?: unknown; bytes?: Buffer; requestId?: string; headers?: Record<string, string> }): Promise<GraphReply>;
  close(): Promise<void>;
}

/** Starts the documents mock with its own run manager unless one is given. */
export async function startDocumentsMock(options: Partial<DocumentsMockOptions> = {}): Promise<RunningDocumentsMock> {
  const manager = options.manager ?? new MockRunManager();
  const mock = createDocumentsMock({ ...options, manager });
  const listening = await mock.listen(0);
  const send: RunningDocumentsMock["send"] = (token, kind, method, path, sendOptions = {}) => new Promise((resolve, reject) => {
    const address = path.startsWith("https://") ? path : `${listening.url}${path}`;
    const payload = sendOptions.bytes ?? (sendOptions.body === undefined ? undefined : Buffer.from(JSON.stringify(sendOptions.body)));
    const headers: Record<string, string> = {
      "client-request-id": sendOptions.requestId ?? "test-request-0001",
      "x-mock-token-kind": kind,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(payload ? { "content-type": sendOptions.bytes ? "application/octet-stream" : "application/json", "content-length": String(payload.length) } : {}),
      ...sendOptions.headers,
    };
    const outgoing = httpsRequest(address, { method, headers, ca: listening.certificatePem }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => {
        const bytes = Buffer.concat(chunks);
        let body: unknown;
        try { body = bytes.length === 0 ? undefined : JSON.parse(bytes.toString("utf8")); } catch { body = undefined; }
        resolve({ status: response.statusCode ?? 0, headers: response.headers, body, bytes });
      });
    });
    outgoing.on("error", reject);
    if (payload) outgoing.write(payload);
    outgoing.end();
  });
  return { mock, manager, url: listening.url, certificatePem: listening.certificatePem, send, close: listening.close };
}

interface ResponseObject {
  $ref?: string;
  content?: Record<string, { schema?: Record<string, unknown> }>;
}

let ajv: Ajv2020 | undefined;
const compiled = new Map<string, (value: unknown) => string[]>();

/** Why a reply body does not fit what the contract declares for this operation and status; an empty list means it fits. */
export function graphReplyProblems(operationId: string, status: number, body: unknown): string[] {
  const key = `${operationId} ${status}`;
  let check = compiled.get(key);
  if (!check) {
    const contract = readGraphContract() as unknown as { paths: Record<string, Record<string, { operationId?: string; responses?: Record<string, ResponseObject> }>>; components: { responses: Record<string, ResponseObject> } };
    const operation = Object.values(contract.paths).flatMap((pathItem) => Object.values(pathItem)).find((entry) => entry?.operationId === operationId);
    if (!operation) throw new Error(`The contract has no operation ${operationId}`);
    let response = operation.responses?.[String(status)];
    if (!response) throw new Error(`The contract declares no ${status} for ${operationId}`);
    if (response.$ref) response = contract.components.responses[response.$ref.split("/").pop() as string];
    const schema = response.content?.["application/json"]?.schema;
    if (!schema) {
      check = (value) => (value === undefined ? [] : ["the contract declares no JSON body here"]);
    } else {
      if (!ajv) { ajv = new Ajv2020({ strict: false, allErrors: true }); addFormats(ajv); }
      const validate = ajv.compile({ ...schema, components: contract.components });
      check = (value) => (validate(value) ? [] : (validate.errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message ?? ""}`));
    }
    compiled.set(key, check);
  }
  return check(body);
}

/** The local certificate the mocks serve with (DEC-F007-12), for a client that must trust it. */
export function localCertificatePem(): string {
  return readFileSync(".local/tls/cert.pem", "utf8");
}
