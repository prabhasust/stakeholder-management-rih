// A throwaway loopback source that answers each request with the next reply of a list a test gives, and records when
// each request arrived (F-037 tests of retries, waits and reply shape; FR-012, FR-015, FR-016, FR-017). The two mocks
// cannot be made to answer "429, then 429, then a good page" or "a page whose hasMore is a string", and a seed is never
// edited for a test, so this stands in for a real source. After the list is used up the last reply is repeated.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

export interface ScriptedReply {
  status: number;
  /** Sent as JSON text unless it is a string, which is sent as it is (to send text that is not JSON). */
  body?: unknown;
  headers?: Record<string, string>;
}

export interface ScriptedRepliesSource {
  /** Scheme, host and port, with no path. */
  address: string;
  /** `Date.now()` as each request arrived, in order. It is the fake clock's time when the test fakes `Date`. */
  arrivals: number[];
  close(): Promise<void>;
}

/** A good page with no items. */
export const EMPTY_PAGE: ScriptedReply = { status: 200, body: { items: [], hasMore: false } };

export async function startScriptedReplies(replies: ScriptedReply[]): Promise<ScriptedRepliesSource> {
  const arrivals: number[] = [];
  const server: Server = createServer((request, response) => {
    request.resume();
    const reply = replies[Math.min(arrivals.length, replies.length - 1)];
    arrivals.push(Date.now());
    const text = typeof reply.body === "string" ? reply.body : JSON.stringify(reply.body ?? {});
    response.writeHead(reply.status, { "content-type": "application/json", ...reply.headers });
    response.end(text);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    address: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    arrivals,
    close: () => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
}
