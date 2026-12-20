// F-033 test support: one HTTPS call to a Graph mock with a raw byte body (the workbooks mock's file upload). The
// Outlook client in `outlook-mock-client.ts` sends JSON only; this one sends the bytes as given and reads the same
// answer shape, so a test reads both the same way.
import { randomUUID } from "node:crypto";
import { request } from "node:https";
import type { MockAnswer } from "./outlook-mock-client";

export interface ByteCall {
  method: string;
  path: string;
  token?: string;
  bytes: Buffer;
  contentType?: string;
  headers?: Record<string, string>;
}

export function callMockWithBytes(baseUrl: string, certificatePem: string, call: ByteCall): Promise<MockAnswer> {
  const url = new URL(`${baseUrl}${call.path}`);
  const headers: Record<string, string> = {
    "client-request-id": randomUUID(),
    "x-mock-token-kind": "delegated",
    "Content-Type": call.contentType ?? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Length": String(call.bytes.length),
    ...(call.token ? { Authorization: `Bearer ${call.token}` } : {}),
    ...call.headers,
  };
  return new Promise((resolve, reject) => {
    const outgoing = request(url, { method: call.method, headers, ca: certificatePem, minVersion: "TLSv1.2" }, (reply) => {
      const chunks: Buffer[] = [];
      reply.on("data", (chunk: Buffer) => chunks.push(chunk));
      reply.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        let json: unknown;
        try {
          json = text.length > 0 ? JSON.parse(text) : undefined;
        } catch {
          json = undefined;
        }
        resolve({ status: reply.statusCode ?? 0, headers: reply.headers, text, json });
      });
    });
    outgoing.once("error", reject);
    outgoing.write(call.bytes);
    outgoing.end();
  });
}
