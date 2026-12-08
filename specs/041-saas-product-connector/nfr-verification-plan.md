# NFR verification plan (D05): SaaS Product Connector (F-041)

**Status**: Proposal for G3. Simulated evidence is early warning (NFR-INT-11, CF-21).

| NFR | Target | How verified | When | Evidence | Status at G3 |
|---|---|---|---|---|---|
| NFR-001 (NFR-SEC-D01) | TLS ≥ 1.2 to the mock and the webhook entry point | T-TLS-01 | Implement | Test output | Planned |
| NFR-002 (NFR-PERF-10, CF-07, IA-11) | Own limiter; 50% headroom at peak | T-RATE-01 with the test-only limit of 10 per second; the headroom sum needs a named product's limit | Implement; headroom at F-036 or the naming feature | Test output; F-036 report | **Partial** by Q7; owner architect |
| NFR-003 (NFR-INT-09) | Build and pass with no tenant or external system | T-OFF-01; CI with only loopback | Implement | CI run | Planned |
| NFR-004 (NFR-SEC-S03) | Webhook entry point in the threat model | `threat-model.md` element E-01 | G3 | This pack | Met at G3 (security lead reviews) |
| NFR-INT-03 | Nothing lost, nothing doubled | T-HLD-01, T-HLD-03, T-FLT-06, T-SEND-04, T-WH-05 | Implement | Test output | Planned |
| NFR-AVL-11, IA-10 | Hub keeps working; support alerted; affected function named | T-HLD-01, T-HLD-03, T-FLT-03, T-HLT-01, T-HLT-02 | Implement | Test output | Planned; console display F-047 |
| SIM-MCK-14 | Mock ready within 5 minutes | T-MCK-01 timed through `startSystem()` | Implement | Test output | Planned |
| Q7 time limit | 2,000 ms per attempt, 9,000 ms per call, both < 10 s slow mode | T-FLT-02 | Implement | Test output | Planned |

Long speed runs are not part of this feature; the one end-to-end performance pass is before F-036 (owner rule, 7 Dec 2026, WVR-PERF-01).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/041-saas-product-connector/spec.md` | G2 + three G2 conditions | `4a54f5d4722f` |
