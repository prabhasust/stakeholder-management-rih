# ADR-001 — Shared Connector Port and Mode Guard

- **Status:** Proposed
- **Requirements:** FR-001 to FR-006, FR-016
- **Context:** Every later connector needs the same outcomes, error taxonomy, retry, timeout, circuit breaker, correlation and safe mode behavior.
- **Options:**
  - **A — Shared framework port:** Pros: one implementation and test suite. Cons: D11 values remain backend-specific.
  - **B — Copy behavior into every connector:** Pros: target freedom. Cons: drift, duplicated tests and inconsistent failure behavior.
- **Decision:** Use option A. Shared code owns behavior and later connectors supply D11 values through configuration.
- **Consequences:** Vendor SDKs stay in backend adapters. Live mode requires human-operated client configuration outside shared code.
- **Reversal:** Replace the shared port only with a cross-feature change request and re-run all connector contract tests.
- **Sources:** `NFR-INT-05`, `NFR-INT-12`, `CF-01`, `CF-10`, `IA-02`.
