# NFR verification plan (D05): F-037

| NFR | Target | How verified | Test / evidence | When |
|---|---|---|---|---|
| NFR-001 (NFR-INT-02, -05, -07, -10) | simulated mode only; live refused; nothing deployed | mode tests; inventory check | T-MODE-01, T-MODE-02, T-SEC-01 | G5 |
| NFR-002 (NFR-INT-11) | mock results are early warning | each connector spec §10; mock description | Review (E12); T-MCK-02 | G3, G5 |
| NFR-003 (NFR-ARC-02) | mocks local or Australian | loopback only; location setting | T-LOC-01; `check_residency.py` | G3, G5 |
| NFR-004 (SYN-PRN-07) | rebuild identical | generate twice, compare hashes | T-SEED-06 | G5 |
| NFR-INT-03 | lose nothing, double nothing | fault and position tests | T-FLT-01 to T-FLT-07, T-POS-01 to T-POS-03 | G5 |
| NFR-INT-04 | read-only, approved list | no write op; list refusal | T-OPS-01, T-DIR-03, T-SRC-01 | G5 |
| NFR-INT-08 | `public` only sent; location recorded | filter test | T-DCF-01, T-LOC-01 | G5 |
| NFR-INT-13 | hub never lodges | refusal and full-run log | T-LDG-01, T-LDG-03 | G5 |
| NFR-AVL-11 | malformed items rejected, read continues | bad-data test | T-FLT-03 | G5 |
| NFR-SEC-A06, -A11 | service identity, least permission | per-connector persona; test controls refused | T-ACC-01, T-MCK-03 | G5 |
| NFR-SEC-D07 | synthetic only | safety checks | T-SEED-08 | G5 |
| SIM-MCK-14 (Proposed) | both mocks ready ≤ 5 minutes, offline | start command timed in CI | T-STR-01 | G5 |
| NFR-PERF (CF-07) | request limiter | unit test with test-only limit | T-RATE-01; headroom: F-036 (owner rule of 7 Dec: no long speed runs in features) | G5 / F-036 |

## Sources used

See `plan.md` "Sources used".
