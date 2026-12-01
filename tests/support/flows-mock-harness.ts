// Starts the flows mock on a free loopback port for a test and gives helpers to call it (F-012).
// Test code only.
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { createFlowsMock, type FlowsMock, type FlowsMockOptions } from "../../mocks/flows/server";

export const ENVIRONMENT_NAME = "Default-synthetic";

export function flowPath(flowName: string): string {
  return `/providers/Microsoft.ProcessSimple/environments/${ENVIRONMENT_NAME}/flows/${flowName}`;
}

export interface MockCallOptions {
  headers?: Record<string, string>;
  body?: unknown;
  /** Replaces the harness credential; pass "" to send none. */
  credential?: string;
  /** Replaces the default `api-version=2016-11-01` query. */
  query?: string;
}

export interface MockReply {
  status: number;
  headers: Headers;
  body: unknown;
}

export interface FlowsMockHarness {
  mock: FlowsMock;
  baseUrl: string;
  runId: string;
  credential: string;
  call(method: "GET" | "POST", path: string, options?: MockCallOptions): Promise<MockReply>;
  stop(): Promise<void>;
}

export async function startFlowsMock(
  options: { personaId?: string; mockOptions?: FlowsMockOptions } = {},
): Promise<FlowsMockHarness> {
  const mock = createFlowsMock(options.mockOptions ?? {});
  await new Promise<void>((resolve) => mock.server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${(mock.server.address() as AddressInfo).port}`;
  const run = mock.createRun(options.personaId);

  return {
    mock,
    baseUrl,
    runId: run.runId,
    credential: run.credential,
    async call(method, path, callOptions = {}) {
      const query = callOptions.query ?? "api-version=2016-11-01";
      const bearer = callOptions.credential ?? run.credential;
      const headers: Record<string, string> = {
        "x-ms-client-request-id": randomUUID(),
        ...(method === "POST" ? { "x-ms-client-tracking-id": `tracking-${randomUUID()}`, "content-type": "application/json" } : {}),
        ...(bearer === "" ? {} : { authorization: `Bearer ${bearer}` }),
        ...callOptions.headers,
      };
      const response = await fetch(`${baseUrl}${path}?${query}`, {
        method,
        headers,
        body: callOptions.body === undefined ? undefined : JSON.stringify(callOptions.body),
      });
      const text = await response.text();
      let body: unknown = text;
      try {
        body = text === "" ? undefined : JSON.parse(text);
      } catch {
        body = text;
      }
      return { status: response.status, headers: response.headers, body };
    },
    async stop() {
      mock.server.closeAllConnections();
      await new Promise<void>((resolve) => mock.server.close(() => resolve()));
    },
  };
}
