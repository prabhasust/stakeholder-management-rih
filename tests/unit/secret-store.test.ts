// FR-013, NFR-SEC-A06 (threat T-18): credentials are read by name and never leak into messages.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LocalVaultStandIn, type SecretStore } from "../../connectors/shared/secret-store";

// Made up for this test only; not a credential for any system.
const STORED_VALUE = "stand-in-value-for-this-test-only";

describe("secret store", () => {
  it("returns the value stored under a name", () => {
    const store: SecretStore = new LocalVaultStandIn({ "con-01-service-credential": STORED_VALUE });
    expect(store.getSecret("con-01-service-credential")).toBe(STORED_VALUE);
  });

  it("raises a plain error for an unknown name and the error holds no stored value", () => {
    const store = new LocalVaultStandIn({ "con-01-service-credential": STORED_VALUE });
    let message = "";
    try {
      store.getSecret("not-a-credential");
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain("not-a-credential");
    expect(message).not.toContain(STORED_VALUE);
  });

  it("refuses a name that is not in the credentialName pattern, without echoing a value", () => {
    const store = new LocalVaultStandIn({ "con-01-service-credential": STORED_VALUE });
    expect(() => store.getSecret("Bad Name!")).toThrow(/credential name/i);
  });

  it("does not show its values when printed or turned into JSON", () => {
    const store = new LocalVaultStandIn({ "con-01-service-credential": STORED_VALUE });
    expect(JSON.stringify(store)).not.toContain(STORED_VALUE);
    expect(String(store)).not.toContain(STORED_VALUE);
    expect(JSON.stringify(Object.entries(store))).not.toContain(STORED_VALUE);
  });

  it("holds no credential literal in its own source file", () => {
    const source = readFileSync("connectors/shared/secret-store.ts", "utf8");
    // A quoted run of 20 or more letters, digits or dashes with no spaces would be a literal secret.
    expect(source).not.toMatch(/["'][A-Za-z0-9_-]{20,}["']/);
  });
});
