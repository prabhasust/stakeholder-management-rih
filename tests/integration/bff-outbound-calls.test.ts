// The backend-for-frontend's only outbound calls go to the identity service addresses in the environment profile (FR-005, NFR-INT-03, T-11).
// The background service's own rule (no outbound call at all) is in nothing-leaves.test.ts.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { JoseTokenVerifier } from "../../services/bff/src/auth/jose-token-verifier";
import { parseEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { bearer, issueToken, simulatedProfileJson, startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";

// The server files import node:https to listen, so the pattern looks for ways to call out, not for the module name.
const OUTBOUND = /\bfetch\(|import\s*\{[^}]*\b(request|get)\b[^}]*\}\s*from\s*"node:https?"|\bhttps?\.(request|get)\b|net\.connect|node:dns|XMLHttpRequest|\baxios\b/;

function sourcesUnder(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = `${directory}/${name}`;
    if (statSync(path).isDirectory()) return sourcesUnder(path);
    return path.endsWith(".ts") ? [path] : [];
  });
}

describe("backend-for-frontend outbound calls", () => {
  it("has one file that can make an outbound call: the identity key reader", () => {
    const callers = sourcesUnder("services/bff").filter((path) => {
      const text = readFileSync(path, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
      return OUTBOUND.test(text);
    });
    expect(callers).toEqual(["services/bff/src/auth/fetch-json.ts"]);
  });

  describe("when the verifier reads the issuer's keys", () => {
    const profile = parseEnvironmentProfile(simulatedProfileJson());
    const keysAddress = `${new URL(profile.identity.metadataUrl).origin}/keys`;

    function verifierWith(discovery: unknown) {
      const addresses: string[] = [];
      const verifier = new JoseTokenVerifier(profile, {
        fetchJson: async (url) => {
          addresses.push(url);
          return url === profile.identity.metadataUrl ? discovery : { keys: [] };
        },
      });
      return { verifier, addresses };
    }

    it("calls the discovery address from the profile and the key address on the same host", async () => {
      const { verifier, addresses } = verifierWith({ issuer: profile.identity.trustedIssuer, jwks_uri: keysAddress });
      await verifier.isReady();
      expect(addresses).toEqual([profile.identity.metadataUrl, keysAddress]);
    });

    it("never calls a key address on another host, even when the discovery document names one", async () => {
      const { verifier, addresses } = verifierWith({ issuer: profile.identity.trustedIssuer, jwks_uri: "https://elsewhere.example.test/keys" });
      expect(await verifier.isReady()).toBe(false);
      expect(addresses).toEqual([profile.identity.metadataUrl]);
    });
  });

  describe("on a real sign-in against the identity mock", () => {
    let identity: IdentityMockHarness;
    let backend: BackendHarness;
    beforeAll(async () => {
      identity = await startIdentityMockForTest();
      backend = await startBackendForTest({ identity });
    });
    afterAll(async () => {
      await backend.close();
      await identity.close();
    });

    it("reads the mock's discovery document and signing keys when it verifies a token", async () => {
      const token = await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" });
      expect((await backend.request("/api/me", { headers: bearer(token) })).status).toBe(200);

      const status = await identity.request("/runs/default/status", { headers: { authorization: `Bearer ${identity.controlCredential}` } });
      const log = status.json().requestLog as Array<{ operationId: string }>;
      const fromBackend = new Set(log.map((entry) => entry.operationId).filter((id) => id === "getOpenIdConfiguration" || id === "getSigningKeys"));
      expect(fromBackend).toEqual(new Set(["getOpenIdConfiguration", "getSigningKeys"]));
    });
  });
});
