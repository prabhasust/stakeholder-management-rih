// Where CON-09 gets its credential (SIM-MCK-04, CF-05). No credential is written in code.
// Simulated mode reads the mock key from a local store that stands in for the key vault, so the same
// path that a real credential takes is exercised. Sandbox and live supply the managed identity's own source.

export interface CredentialSource {
  /** Returns the bearer credential for the next request. */
  getCredential(): Promise<string>;
}

/** Reads one named value from a local store. The default store is the process environment. */
export function createLocalStoreCredentialSource(
  storeName = "CON09_MOCK_KEY",
  readValue: (name: string) => string | undefined = (name) => process.env[name],
): CredentialSource {
  return {
    async getCredential() {
      const value = readValue(storeName);
      if (!value) throw new Error(`The local store has no value named ${storeName}`);
      return value;
    },
  };
}
