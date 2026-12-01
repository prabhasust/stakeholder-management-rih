# ADR-002 — Identity mock tokens and local TLS

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** FR-004, FR-007, FR-020, FR-021, FR-022, NFR-002, NFR-004; SIM-M365-01, SIM-M365-04, SIM-MCK-06, SIM-MCK-15; IT-102; F-002 CHK035 and CHK036.
- **Context:** The backend must validate identity-mock tokens exactly as it validates Entra tokens, in simulated mode only. A mock token must never work against a real system and a real token must never work against a mock. MSAL for browser refuses an authority that is not HTTPS, and NFR-002 asks for TLS 1.2 or higher. F-002 already issues an opaque `MOCK-TOKEN-` credential for mock control.
- **Options considered:**
  1. **Signed RS256 tokens with keys generated in memory per tenant per run; key identifier `MOCK-KEY-…`; claim `simulated: true`; loopback HTTPS with a certificate created by `openssl` into git-ignored `.local/tls/`.** Same validation path in every mode; no key on disk except the loopback certificate's own key, outside the repository.
  2. Opaque tokens the backend checks by calling the mock. Needs a mock-only code path in the backend.
  3. A fixed signing key committed for tests. A key in the repository (SC-13).
  4. `mkcert` or a certificate npm package. New tool or dependency for every developer.
- **Decision:** Option 1. The F-002 opaque credential stays the mock-control credential. A new shared module `mocks/shared/mock-token-verifier.ts` lets every mock accept identity-mock tokens of its own run and refuse all others. The backend refuses `MOCK-KEY-` or `simulated: true` tokens unless the profile mode is `simulated`, and refuses to start in sandbox or live mode with a loopback issuer.
- **Consequences:** Security — keys vanish with the process; a reset issues new keys, so old tokens stop working. Data — synthetic only. Cost — none. Run — needs `openssl` on the machine (assumption; the start command fails with a plain message if absent). Lock-in — none.
- **Reversal:** Replace token issue in `mocks/identity/signing-keys.ts`; remove the certificate script. Cost: small.
- **Sources:** integration-simulation-spec.md v1.5 (`8c40d051c99b`); F-002 plan (`03b84aa6cf4f`); research.md R-05 to R-09.
