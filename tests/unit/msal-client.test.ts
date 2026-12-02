// FR-001, FR-002, FR-012, NFR-SEC-A01, BI-09, threat T-11: what the one sign-in client asks the identity service for.
import { describe, expect, it } from "vitest";
import type { WebSettings } from "../../apps/web/src/shared/config/web-settings";
import { buildLoginRequest, buildMsalConfig } from "../../apps/web/src/shared/direct/msal-client";

const settings: WebSettings = {
  authority: "https://127.0.0.1:3101/runs/default/evo-sim/v2.0",
  clientId: "00000000-0000-4000-8000-0000000000a1",
  backendScope: "api://00000000-0000-4000-8000-0000000000b1/access_as_user",
  simulated: true,
  slowNoticeSeconds: 3,
  timeLimitSeconds: 8,
  sessionTimeoutMinutes: 30,
};

describe("sign-in client settings", () => {
  it("asks for exactly openid, profile and the backend scope, and never User.Read", () => {
    const scopes = buildLoginRequest(settings).scopes;
    expect(scopes).toEqual(["openid", "profile", settings.backendScope]);
    expect(scopes.join(" ")).not.toContain("User.Read");
  });

  it("keeps the sign-in cache in sessionStorage", () => {
    expect(buildMsalConfig(settings).cache?.cacheLocation).toBe("sessionStorage");
  });

  it("sets protocolMode OIDC in simulated mode only", () => {
    expect(buildMsalConfig(settings).system?.protocolMode).toBe("OIDC");
    const real = buildMsalConfig({
      ...settings,
      simulated: false,
      authority: "https://login.microsoftonline.com/0e5a1000-0000-5000-8000-000000000001/v2.0",
    });
    expect(real.system?.protocolMode).not.toBe("OIDC");
  });

  it("trusts only the profile's authority", () => {
    const config = buildMsalConfig(settings);
    expect(config.auth.knownAuthorities).toEqual(["127.0.0.1:3101"]);
    expect(config.auth.authority).toBe(settings.authority);
  });
});
