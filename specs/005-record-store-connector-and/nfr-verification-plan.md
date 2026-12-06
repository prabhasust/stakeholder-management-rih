# NFR verification plan — F-005 (D05)

**Status**: Ready for review (G3).

| NFR ID | Target (from NFR spec) | How verified (test / review / tool) | Environment | When (task / gate) | Evidence location | Owner |
|---|---|---|---|---|---|---|
| NFR-001 (NFR-PERF-03, NFR-PERF-09) | Search within 5 s for 95% of queries | P-SRCH-01: 100 keyword searches (P-08, DEC-F005-13), at least 95 within 5 s; labelled early warning | Simulated | Implement; reported at G5 | Test report in the G5 pack | QA lead |
| NFR-001, real evidence | As above, at year-3 volumes | Load test | SIM-INT load pack | F-036 | F-036 | QA lead |
| NFR-002 (NFR-SEC-D01) | TLS 1.2 or higher in transit; encrypted at rest | T-TLS-01, T-TLS-02 (transit); at rest is a platform property of Dataverse, confirmed at sandbox | Simulated; sandbox | Implement; G6 | G5 pack; sandbox record | Security lead |
| NFR-003 (NFR-PERF-10, CF-07) | Within request limits with 50% headroom at peak; enforced in the connector | P-RATE-01 usage report against the limit; per-user limiter unit test | Simulated (early warning); sandbox or F-036 (evidence) | Decided (DEC-F005-05): the catalogue has no limit, so the usage report (P-RATE-01) moves to F-036 (CHK038 option A); F-005 runs the limiter unit test only | G5 pack | Architect |
| NFR-004 (NFR-INT-09) | Simulated suite passes with no tenant and no external system | T-OFF-01, T-STR-01 | Simulated | Implement | G5 pack | Tech lead |
| NFR-INT-03 | Never lose an item; retry; report failure; never report saved unless saved, never save twice (SC-004 as decided in DEC-F005-10) | T-FLT-01 to T-FLT-07; SC-004 | Simulated | Implement | G5 pack | Architect |
| NFR-INT-05 | Three modes by setting; live refused in simulation | T-MODE-01, T-MODE-02 | Simulated | Implement | G5 pack | Security lead |
| NFR-INT-08, NFR-ARC-02 | Data class and location filter | T-DCF-01, T-LOC-01; `check_residency.py` | Simulated | Implement; G3 residency check | G5 pack | Compliance owner |
| NFR-INT-10 | Mock never deployed; no real data | T-SEC-01; G7 release contents | Simulated; release | Implement; G7 | G5, G7 packs | Tech lead |
| NFR-INT-11 | Access evidence from real services | Review: every access result labelled with its mode | Sandbox | G6 | G6 pack | QA lead |
| NFR-DAT-01, NFR-DAT-02 | Every change audited; kept ≥ 7 years; not editable | T-ARC-01 (simulated audit); retention and immutability on the real store | Simulated; sandbox | Implement; G6 | G5, G6 packs | Compliance owner |
| NFR-DAT-06 | Required fields, validation, reference data | T-DM-11, T-DM-12 | Simulated | Implement | G5 pack | Architect |
| NFR-PRV-02, NFR-PRV-04 | Work details only; opinion column-secured | T-DM-10, T-ACC-03 | Simulated; sandbox | Implement; G6 | G5 pack | Compliance owner |
| NFR-SEC-D03 | Classification on every record, and no change of it after creation | T-SCP-01 to T-SCP-07, T-SEED-02 | Simulated | Implement | G5 pack | Compliance owner |
| NFR-SEC-D07 | Synthetic test data | T-SEED-08; F-003 safety tests | Simulated | Implement | G5 pack | Security lead |
| NFR-CAP-03 | New groups and types by setting | T-DM-07 | Simulated | Implement | G5 pack | Architect |
| NFR-RF-01 | Ring-fence scopes enforced from day one | T-ACC-01, T-CAN-01 (early warning) | Simulated; sandbox | Implement; G6 | G5, G6 packs | Compliance owner |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
