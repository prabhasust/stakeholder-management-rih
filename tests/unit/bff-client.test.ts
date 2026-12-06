// FR-003, FR-005, FR-017: every call carries the bearer token and a UUID v4 request id; refusals surface as situations.
import { describe, expect, it, vi } from "vitest";
import { createBffClient } from "../../apps/web/src/shared/api/bff-client";

const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const user = {
  objectId: "o1", tenantId: "t1", displayName: "Synthetic User", userPrincipalName: "synthetic@example.invalid",
  groupIds: ["g1"], hubGroupIds: ["g1"], simulated: true, roles: ["engager"], environmentMode: "simulated",
};

function clientWith(makeReply: () => Response, onRefused = vi.fn()) {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => makeReply());
  const client = createBffClient({ getToken: async () => "token-value", fetchImpl: fetchMock as unknown as typeof fetch, onRefused });
  return { client, fetchMock, onRefused };
}

describe("backend client", () => {
  it("sends the bearer token and a fresh UUID v4 X-Request-Id on each call", async () => {
    const { client, fetchMock } = clientWith(() => new Response(JSON.stringify(user), { status: 200 }));
    await client.getSignedInUser();
    await client.getSignedInUser();
    const sent = fetchMock.mock.calls.map((call) => call[1].headers as Record<string, string>);
    expect(sent[0].Authorization).toBe("Bearer token-value");
    expect(sent[0]["X-Request-Id"]).toMatch(uuidV4);
    expect(sent[1]["X-Request-Id"]).not.toBe(sent[0]["X-Request-Id"]);
  });

  it("returns the signed-in user on 200", async () => {
    const { client } = clientWith(() => new Response(JSON.stringify(user), { status: 200 }));
    expect(await client.getSignedInUser()).toEqual(user);
  });

  it("a 401 clears the sign-in cache and surfaces not_signed_in", async () => {
    const { client, onRefused } = clientWith(() => new Response("{}", { status: 401 }));
    await expect(client.getSignedInUser()).rejects.toMatchObject({ situation: "not_signed_in" });
    expect(onRefused).toHaveBeenCalledTimes(1);
  });

  it("a 403 clears the sign-in cache and surfaces not_allowed", async () => {
    const { client, onRefused } = clientWith(() => new Response("{}", { status: 403 }));
    await expect(client.getSignedInUser()).rejects.toMatchObject({ situation: "not_allowed" });
    expect(onRefused).toHaveBeenCalledTimes(1);
  });

  it("a 429 surfaces throttled with the Retry-After seconds", async () => {
    const { client } = clientWith(() => new Response("{}", { status: 429, headers: { "Retry-After": "30" } }));
    await expect(client.getSignedInUser()).rejects.toMatchObject({ situation: "throttled", retryAfterSeconds: 30 });
  });

  it("a 503 surfaces identity_unavailable", async () => {
    const { client } = clientWith(() => new Response("{}", { status: 503 }));
    await expect(client.getSignedInUser()).rejects.toMatchObject({ situation: "identity_unavailable" });
  });

  it("a 200 with a body that is not a signed-in user is bad_data, never a signed-in state", async () => {
    const { client } = clientWith(() => new Response(JSON.stringify([user, user]), { status: 200 }));
    await expect(client.getSignedInUser()).rejects.toMatchObject({ situation: "bad_data" });
  });

  it("a call that cannot reach the backend surfaces down", async () => {
    const client = createBffClient({
      getToken: async () => "t",
      fetchImpl: (async () => { throw new TypeError("network"); }) as unknown as typeof fetch,
      onRefused: () => {},
    });
    await expect(client.getSignedInUser()).rejects.toMatchObject({ situation: "down" });
  });
});
