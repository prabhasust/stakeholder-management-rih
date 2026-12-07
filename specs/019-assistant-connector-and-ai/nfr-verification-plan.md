# NFR verification plan (D05): Assistant Connector and AI Controls (F-019)

**Ready for review (G3).**

| NFR | Target | Method | Where | Evidence type |
|---|---|---|---|---|
| NFR-001 / NFR-PERF-05 **[Proposed]** | 90% of answers within 30 s | 65 seeded questions once each at normal mock speed (P-02); slow-mode `timeout` test | T-PERF-01, T-FLT-01 (simulated) | Observed in CI; real timing in sandbox and F-036 |
| NFR-002 / SIM-MCK-14 | all mocks ready ≤ 5 min, no network | start through `startSystem()` with outbound blocked | T-START-01 | Observed |
| NFR-003 / NFR-AI-01 | no AI processing outside Australia | factory refuses sandbox/live unless location `Australia`; `check_residency.py` | T-MODE-03 | Observed (block); location itself a person's record (OI-02) |
| NFR-004 / NFR-INT-09 | suite passes with no tenant | whole suite offline | T-OFF-01 | Observed |
| NFR-AI-05 | zero leaks across 50 × 4 | permission pack | T-PERM-01 (simulated early warning) | Evidence only from sandbox (person; OI-04, OI-09) |
| NFR-AI-06 | every answer labelled and sourced | contract validation of every reply | T-ASK-01, T-ASK-03 | Observed |
| NFR-AVL-10 | hub works when AI is off or down | record doors called with AI off and mock down | T-CTL-01, T-CTL-07 | Observed |
| NFR-SEC-L01, L03 | AI queries logged; alert on permission test failure | log assertions; SYS-011 alert count | T-LOG-01, T-SCK-01 | Observed |
| NFR-INT-08 | only approved classes sent | mock field log | T-DCF-01 | Observed |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
