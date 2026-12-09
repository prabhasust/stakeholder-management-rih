# NFR verification plan (D05) — F-018 Capture

**Ready for review (G3).** How each non-functional requirement this feature touches is verified, by which test, with
which evidence and in which mode. Under **WVR-PERF-01** (owner rule, 7 Dec 2026) this feature runs only quick speed
checks; the full speed and load pass is F-036's. Mock results are early warning; evidence from real services comes from
the sandbox, run by a person (NFR-INT-11).

| NFR | How it is verified | Test | Evidence | Mode |
|---|---|---|---|---|
| NFR-001 (NFR-INT-09) simulated suite with no tenant | Whole capture suite with network off | TS-43 | Vitest run log | Simulated |
| NFR-002 (NFR-ARC-01, NFR-ARC-02) Australia only | Location settings of capture components; `check_residency.py`; processing-location table in `plan.md` | TS-44 | test log, script output | Simulated; hosted location at F-011 |
| NFR-003 / NFR-PERF-02 inbox ≤ 3 s (95%) | 20 loads of the inbox page from the started system | TS-45 | Playwright timings | Simulated quick check; full pass F-036 (WVR-PERF-01) |
| NFR-PERF-07 item within 30 minutes of a meeting's end | IT-07 scenario in simulated time with a 10-minute session tick; the web app's own tick in the browser | TS-12, TS-47 | scenario run report | Simulated with the matching test switch on, signed-in users only (known limit, Q2; OI-05). **Not delivered while matching is not switched on** (DEC-F018-27) |
| NFR-PERF-10 calls within limits | Calls counted per tick: ≤ 20 `listEvents` pages, ≤ 20 re-reads, ≤ 10 attachment attempts | TS-12, TS-33 | mock request logs | Simulated; headroom at F-036 |
| NFR-AVL-10 works with AI off | Assistant mock down, AI switched off | TS-38 | test log | Simulated |
| NFR-AVL-11 none lost; support alerted | Documents down then back, a long outage included; retries used up; label not applied; more files than one change set holds; two named exceptions (FR-024) | TS-33, TS-37, TS-49 | test log; `flow.failed` events with no content | Simulated |
| NFR-INT-03 no loss or doubling | Duplicate and throttle modes; overlapping runs; idempotent saves and confirms | TS-04, TS-06, TS-17, TS-30, TS-37 | test logs | Simulated |
| NFR-SEC-A07 delegated, own mailbox and calendar | `/me` paths with the caller's token; no read without a session request; no service identity towards Outlook | TS-05, TS-10, TS-12 | mock request logs | Simulated; real token path in the sandbox (person) |
| NFR-PRV-03 opt-in, own account, stop at once | Not switched on as shipped; default off; opt-out stops reads at once; R1 | TS-11, TS-13, TS-14, TS-48 | calendar mock log shows 0 reads | Simulated |
| NFR-PRV-04 opinion column-secured, reads logged | `noteText` masked; access log per read; fail closed | TS-26, TS-27 | response scans; access log | Simulated |
| NFR-RF-01, NFR-RF-04 ring-fencing test pack | Capture surfaces in the pack, the probe and the canary sweep | TS-03, TS-25 | probe and sweep reports | Simulated (early warning); real store at sandbox |
| NFR-UX-01, NFR-UX-05, NFR-UX-09 accessibility | Keyboard, focus, colour not the only signal, axe | TS-40 | Playwright + axe report | Simulated; independent audit at F-036 |
| NFR-UX-02 Teams desktop, mobile, Edge | Real clients | TS-34 (sandbox part) | person's pictures AI-01, TM-01 | Sandbox, by a person (A-04) |
| NFR-UX-04 plain English; NFR-UX-10 error text | Exact words of `capture-screens-ui.md` §3 | TS-37, TS-40 | e2e log | Simulated |
| NFR-UX-06 phone layout | 390×844 bottom bar and quick log | TS-35, TS-41 | pictures | Simulated; real phone in Teams mobile by a person |
| NFR-AI-08 hidden instructions never acted on | Injection traps in mail and notes | TS-39 | test log | Simulated |

**Not verified here**: NFR-UX-08 (usability with five pilot users, F-036); year-3 load (F-036); NFR-INT-11 evidence from
real services (person-run sandbox and client Test).
