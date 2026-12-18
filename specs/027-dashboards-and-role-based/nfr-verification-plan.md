# NFR verification plan (D05) — F-027

**Ready for review (G3).** Speed is checked only by quick loads and a planted-delay test in this feature (WVR-PERF-01,
G2 carry-in 5); the 95% measure, 200 users and real-service timing are the end-to-end pass and the sandbox suite.

| NFR | Target | Measured here (simulated) | Test | Measured later / by a person |
|---|---|---|---|---|
| NFR-001 / NFR-PERF-04 | Standard dashboards render within 10 s | Each view opened 3 times as `V4-EXEC-RES` and `V1-NET-ENG-GEN` through the started system; each render ≤ 10 s; a planted-delay run (mock `slow`) makes the check fail | T-PERF-01 (`npm run test:perf:dashboards`) | WVR-PERF-01 end-to-end pass; sandbox with real row-level security (OI-03) |
| NFR-002 / SIM-MCK-14 | Reports mock ready within 5 minutes, no network | Start time of the reports-mock part in `npm run start:local` | T-START-01 | — |
| NFR-003 / NFR-ARC-02 | No report data processed outside Australia | CON-10 refuses sandbox and live unless `CON10_PROCESSING_LOCATION=Australia`; simulated passes `Australia` (loopback) | T-MODE-03; `check_residency.py` | Region recorded by a person (OI-02) |
| NFR-004 / NFR-INT-09 | Simulated suite passes with no tenant and no external system | Feature suites with outbound network blocked | T-OFF-01 | — |
| NFR-INT-10 | Mocks never deployed | Deployment inventory excludes `mocks/reports`; no product import | T-MCK-08 | — |
| NFR-INT-11 | Evidence from real services | Mock results labelled early warning | — | T-SBX-00, T-SBX-01 (IT-18, IT-32) by a person |
| NFR-005 / NFR-UX-01, NFR-UX-03 | WCAG 2.1 AA; contrast 4.5:1 (3:1 large text and parts) | axe on every state; token contrast report covers chart colours on cards | T-UI-02; `npm run tokens:contrast` | Independent audit F-036 |
| NFR-UX-04 | Colour never the only signal | Every bar and month labelled; table twin per chart | T-UI-02 | — |
| NFR-UX-05 | Keyboard, visible focus | Keyboard walk of tabs, filters, figures, drill-through, export menu, personal views | T-UI-02 | — |
| NFR-UX-06 | Responsive FS §9.7 | Pictures at 1440 × 900, 1024 × 768, 390 × 844 | T-UI-02, T-UI-03 | — |
| NFR-UX-07 | One theme for app and reports | Tokens only (lint); Power BI theme file built from tokens and changes with a brand token | T-UI-01 | Theme file applied to a real report by a person |
| NFR-AVL-10 | Hub keeps working; users told | Each fault mode: plain message; other screens work; AI off/down: dashboards work | T-FLT-07, T-AI-01 | — |
| First-load size (F-010 budget) | No growth of the first load | Dashboards page is a lazy chunk | `tests/performance/bundle-size.test.ts` | — |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `specs/027-dashboards-and-role-based/plan.md` | this stage | `d8504a96f8a3` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | approved 9 Dec 2026 | not hashed (human-owned; named from the spec) |
