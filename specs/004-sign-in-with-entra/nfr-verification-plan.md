# NFR verification plan — F-004 (D05)

| NFR ID | Target (from source) | How verified | Environment | When | Evidence location | Owner |
|---|---|---|---|---|---|---|
| NFR-001 (NFR-UX-01, NFR-UX-09) | WCAG 2.1 AA; plain English, about Year 8 | axe in Playwright on every sign-in state, the identity mock's sign-in page included; message text reviewed by a named reviewer, recorded at G5 (decided, CHK026 option A; NFR-UX-09 says "content review"; no reading-level tool is approved) | Simulated | Tasks for sign-in screens; G5 | `tests/e2e/accessibility.spec.ts` output; G5 pack | Tech lead (review) |
| NFR-002 (NFR-SEC-D01) | TLS 1.2 or higher in transit | Handshake tests on web, backend and mock | Simulated (loopback); hosted links at F-011 | G5 | `tests/integration/tls.test.ts` | Tech lead |
| NFR-003 (NFR-SEC-D07, NFR-INT-10, NFR-INT-11) | Synthetic data only; mocks not proof | Seed safety tests; mock evidence labelled early warning in packs | Simulated | G5, G6 | `tests/unit/directory-safety.test.ts`; G6 pack | Security lead |
| NFR-004 (NFR-INT-09, SIM-PRN-12) | Works with no tenant and no internet | Start and sign in with the network disabled | Simulated | G5 | `tests/integration/local-start.test.ts` (offline mode) | Tech lead |
| SIM-MCK-14 [Proposed] / SC-006 | All mocks ready within 5 minutes of one command | Timed start in CI, from a clean checkout with dependencies installed and the network disabled. The CI runner (F-001 pipeline) is the reference machine, so the result can be repeated; the test writes the runner's operating system, processor count and memory next to the time. A developer-machine time is recorded the same way but is not the pass result | Simulated | G5 | CI log of `local-start.test.ts` | Tech lead |
| NFR-SEC-A02 | MFA by Conditional Access | IT-01 sign-in with MFA | Sandbox, person-run | F-036 | Sandbox evidence pack | Security lead |
| NFR-SEC-A09 | Time-out per policy (an idle time-out, from the last action; the mock's token lifetime equals it; a copied token's exposure is residual risk, threat-model.md) | Setting enforced in tests with the placeholder; client value set in the client profile | Simulated; client profile later | G5; client deployment | `use-session-timeout.test.ts` | Security lead |
| NFR-SEC-A12 | Token checked on every request | Refusal tests per invalid kind, including a mock token at a sandbox profile with the issuer's keys unreachable, a token with no scope, a token with no groups claim and a guest token; repeated-request check | Simulated, then sandbox | G5, G6 | `bff-refusals.test.ts` | Security lead |
| NFR-PERF-02 (used for R-12) | 3 s standard page | Not measured in F-004 (no hosted page); the 3 s sign-in notice is a setting tested in e2e | Simulated | G5 | `sign-in-faults.spec.ts` | Tech lead |
| NFR-INT-03 | Retry, time limit, circuit, no loss | CON-01 fault tests | Simulated | G5 | `con-01-faults.test.ts` | Tech lead |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
