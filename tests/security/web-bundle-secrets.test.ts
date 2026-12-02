// FR-002, FR-012, NFR-ARC-11, SIM-DIR-05 (SC-007; threats T-14, T-17): the built web app holds no secret and asks for no Graph scope.
import { beforeAll, describe, expect, it } from "vitest";
import { buildWebApp, readBuiltFiles } from "../helpers/web-build";

let files: Array<{ path: string; text: string }>;
beforeAll(async () => {
  files = readBuiltFiles(await buildWebApp());
}, 120_000);

describe("built web app", () => {
  it("was built (the scan has something to read)", () => {
    expect(files.some((file) => file.path.endsWith(".js"))).toBe(true);
    expect(files.some((file) => file.path.endsWith("index.html"))).toBe(true);
  });

  it("holds no secret pattern", () => {
    // The MSAL library names the OAuth field "client_secret" in its own code, so the scan looks for a value given
    // to it (the field name, a colon or equals sign, then a quoted value), not for the word.
    const patterns = [
      /client_secret["']?\s*[:=]\s*["'][^"']{6,}["']/i,
      /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
      /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\./,
      /con-01-service-credential/,
    ];
    for (const file of files) for (const pattern of patterns) expect(pattern.test(file.text), `${file.path} ${pattern}`).toBe(false);
  });

  it("holds no application-only permission and requests no User.Read or other Graph scope", () => {
    const app = files.filter((file) => file.path.endsWith(".js")).map((file) => file.text).join("\n");
    expect(app.includes("Directory.Read.All")).toBe(false);
    expect(/["'`]User\.Read["'`]/.test(app)).toBe(false);
    expect(/https:\/\/graph\.microsoft\.com\/[A-Za-z.]+/.test(app)).toBe(false);
  });

  it("carries only the allow-listed public profile fields", () => {
    const text = files.map((file) => file.text).join("\n");
    for (const forbidden of ["credentialName", "clockSkewSeconds", "directoryConnector", "keyFetchTimeLimitSeconds", "backendAudience"]) {
      expect(text.includes(forbidden), forbidden).toBe(false);
    }
  });
});
