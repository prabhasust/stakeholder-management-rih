// FR-001, FR-002, FR-012, NFR-SEC-A01, BI-09, threat T-11: what the one sign-in client asks the identity service for.
import { describe, expect, it } from "vitest";
import type { WebSettings } from "../../apps/web/src/shared/config/web-settings";
import { buildLoginRequest, buildMsalConfig } from "../../apps/web/src/shared/direct/msal-client";

import { webSettingsFixture } from "../helpers/web-settings-fixture";

// F-010 replaced `simulated` with `environmentMode` (D3); the fixture profile says simulated.
const settings: WebSettings = webSettingsFixture();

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
      environmentMode: "sandbox",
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
