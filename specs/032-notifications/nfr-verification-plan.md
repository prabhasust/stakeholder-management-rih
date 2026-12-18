# NFR verification plan (D05) — F-032

**Ready for review.**

| NFR (spec) | Baseline IDs | Target | Method in this feature | Environment | Evidence | Test | Owner | Carried |
|---|---|---|---|---|---|---|---|---|
| NFR-001 | NFR-PERF-08 | in-hub entry and Teams message within 5 minutes of the event | a few single deliveries per kind (6 kinds); the run history's `triggeringEventTime` and `resultReadyTime`, and the row's `raisedOn` and `teamsSentOn`; job runs every 60 s | simulated, `startSystem()`, simulated clock | `test-results/notification-delivery.json` | T-PERF-01, T-REM-05, T-POS-01, T-ESC-01 | tech lead | load and repeated runs: end-to-end pass before F-036 (WVR-PERF-01, A-06) |
| NFR-002 | NFR-SEC-D01 | TLS 1.2 or higher to Teams and its mock | connector and mock refuse lower TLS and plain HTTP | simulated | test log | T-TLS-01, T-MODE-10 | security lead | real endpoint: sandbox (person) |
| NFR-003 | NFR-INT-09; MS-30 | simulated suite passes with no tenant and no external system | whole F-032 suite with network blocked | CI | CI run | T-OFF-01, T-MCK-01 | test lead | — |
| NFR-004 | NFR-ARC-01, NFR-ARC-02; MS-02 | Teams data in Australia | CON-04 refuses to be enabled unless the recorded location is `Australia`; `check_residency.py` | simulated | test and script output | T-MODE-03, T-MODE-11 | architect | OI-03 (catalogue owner) before sandbox |
| NFR-005 | NFR-PERF-10; CF-07 | 50% headroom against Teams' limit | own limiter with a test-only limit holds back extra calls, loses none | simulated | test log | T-MODE-09 | architect | headroom measure: F-036 |
| — | NFR-UX-01, 03, 04 | WCAG 2.1 AA; 4.5:1 (3:1 large and parts); no colour-only | axe on header control and profile section at 1440×900 and 390×844; P21 pictures compared with `design/design-system.md` | simulated, Playwright | axe report, pictures | T-LIST-08, T-PIC-01 | product owner | independent audit: F-036 |
| — | NFR-UX-02 | Edge, Chrome, Teams desktop and mobile | Playwright Chrome and Edge; Teams desktop and mobile by a person | simulated / person | run log | T-LIST-09 | test lead | Teams clients: a person before G5 |
| — | NFR-UX-05 | keyboard only, visible focus | keyboard walk-through | simulated, Playwright | trace | T-LIST-10 | product owner | — |
| — | NFR-INT-03, NFR-AVL-11 | nothing lost or doubled | fault modes, retries, repeat runs | simulated | test log | T-CON-04 to T-CON-12, T-REM-04 | tech lead | — |
| — | NFR-INT-09 / SIM-MCK-14 | all mocks ready within 5 minutes | one start command | simulated | start log | T-MCK-01, T-START-01 | tech lead | — |

## Sources used

As `plan.md` "Sources used".
