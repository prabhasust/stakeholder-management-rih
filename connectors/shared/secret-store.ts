// Secret store port and the local stand-in for the key vault (FR-013, NFR-SEC-A06).
// A connector asks for a credential by name; the value never appears in a profile, a log or a message.

/** Reads one credential by the name a profile holds. Hosted adapters (Key Vault) arrive with F-011. */
export interface SecretStore {
  getSecret(name: string): string;
}

const CREDENTIAL_NAME = /^[a-z0-9-]{3,64}$/;

/** In-memory stand-in for the vault, used in simulated mode. Values are made at start-up and never written to disk. */
export class LocalVaultStandIn implements SecretStore {
  // A real private field, so JSON.stringify, Object.entries and String() cannot reach the values.
  readonly #values: Map<string, string>;

  public constructor(values: Record<string, string>) {
    this.#values = new Map(Object.entries(values));
  }

  public getSecret(name: string): string {
    if (!CREDENTIAL_NAME.test(name)) {
      throw new Error("The credential name is not valid: use 3 to 64 lower-case letters, digits or dashes.");
    }
    const value = this.#values.get(name);
    if (value === undefined) {
      throw new Error(`There is no credential named "${name}" in the secret store.`);
    }
    return value;
  }
}
