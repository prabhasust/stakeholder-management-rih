# NFR verification plan (D05): Azure Integration Services Connector (F-040)

**Ready for review (G3).** Labels as `plan.md`.

| NFR | Target | How verified | When | Evidence class |
|---|---|---|---|---|
| NFR-001 (NFR-SEC-D01) | TLS 1.2+ in transit; at rest by the service | T-TLS-01; at rest: listed as a service property (connector spec §10), checked by a person in sandbox (T-SBX-00) | G5; sandbox | Simulated (transit config); real by a person |
| NFR-002 (NFR-PERF-10, CF-07) | Connector enforces a request limit itself; 50% headroom at peak | T-LIM-01 (fixed window, test-only 20/s) and T-LIM-02 (limiter without data classes); headroom sum at F-036 once OI-06 gives a limit (Q7) | G5; F-036 | Simulated; headroom deferred by decision Q7 |
| NFR-003 (NFR-INT-09) | Suite passes with no tenant and no external system | T-OFF-01; whole F-040 suite in CI with network blocked | G5 | Simulated |
| NFR-004 (NFR-ARC-02) | Sandbox and later services in an Australian region | T-MODE-03 (placeholder or non-Australian refused); `check_residency.py`; region recorded by a person (OI-03) | G5; before sandbox | Simulated gate; real by a person |
| NFR-INT-03 | Never lose a message; report failures | T-FLT-01 to T-FLT-06, T-REC-04, T-RET-01, T-DUP-02 to T-DUP-04, T-MAL-01, T-MAL-02, T-HELD-01, T-HELD-02 | G5 | Simulated (CF-21: early warning) |
| NFR-AVL-11 | Malformed rejected, reported, connector continues | T-MAL-01, T-MAL-02, T-FLT-05 | G5 | Simulated |
| SIM-MCK-14 | All mocks ready within 5 minutes | T-MCK-01 (one quick start, not a timing run) | G5 | Simulated |

No load, soak or capacity test is run in this feature.

## Sources used

As `plan.md`.
