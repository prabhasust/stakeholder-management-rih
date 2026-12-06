# NFR verification plan — F-006 Access model (D05)

**Ready for review (G3).**

| NFR | Target (from source) | How verified | Mode | Evidence | Owner |
|---|---|---|---|---|---|
| NFR-001 (NFR-INT-09) | Suite builds and passes with no tenant and no external system | T-OFF-01: F-006 suites run with network denied | Simulated | CI run log | Tech lead |
| NFR-002 (P7, BE-22) | Every refusal reason has a refusal case and a test | T-REF-01 fails the run if any of the 11 reasons has none | Simulated | Test report | Security lead |
| NFR-SEC-A03 | Role-based, least privilege, separation of duties | T-ACT-02 role matrix (100% of answer-key rows) | Simulated; sandbox by a person | Test report | Security lead |
| NFR-SEC-A12 | Authorisation checked on every request | T-INJ-01, T-ROLE-03 | Simulated | Test report | Security lead |
| NFR-SEC-L01, NFR-SEC-L04 | Events logged; trusted time | T-LOG-01, T-LOG-05 | Simulated; sandbox for the real store time | Test report | Security lead |
| NFR-DAT-02 | Log not changeable by any hub role | T-LOG-06 | Simulated; sandbox for real privileges | Test report | Security lead |
| NFR-RF-01 | Ring-fencing on every surface that exists | T-RFP-01 | Simulated | Ring-fencing pack report | Compliance owner |
| NFR-PRV-04 | Opinion fields column-secured and access-logged | T-MASK-01, T-LOG-02 | Simulated; sandbox for column security through the Web API (FS O15) | Test report | Compliance owner |
| NFR-INT-11 | Evidence from real services | Sandbox suite and `check:access-platform -- --mode sandbox` | Sandbox, by a person | "not run" until run | Security lead |
| P-ACC-01 (no source budget) | None; early warning only | Median and 95th percentile time added by settings read and decision over 200 simulated requests, reported not judged | Simulated | Performance report labelled early warning | Tech lead |

Page and search budgets (NFR-PERF-02, NFR-PERF-03) include the access decision and are verified by F-013 and F-036.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
