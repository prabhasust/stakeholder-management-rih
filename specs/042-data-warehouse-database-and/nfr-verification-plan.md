# NFR verification plan (D05): Data Warehouse, Database and Reporting Tool Connectors (F-042)

| NFR | Target | How verified here | Test | Evidence kind | Later evidence |
|---|---|---|---|---|---|
| NFR-INT-03 | Retry, nothing lost, failures reported | Five fault modes per connector; part-way re-run | T-FLT-01 to 05, T-WH-06 | Simulated | Product sandbox when named |
| NFR-INT-05 | Three modes by setting; live refused in simulation | Mode settings | T-MODE-01, T-MODE-02 | Simulated | — |
| NFR-INT-06 | No direct call from the web app | Layering and grep checks; the proxy refuses | T-DIR-01 | Simulated | — |
| NFR-INT-07 | A connector for each backend, proven against a mock | Contract tests through the started system | T-CTR-01, T-STR-01 | Simulated | Certification (NFR-INT-12) before live |
| NFR-INT-08 | Only approved classes; target in Australia | Fail closed; class filter; location gate | T-BLK-01, T-BLK-02, T-DCF-01, T-LOC-01 | Simulated | OI-01 |
| NFR-INT-09, 10 | A mock for each; never deployed | Start test; inventory check | T-STR-01, T-SEC-01 | Simulated | — |
| NFR-INT-11 | Evidence from real services | Not met in this build: the mocks are early warning | — | — | When a product is named |
| NFR-INT-13 | Only to an approved recipient | Fail closed while `data_classes: []` | T-BLK-01 | Simulated | OI-01 |
| NFR-PERF-02 | The page within 3 s at the 95th percentile; the backend's share is 1.5 s (P-05) | Quick check: 20 requests in slow mode, p95 ≤ 1,500 ms | T-DB-04 | Simulated, quick | End-to-end pass before F-036 (the page is a later feature's) |
| NFR-PERF-10 | 50% headroom on request limits | Limiter with a test-only limit | T-RATE-01 | Simulated | Headroom when a product's limit is known (P-03) |
| NFR-AVL-11 | Failures retried, none lost, support alerted | `flow.failed` events | T-WH-04, T-RP-04, T-FLT-03 | Simulated | — |
| NFR-ARC-02 | Australian processing | Location gate; residency script | T-LOC-01; `check_residency.py` | Simulated + script | OI-01 |
| NFR-RF-01, 04 | Ring-fence on every surface | Probe doors | T-RFP-01, T-WH-09, T-RP-07, T-DB-09 to 11 | Simulated (CF-21) | Real services |
| NFR-SEC-A06, A11 | Act as the user; no service identity | Identity tests | T-ID-01 to 03 | Simulated | OI-03 for work with no user present |
| NFR-SEC-D01 | TLS ≥ 1.2 | Handshake refusal | T-TLS-01 | Simulated | — |
| NFR-SEC-D07 | Synthetic test data only | Seed checks; name screening | T-SEED-07 | Simulated | — |
| NFR-SEC-L01 | Every export and restricted read logged with user, time and record | Access log entries before sending; nothing sent if the log fails | T-EXP-03, T-EXP-04, T-DB-13 | Simulated | Real services |
| NFR-SEC-D05 | Export rights, logging and bulk-export alert | Export right per record; `mass_export` above 500 rows | T-EXP-01, T-EXP-02, T-EXP-05 | Simulated | Client security monitoring |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
