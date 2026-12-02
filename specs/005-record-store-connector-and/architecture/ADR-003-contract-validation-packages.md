# ADR-003 — Add `yaml`, `ajv` and `ajv-formats` to read and enforce the contract

- **Status:** accepted, 2026-12-01 (plan gate feedback #1, DEC-F005-07: the three packages are approved). This is a new-dependency change and needs the G3 change request AGENTS.md requires; approving G3 with this ADR accepted is that request.
- **Requirements driving it:** FR-007 (connector and mock read one contract file), Story 5 scenario 4 (malformed content never passed on), contract tests refusing undeclared properties (author self-check); P15
- **Context:** The repository has no YAML parser and no JSON Schema validator (**Observed** `package.json`). F-002 checks contract shapes by hand for five small schemas; F-005's contract has 25 table schemas plus paging, errors, search and audit.
- **Options considered:**
  - **A. Add three packages, exact pins** — `yaml` 2.8.0 (ISC), `ajv` 8.17.1 (MIT), `ajv-formats` 3.0.1 (MIT). Pros: standard, well-tested validation of `unevaluatedProperties`, formats and lengths; the mock and the connector load the same YAML. Cons: three runtime dependencies to keep patched.
  - **B. Hand-written validator** for the JSON Schema subset used, and the contract in JSON. Pros: no dependency. Cons: about 150 lines of subtle code the pair must own; a validator bug lets malformed content through.
- **Decision:** A (approved, DEC-F005-07). Each package is named with its licence above (`yaml` ISC, `ajv` MIT, `ajv-formats` MIT) and is pinned exactly at install (`npm install --save-exact`, no range); the lock file is reviewed at G5, where the tech lead checks the resolved versions and licences against the licence allow list (SC-22). They are used only in `connectors/record-store/web-api-client.ts`, `mocks/record-store/` and tests.
- **Consequences:** security — reduces the chance of passing on malformed content; licence — ISC and MIT; cost — none; support — routine updates through the normal dependency process.
- **Reversal:** replace with option B behind the same two functions (`loadContract`, `validateAgainstContract`). Cost: the validator and its tests.
- **Sources:** technology-radar 2.7.0 (`9f509be5d13a`); package.json (`ba49df9f2c24`).
