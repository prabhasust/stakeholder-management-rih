// F-032 test support: one HTTPS call to the Teams mock, trusting only the local certificate, with the headers the Teams
// connector sends (client-request-id, and the mock-only token kind that a real call never sends).
import { randomUUID } from "node:crypto";
import { request } from "node:https";

export interface TeamsCall {
  method?: string;
  path: string;
  token?: string;
  /** The mock-only token kind header; `null` sends none. Defaults to `service`, the one kind the mock accepts. */
  tokenKind?: string | null;
  json?: unknown;
  /** Text sent as it is, for a body that is not JSON. */
  text?: string;
  requestId?: string;
}

export interface TeamsAnswer {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  text: string;
  /** The body read as JSON, or undefined when there is none or it is not JSON. */
  json: unknown;
}

/** The address Graph gives for sending one activity notification to one user. */
export const sendPath = (userId: string): string => `/users/${userId}/teamwork/sendActivityNotification`;

export function callTeamsMock(baseUrl: string, certificatePem: string, call: TeamsCall): Promise<TeamsAnswer> {
  const url = new URL(`${baseUrl}${call.path}`);
  const text = call.text ?? (call.json === undefined ? undefined : JSON.stringify(call.json));
  const body = text === undefined ? undefined : Buffer.from(text, "utf8");
  const headers: Record<string, string> = {
    "client-request-id": call.requestId ?? randomUUID(),
    ...(call.token ? { Authorization: `Bearer ${call.token}` } : {}),
    ...(call.tokenKind === null ? {} : { "x-mock-token-kind": call.tokenKind ?? "service" }),
    ...(body ? { "Content-Type": "application/json", "Content-Length": String(body.length) } : {}),
  };
  return new Promise((resolve, reject) => {
    const outgoing = request(url, { method: call.method ?? "POST", headers, ca: certificatePem, minVersion: "TLSv1.2" }, (reply) => {
      const chunks: Buffer[] = [];
      reply.on("data", (chunk: Buffer) => chunks.push(chunk));
      reply.on("end", () => {
        const answered = Buffer.concat(chunks).toString("utf8");
        let json: unknown;
        try {
          json = answered.length > 0 ? JSON.parse(answered) : undefined;
        } catch {
          json = undefined;
        }
        resolve({ status: reply.statusCode ?? 0, headers: reply.headers, text: answered, json });
      });
    });
    outgoing.once("error", reject);
    if (body) outgoing.write(body);
    outgoing.end();
  });
}
