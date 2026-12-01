// Security tests: the proxy refuses to start with a target that leaves the machine. FR-029, NFR-INT-10, SIM-PRN-13,
// SIM-ENV-04, TM-02, T-SEC-PROXY-START.
import net from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startProxy } from "../../mocks/direct-call-proxy/proxy-server";
import { settingsWith } from "../helpers/stand-in";

afterEach(() => { vi.restoreAllMocks(); });

describe("F-043 proxy start", () => {
  it("FR-029 a non-loopback identity target makes the proxy refuse to start with a reason naming the setting, and no outbound connection is made", async () => {
    const attempts: unknown[] = [];
    vi.spyOn(net.Socket.prototype, "connect").mockImplementation(function (this: net.Socket, ...args: unknown[]) { attempts.push(args[0]); return this; } as never);
    await expect(startProxy({ settings: settingsWith({ identityServiceMockUrl: "http://203.0.113.20:3010" }), controlCredential: "MOCK-TOKEN-x", port: 0 }))
      .rejects.toThrow(/identityServiceMockUrl/);
    expect(attempts).toHaveLength(0);
  });

  it("FR-029 a non-loopback target in the direct-call list makes the proxy refuse to start, naming the list entry", async () => {
    await expect(startProxy({
      settings: settingsWith({ directCallList: [{ service: "files", targetUrl: "http://files.example:4000", reason: "Test only" }] }),
      controlCredential: "MOCK-TOKEN-x", port: 0,
    })).rejects.toThrow(/directCallList\[0\]/);
  });

  it("FR-029 the refusal never repeats the address", async () => {
    try {
      await startProxy({ settings: settingsWith({ identityServiceMockUrl: "http://203.0.113.20:3010" }), controlCredential: "MOCK-TOKEN-x", port: 0 });
    } catch (error) {
      expect((error as Error).message).not.toContain("203.0.113.20");
    }
  });

  it("FR-029 the proxy listens on loopback only", async () => {
    const running = await startProxy({ settings: settingsWith({}), controlCredential: "MOCK-TOKEN-x", port: 0 });
    expect(running.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    await running.close();
  });

  it("FR-029 a control token that is not a MOCK-TOKEN- credential is refused at start", async () => {
    await expect(startProxy({ settings: settingsWith({}), controlCredential: "real-looking-token", port: 0 })).rejects.toThrow(/MOCK-TOKEN-/);
  });
});
