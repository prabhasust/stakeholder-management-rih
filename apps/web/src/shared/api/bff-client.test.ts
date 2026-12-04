// T037, TS-F009-MSG-02 (FR-004; threats T-06, T-19): a joiner's token predates the group the directory added. The
// backend says so in one header value; the client then asks the sign-in library for a new token once
// (acquireTokenSilent with forceRefresh) and sends the request once more. Nothing else is retried, never twice, and the
// reply's body never chooses where the app goes.
import { describe, expect, it, vi } from "vitest";
import { createBffClient } from "./bff-client";

const user = {
  objectId: "o1", tenantId: "t1", displayName: "Synthetic User", userPrincipalName: "synthetic@example.invalid",
  groupIds: ["g1"], hubGroupIds: ["g1"], simulated: true, roles: ["engager"], environmentMode: "simulated",
};
const PREDATES = 'Bearer error="invalid_token", error_description="token_predates_change"';
const PLAIN_401 = 'Bearer error="invalid_token"';

const unauthorised = (header: string, body: Record<string, unknown> = {}) =>
  new Response(JSON.stringify({ type: "urn:srih:problem:not_signed_in", status: 401, ...body }), { status: 401, headers: { "www-authenticate": header } });
const ok = () => new Response(JSON.stringify(user), { status: 200 });

/** A client whose replies come from the list in order, with spies on the token source and the fetch. */
function clientAnswering(...replies: Array<() => Response>) {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => (replies.shift() ?? ok)());
  // Two labels, not tokens: they only show which of the two the client sent.
  const FRESH = "label-after-refresh";
  const CACHED = "label-from-cache";
  const getToken = vi.fn(async (options?: { forceRefresh?: boolean }) => (options?.forceRefresh ? FRESH : CACHED));
  const onRefused = vi.fn();
  const client = createBffClient({ getToken, onRefused, fetchImpl: fetchMock as unknown as typeof fetch });
  const sentTokens = () => fetchMock.mock.calls.map((call) => (call[1].headers as Record<string, string>).Authorization);
  return { client, fetchMock, getToken, onRefused, sentTokens };
}

describe("TS-F009-MSG-02 one retry on token_predates_change", () => {
  it("FR-004 gets a new token with forceRefresh exactly once and sends the request once more", async () => {
    const { client, getToken, onRefused, sentTokens } = clientAnswering(() => unauthorised(PREDATES), ok);
    expect(await client.getSignedInUser()).toEqual(user);
    expect(getToken.mock.calls.filter(([options]) => options?.forceRefresh === true)).toHaveLength(1);
    expect(sentTokens()).toEqual(["Bearer label-from-cache", "Bearer label-after-refresh"]);
    expect(onRefused).not.toHaveBeenCalled();
  });

  it("FR-004 any other 401 is not retried and asks for no new token", async () => {
    const { client, getToken, fetchMock, onRefused } = clientAnswering(() => unauthorised(PLAIN_401));
    await expect(client.getSignedInUser()).rejects.toMatchObject({ situation: "not_signed_in" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getToken.mock.calls.some(([options]) => options?.forceRefresh === true)).toBe(false);
    expect(onRefused).toHaveBeenCalledTimes(1);
  });

  it("T-06 a second token_predates_change is not retried again: not signed in", async () => {
    const { client, fetchMock, onRefused } = clientAnswering(() => unauthorised(PREDATES), () => unauthorised(PREDATES), ok);
    await expect(client.getSignedInUser()).rejects.toMatchObject({ situation: "not_signed_in" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(onRefused).toHaveBeenCalledTimes(1);
  });

  it("T-19 no navigation target is taken from the reply", async () => {
    const { client, fetchMock } = clientAnswering(
      () => unauthorised(PREDATES, { location: "https://elsewhere.example.invalid/", redirect: "/admin" }), ok,
    );
    await client.getSignedInUser();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["/api/me", "/api/me"]);
  });
});
