// T017 (CR-07, FR-036): the shared client sends the request id as `x-correlation-id` as well, for a path under /bff/ (F-008's
// routes read that header), and only for such a path. A path under /api/ is sent exactly as before.
import { describe, expect, it } from "vitest";
import { sendBffRequest, type BffSendContext } from "../../apps/web/src/shared/api/bff-send";

function contextThatKeeps(seen: Array<{ url: string; headers: Record<string, string> }>): BffSendContext {
  return {
    baseUrl: "",
    doFetch: (async (url: string, init: { headers: Record<string, string> }) => {
      seen.push({ url, headers: init.headers });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as unknown as typeof fetch,
    getToken: async () => "token",
    onRefused: () => undefined,
    down: () => new Error("down"),
    newRequestId: () => "new-request-id",
  };
}

describe("T017 the shared client and /bff/ paths", () => {
  it("fr_036 a /bff/ path carries the request id in x-correlation-id and in X-Request-Id", async () => {
    const seen: Array<{ url: string; headers: Record<string, string> }> = [];
    await sendBffRequest(contextThatKeeps(seen), { method: "GET", path: "/bff/v1/security/access-report?pageSize=50", requestId: "abc-123" });
    expect(seen[0].url).toBe("/bff/v1/security/access-report?pageSize=50");
    expect(seen[0].headers["x-correlation-id"]).toBe("abc-123");
    expect(seen[0].headers["X-Request-Id"]).toBe("abc-123");
  });

  it("fr_036 with no request id given, one new id is used for both headers", async () => {
    const seen: Array<{ url: string; headers: Record<string, string> }> = [];
    await sendBffRequest(contextThatKeeps(seen), { method: "GET", path: "/bff/v1/security/access-report" });
    expect(seen[0].headers["x-correlation-id"]).toBe("new-request-id");
    expect(seen[0].headers["X-Request-Id"]).toBe("new-request-id");
  });

  it("fr_036 an /api/ path has no x-correlation-id, as before", async () => {
    const seen: Array<{ url: string; headers: Record<string, string> }> = [];
    await sendBffRequest(contextThatKeeps(seen), { method: "GET", path: "/api/v1/admin/usage" });
    expect("x-correlation-id" in seen[0].headers).toBe(false);
  });
});
