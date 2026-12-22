// The app's admin client loads the real one on the first call, and passes the call and its answer through unchanged.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createLazyAdminClient } from "../../apps/web/src/features/admin/api/lazy-admin-client";

describe("the lazy admin client", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("asks the backend for the usage report of the week given, through the one sign-in it was made with", async () => {
    const requests: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      requests.push(String(url));
      return new Response(JSON.stringify({ week: "2026-12-14" }), { status: 200, headers: { "content-type": "application/json" } });
    });
    const client = createLazyAdminClient({ getToken: async () => "test-token-not-a-secret", onNotSignedIn: () => undefined });
    const report = await client.readUsageReport("2026-12-14");
    expect(report).toEqual({ week: "2026-12-14" });
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain("/api/v1/admin/usage");
    expect(requests[0]).toContain("week=2026-12-14");
  });
});
