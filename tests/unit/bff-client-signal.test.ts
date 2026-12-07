// T014 (F-028 CR-F028-06; FR-008): the shared backend client's request takes an optional abort signal. Without one it
// behaves exactly as before (no `signal` reaches fetch); with one, aborting stops the request and the caller sees the
// browser's AbortError, which is not a failure of the hub. Synthetic data only.
import { describe, expect, it, vi } from "vitest";
import { BffError, createBffClient } from "../../apps/web/src/shared/api/bff-client";

const user = {
  objectId: "o1", tenantId: "t1", displayName: "Synthetic User", userPrincipalName: "synthetic@example.invalid",
  groupIds: ["g1"], hubGroupIds: ["g1"], simulated: true, roles: ["engager"], environmentMode: "simulated",
};

function clientOver(fetchMock: ReturnType<typeof vi.fn>) {
  return createBffClient({ getToken: async () => "label", onRefused: () => undefined, fetchImpl: fetchMock as unknown as typeof fetch });
}

describe("the shared client's optional signal", () => {
  it("send with no signal gives fetch no signal, the token and a request id", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ questions: ["x"] }), { status: 200 }));
    const reply = await clientOver(fetchMock).send({ method: "GET", path: "/api/v1/assistant/suggested-questions" });
    expect(reply).toEqual({ status: 200, retryAfterSeconds: undefined, body: { questions: ["x"] } });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect("signal" in init).toBe(false);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer label");
    expect((init.headers as Record<string, string>)["X-Request-Id"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("send with a signal passes it on, and aborting rejects with AbortError, not a BffError", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn((_url: string, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    }));
    const pending = clientOver(fetchMock).send({ method: "POST", path: "/api/v1/assistant/questions", body: { question: "q" }, signal: controller.signal });
    // The send code loads on first use (the first-load budget), so wait for the request to start rather than for one tick.
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect((fetchMock.mock.calls[0][1] as RequestInit).signal).toBe(controller.signal);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    await expect(pending).rejects.not.toBeInstanceOf(BffError);
  });

  it("send calls fetch as a plain function, as the browser's fetch requires (it refuses another `this`)", async () => {
    const strictFetch = vi.fn(function (this: unknown) {
      if (this !== undefined) throw new TypeError("Illegal invocation");
      return Promise.resolve(new Response("{}", { status: 200 }));
    });
    const reply = await clientOver(strictFetch as unknown as ReturnType<typeof vi.fn>).send({ method: "GET", path: "/api/x" });
    expect(reply.status).toBe(200);
  });

  it("send keeps the caller's request id, reads Retry-After, and a network failure is BffError down", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 429, headers: { "Retry-After": "7" } }));
    const reply = await clientOver(fetchMock).send({ method: "GET", path: "/api/x", requestId: "11111111-1111-4111-8111-111111111111" });
    expect(reply.retryAfterSeconds).toBe(7);
    expect(((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Record<string, string>)["X-Request-Id"]).toBe("11111111-1111-4111-8111-111111111111");
    const failing = vi.fn(async () => { throw new TypeError("network"); });
    await expect(clientOver(failing).send({ method: "GET", path: "/api/x" })).rejects.toMatchObject({ situation: "down" });
  });

  it("getSignedInUser works as before with no options, and passes a signal when given one", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(user), { status: 200 }));
    expect(await clientOver(fetchMock).getSignedInUser()).toEqual(user);
    expect("signal" in (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1]).toBe(false);
    const controller = new AbortController();
    await clientOver(fetchMock).getSignedInUser({ signal: controller.signal });
    expect((fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1].signal).toBe(controller.signal);
  });
});
