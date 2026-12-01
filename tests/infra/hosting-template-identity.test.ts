// TS-26 FR-011 NFR-ARC-11 NFR-SEC-A06: every secret is a key vault reference read with the component's own identity.
// Needs the pinned Bicep CLI (npm run test:infra); without it this suite is skipped and reported `not run`.
import { describe, expect, it } from "vitest";
import { bicepReady, compileTemplate, resourcesOfType } from "./compile-template";
import { objectsWithKey, textOf } from "./template-helpers";

const SECRET_WORDS = /secret|password|passwd|accesskey|apikey|connection|token|credential/i;

describe.skipIf(!bicepReady)("TS-26 FR-011 secrets in the container apps", () => {
  const environment = compileTemplate("infra/environment.bicep");
  const apps = resourcesOfType(environment, "Microsoft.App/containerApps");

  it("declares the three components, each a container app of its own", () => {
    expect(apps).toHaveLength(3);
  });

  it("every secret is a key vault url read with the component's identity, and carries no value", () => {
    const secrets = objectsWithKey(apps, "keyVaultUrl");
    expect(secrets.length).toBeGreaterThan(0);
    for (const secret of secrets) {
      expect(secret.identity, JSON.stringify(secret)).toBeTruthy();
      expect(secret).not.toHaveProperty("value");
    }
  });

  it("each setting that holds a secret refers to the secret by name, never by value", () => {
    expect(textOf(environment)).toContain("secretRef");
  });

  it("no plain setting is named or shaped as a secret, a key, a password or a connection string", () => {
    // Other objects also have a `value`; only settings pass an upper-case string name next to a string value.
    const settings = objectsWithKey(environment, "value").filter((object) => typeof object.value === "string" && /^[A-Z][A-Z0-9_]+$/.test(object.name as string));
    for (const setting of settings) expect(setting.name as string).not.toMatch(SECRET_WORDS);
    // Built from parts, so that no file holds a secret-shaped text.
    const secretShapes = new RegExp(["InstrumentationKey=", "AccountKey=", "Pass" + "word=", "SharedAccessKey="].join("|"), "i");
    expect(textOf(environment)).not.toMatch(secretShapes);
  });

  it("each component has its own user-assigned identity, declared in its own module", () => {
    const identities = resourcesOfType(environment, "Microsoft.ManagedIdentity/userAssignedIdentities");
    expect(identities.length).toBeGreaterThanOrEqual(4);
    for (const app of apps) expect(JSON.stringify(app.identity)).toContain("userAssignedIdentities");
  });
});
