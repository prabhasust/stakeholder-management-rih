# NFR verification plan (D05): Outlook Mail and Calendar Connectors (F-017)

**Ready for review (G3).**

| NFR (feature) | Baseline | Target | How verified | When | Evidence | Status |
|---|---|---|---|---|---|---|
| NFR-001 | NFR-SEC-D01 | TLS 1.2 or higher, connector to Outlook or mocks | T-TLS-01 (TLS 1.1 and plain HTTP refused) | Every build | Test run | Planned |
| NFR-002 | NFR-PERF-10, NFR-INT-11, CF-07 | Own limiter; 50% headroom at peak | T-RATE-01 with a test-only limit; headroom measured at F-036 (Q8; OI-07) | Build; F-036 | Test run; F-036 report | **Partial**: headroom not measured here |
| NFR-003 | NFR-INT-09 | Suite passes with no tenant and no external system | T-OFF-01; T-MCK-01 | Every build | Test run | Planned |
| NFR-004 | NFR-ARC-01, NFR-ARC-02 | Target location Australia before enabling outside simulated mode | T-LOC-01; `check_residency.py` | Every build; before sandbox | Test run; script output | **Condition**: OI-03 (location not recorded) |
| (SIM-MCK-14) | SIM-MCK-14 | All mocks ready within 5 minutes | T-MCK-01 measures the ready line | Every build | `local-start: ready-in-seconds=<n>` | Planned |
| (FR-014) | SIM-CON-02 | Attempt limit shorter than the 10 s slow mode | 8,000 ms; T-FLT-02 | Every build | Test run | Planned |
| (NFR-PERF, end to end) | FS-CAP-03 30 minutes | Not F-017's | F-018 | F-018 | — | Out of scope |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `fe2a8e593cfb` |
