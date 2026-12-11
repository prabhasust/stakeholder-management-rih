// T076: the HTTP client's single-attempt function `sendOnce`, against a throwaway loopback listener
// (FR-012, FR-016, FR-017; research R-08). One call is one request: no retry here (T051 wraps retries round it).
// The listener is the test's own; the two mocks are not used, so each reply is exactly what the test says.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sendOnce } from "../../connectors/public-sources/http-client";
import { ATTEMPT_TIMEOUT_MILLISECONDS, MAX_REPLY_BYTES } from "../../connectors/public-sources/limits";

const REQUEST_IDENTIFIER = "0b6f5a3e-8c1d-4f6a-9a52-3d2f7c1e9b10";

type Behaviour = (request: IncomingMessage, response: ServerResponse) => void;
interface Listener {
  address: string;
  requests: IncomingMessage[];
  /** Resolves when the first request has arrived. */
  firstRequest: Promise<void>;
  /** Resolves when the client has closed the connection of the first request. */
  connectionClosed: Promise<void>;
  server: Server;
}

const listeners: Server[] = [];
afterEach(async () => {
  vi.useRealTimers();
  await Promise.all(listeners.splice(0).map((server) => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); })));
});

async function listen(behaviour: Behaviour): Promise<Listener> {
  const requests: IncomingMessage[] = [];
  let seen!: () => void;
  let closed!: () => void;
  const firstRequest = new Promise<void>((resolve) => { seen = resolve; });
  const connectionClosed = new Promise<void>((resolve) => { closed = resolve; });
  const server = createServer((request, response) => {
    requests.push(request);
    request.socket.once("close", closed);
    seen();
    behaviour(request, response);
  });
  listeners.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return { address: `http://127.0.0.1:${port}/policy/items?since=2027-02-01T00%3A00%3A00.000Z`, requests, firstRequest, connectionClosed, server };
}

const send = (address: string) => sendOnce({ address, credential: "MOCK-TOKEN-test", requestIdentifier: REQUEST_IDENTIFIER });
const replyWith = (status: number, body = "{}", headers: Record<string, string> = { "content-type": "application/json" }): Behaviour =>
  (_request, response) => { response.writeHead(status, headers); response.end(body); };

describe("fr_012 a request that gets no reply ends as timeout at 5,000 ms", () => {
  it("fr_012 reports timeout when the limit passes, and the listener sees the connection closed", async () => {
    const listener = await listen(() => { /* never replies */ });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    let settled = false;
    const pending = send(listener.address).finally(() => { settled = true; });
    await listener.firstRequest;
    await vi.advanceTimersByTimeAsync(ATTEMPT_TIMEOUT_MILLISECONDS - 1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    expect(await pending).toEqual({ ok: false, category: "timeout" });
    await listener.connectionClosed;
    expect(listener.requests).toHaveLength(1);
  });

  it("fr_012 the limit is the 5,000 ms of research R-08", () => {
    expect(ATTEMPT_TIMEOUT_MILLISECONDS).toBe(5000);
  });
});

describe("fr_016 a reply is bad_data when it is above 1 MiB or is not JSON", () => {
  // A JSON object whose text is exactly `bytes` long.
  const jsonOfSize = (bytes: number): string => JSON.stringify({ pad: "x".repeat(bytes - '{"pad":""}'.length) });

  it("fr_016 a reply of 1 MiB is read", async () => {
    const listener = await listen(replyWith(200, jsonOfSize(MAX_REPLY_BYTES)));
    expect(await send(listener.address)).toMatchObject({ ok: true });
  });

  it("fr_016 a reply of 1 MiB plus one byte is bad_data", async () => {
    const listener = await listen(replyWith(200, jsonOfSize(MAX_REPLY_BYTES + 1)));
    expect(await send(listener.address)).toEqual({ ok: false, category: "bad_data" });
    expect(listener.requests).toHaveLength(1);
  });

  it("fr_016 a 200 whose body is not JSON is bad_data", async () => {
    const listener = await listen(replyWith(200, "<html>not json</html>", { "content-type": "text/html" }));
    expect(await send(listener.address)).toEqual({ ok: false, category: "bad_data" });
    expect(listener.requests).toHaveLength(1);
  });
});

describe("fr_017 each failure is one shared category, from exactly one request", () => {
  it.each([
    [401, "unauthorised"],
    [403, "forbidden"],
    [404, "not_found"],
    [429, "throttled"],
    [503, "unavailable"],
  ])("fr_017 status %i is %s", async (status, category) => {
    const listener = await listen(replyWith(status, JSON.stringify({ type: "problem", title: "x", status })));
    expect(await send(listener.address)).toMatchObject({ ok: false, category });
    expect(listener.requests).toHaveLength(1);
  });

  it("fr_017 a 429 carries its Retry-After in milliseconds", async () => {
    const listener = await listen(replyWith(429, "{}", { "content-type": "application/json", "retry-after": "2" }));
    expect(await send(listener.address)).toEqual({ ok: false, category: "throttled", retryAfterMilliseconds: 2000 });
  });

  it("fr_017 a refused connection is unavailable", async () => {
    const listener = await listen(replyWith(200));
    const address = listener.address;
    await new Promise<void>((resolve) => { listener.server.close(() => resolve()); });
    expect(await send(address)).toEqual({ ok: false, category: "unavailable" });
  });
});

describe("fr_018 what one request carries", () => {
  it("fr_018 a good reply is returned parsed, and the request holds the credential, the request id and nothing else of ours", async () => {
    const listener = await listen(replyWith(200, JSON.stringify({ items: [], hasMore: false })));

    const outcome = await send(listener.address);

    expect(outcome).toEqual({ ok: true, body: { items: [], hasMore: false } });
    const headers = listener.requests[0].headers;
    expect(headers.authorization).toBe("Bearer MOCK-TOKEN-test");
    expect(headers["x-request-id"]).toBe(REQUEST_IDENTIFIER);
    expect(Object.keys(headers).sort()).toEqual(["accept", "authorization", "connection", "host", "x-request-id"]);
  });
});
