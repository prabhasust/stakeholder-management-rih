# NFR verification plan (D05): Document Store Connector (F-007)

**Ready for review.** How each non-functional requirement the feature carries is verified, at what scale and with what label. Simulated results are early warning (NFR-INT-11).

| Requirement | Target | Method | Scale | Evidence label | Test |
|---|---|---|---|---|---|
| NFR-001 (NFR-SEC-D01) | TLS 1.2 or higher in transit; at rest by SharePoint | Connector and mock refuse `http://` and TLS < 1.2; at rest is the platform's (sandbox, a person) | Every connection in the suite | Observed (simulated); at rest: vendor, sandbox | T-TLS-01 |
| NFR-002 (NFR-PERF-10, CF-07) | 50% headroom under SharePoint's limit; the connector limits itself | Per-user limiter with a test-only limit; headroom measured at F-036 (Q7, confirmed at G2) | Unit | Observed (limiter only) | T-RATE-01; headroom: F-036 |
| NFR-003 (NFR-INT-09) | Suite passes with no tenant and no network | Run F-007 suites with outbound network blocked | Whole F-007 suite | Observed | T-OFF-01 |
| NFR-004 (NFR-ARC-02) | SharePoint data in Australia | Catalogue SYS-004 residency; connector refuses a non-Australian location; `check_residency.py` | Configuration | Observed (script) | T-LOC-01; `check_residency.py` |
| FS-ACC-07 15 minutes | Move and its label call answered within 15 minutes | Fake timers; mock move delay 13 and 16 simulated minutes; move budget 840,000 ms | One move of each kind | Observed (simulated early warning); real latency: F-036 | T-MOV-01 |
| SIM-MCK-14 | All mocks ready within 5 minutes | `npm run start:local` from a cold process, CI runner and workstation | All mocks | Observed | T-STR-01 |
| NFR-INT-03 | Exactly once or reported not done | Five fault modes; failure at each move step | Every store and move kind | Observed | T-FLT-01 to T-FLT-05, T-MOV-05, T-MOV-07 to T-MOV-12 |

**Not verified here, and where**: real Graph throttling and copy latency (F-036, sandbox); folder permissions on real SharePoint (sandbox, a person); headroom (F-036).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/standards/quality-performance-observability-standard.md` | 2.7.0 | `a39811e76a19` |
