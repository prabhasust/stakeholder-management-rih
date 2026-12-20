# NFR verification plan (D05): F-039

**Ready for review.** 2026-12-18. Targets are quoted from NFR v1.5 (`aa7beebf95af`) through the spec's "Non-functional requirements referenced". No number is added here; numbers come from SIM v1.5 or are the test-only values of DEC-F039-11.

| NFR ID | Target | How verified | Environment | When | Evidence location | Owner |
|---|---|---|---|---|---|---|
| NFR-INT-02 | No live connection without approval | T-MODE-01 (live refused) | Simulated | G5 | `test-results/`, implementation notes | Tech lead |
| NFR-INT-03 | Retry, lose no item, report failures | T-FLT-01 to 12, T-EXO-01 | Simulated | G5 | as above | QA lead |
| NFR-INT-05 | Three modes, same code, same contract tests | T-MODE-01, T-MODE-02, T-CTR-01, T-CTR-02; T-SBX-01 to 03 by a person | Simulated; sandbox (person) | G5; sandbox before release | as above | QA lead |
| NFR-INT-06 | No direct call from the web app to these targets | T-WEB-01 | Simulated | G5 | as above | Tech lead |
| NFR-INT-07 | A connector for every backend, proven in simulated mode before the pilot ends | T-IT69, T-IT116, T-IT117 now (fail-closed); the same tests assert data flow once OI-01 is recorded (A-09) | Simulated | G5 (fail-closed); after OI-01 (data flow) | as above | Product owner |
| NFR-INT-08 | Data-class filter; Australian targets only | T-DCF-01 to 03, T-LOC-01, T-CAT-01 | Simulated | G5 | as above | Compliance owner |
| NFR-INT-09, NFR-INT-10 | A mock for every backend; mocks never reach a client | T-MCK-01, T-MCK-07 | Simulated | G5 | as above | Tech lead |
| NFR-INT-11 | Mock access results are early warning only | Review: no simulated result is cited as access evidence in the G5 or G6 packs | — | G5, G6 | gate packs | Reviewer (not the author) |
| NFR-INT-12 | Certification before live | Out of scope (live refused); the D11 checklist is left unticked | — | Before live | connector specifications §12 | Named person |
| NFR-INT-13 | Nothing leaves on its own | T-MCK-08, T-CALLER-03 | Simulated | G5 | as above | Security lead |
| NFR-SEC-A11 | Act as the user; service identity listed with its reason | T-IT69-VIEW (user's `oid`); ADR-F039-02 and connector specification CON-21 §4; inventory entry (catalogue owner) | Simulated; review | G3 (review), G5 | as above | Security lead |
| NFR-SEC-A12 | Token checked on every request; role refusal | T-CALLER-04, T-IT116 | Simulated | G5 | as above | Security lead |
| NFR-SEC-L01 | Refused requests logged | T-IT116, T-CALLER-01 | Simulated | G5 | as above | Security lead |
| NFR-RF-01 | Ring-fence enforced on the new door | T-IT116-VIEW, T-CAN-01, T-PROBE-01 | Simulated (early warning); sandbox (evidence) | G5; sandbox | as above | Compliance owner |
| NFR-AVL-11 | Failed reads retried, none lost | T-FLT-06 to 10, T-EXO-01 | Simulated | G5 | as above | QA lead |
| NFR-ARC-02 | Australian processing location; placeholder refused | T-LOC-01, T-CAT-01; `check_residency.py` | Simulated | G3 (script), G5 | G3 pack §4 | Compliance owner |
| NFR-PERF-10 (via SIM-CON-05) | Stay within request limits with headroom | Not measurable without a vendor limit; test-only limiters exist (T-FLT-01). Headroom at F-036 | — | F-036 | — | Tech lead |
| SIM-MCK-14 (SC-005) | All mocks ready within 5 minutes | T-MCK-01 timing | Simulated | G5 | as above | QA lead |
