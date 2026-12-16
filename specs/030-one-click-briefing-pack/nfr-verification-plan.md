# NFR verification plan (D05): One-click Briefing Pack (F-030)

**Ready for review (G3).**

| NFR | Target | Method here | Test | Evidence owner | Real evidence |
|---|---|---|---|---|---|
| NFR-001 / NFR-PERF-06 **[Proposed]** | Pack within 2 minutes for 90% of requests; under 5 minutes with review (FS §11) | quick check: each briefing subject timed once at normal mock speed, ≤ 120 s | T-SPEED-01 | Tech lead | 90% measurement in the end-to-end pass before F-036 (owner decision 7 Dec 2026; WVR-PERF-01 draft) |
| NFR-002 / NFR-UX-01 | WCAG 2.1 AA | axe at three widths; keyboard walk-through; screen-reader names | T-AXE-01, T-KBD-01, T-SR-01 | Tech lead | Independent audit F-036 |
| NFR-UX-03, 05, 06, 07, 09, 10 | Plain English, keyboard, responsive, tokens, components, messages | component and browser tests; Year 8 review | T-LAYOUT-01, T-WORDS-01, T-PIC-01 | Product owner (wording) | G5 picture review (P21) |
| NFR-003 / NFR-AI-01 | No AI processing outside Australia | CON-11 refuses sandbox until the SYS-009 location is recorded (F-019 FR-015); simulated only | F-019 T-MODE-03 re-run | Security lead | Location recorded by a person (F-019 OI-02) |
| NFR-004 / NFR-INT-09 | Suite with no tenant or outside system | outside network blocked | T-OFF-01 | Tech lead | — |
| NFR-AI-04, 05 | AI only on records the user may open | candidates and re-check as the user | T-AI-02, T-AI-05, T-FENCE-01 | Security lead | T-HAND-01 (sandbox) |
| NFR-AI-06 | Every AI line labelled and sourced, on screen and in exports | label and citations required | T-AI-01, T-EXP-02 | Tech lead | 100-output sample F-036 |
| NFR-AI-08 | Injection does not change the pack | trap in a source | T-AI-11 | Security lead | T-HAND-02 |
| NFR-AI-10 | Instructions versioned | `instructions/briefing-lines.md` version sent; clause list | T-AI-09, T-AI-12 | Tech lead | — |
| NFR-AI-02 | No non-Microsoft AI vendor | CON-11 is the only AI path (SYS-009); no second vendor | Review of the catalogue and `package.json` at G5 (no new package, plan P15) | Architect | Sandbox |
| NFR-AI-03 | Data not used to train | ids only leave the hub; agent configuration and vendor terms | **[Confirm]** by a person against the Microsoft terms before the first sandbox run | Compliance owner | Sandbox entry |
| NFR-AI-04 (no web search) | The operation uses no tools or web | no tools in the operation (A-30-04); the agent configuration is reviewed | T-HAND-01 (sandbox), configuration review | Security lead | Sandbox entry |
| NFR-AI-07 | Quality question set (60 or more) | Out of scope of this feature per the spec; carried by F-036 | F-036 | Product owner | F-036 |
| NFR-AI-09 | Spend cap with 70% and 90% alerts | F-034; CON-11 cannot leave simulated mode without a cap in force (F-019 A-11) | F-019 T-MODE-03 re-run | Cost owner | F-034 |
| NFR-AI-13 | No AI text kept | log rows hold references; no store | T-REV-03, T-AI-06 | Compliance owner | Seven-year retention carrier F-036 (DEC-F028-07) |
| NFR-AVL-10 | Works when AI is down | each fault mode | T-FLT-01 | Tech lead | — |
| NFR-PRV-03 | Calendar read only on opt-in | switch and opt-in | T-MEET-01, T-MEET-03 | Security lead | — |
| NFR-RF-01, 04 | Ring-fencing on new surfaces | pack and probe | T-FENCE-05 | Security lead | Sandbox ring-fencing run (person) |
| NFR-SEC-L01, D05 | Exports and refusals logged; events reach monitoring | log and SYS-011 mock | T-EXP-04, T-REV-01 | Security lead | — |
| NFR-SEC-D03 | Marking on screen and files | every page | T-EXP-02 | Security lead | T-HAND-05 |
| NFR-ARC-01 | No hub copy of exports | no store or outbound call | T-EXP-06 | Architect | — |
| NFR-PERF-10 / IA-11 | 50% headroom on platform request limits | one assistant call and ≤ about 20 record list calls per pack; the pilot volume is for the cost owner | review | Architect | F-036 |

## Results in this run (T037, 2026-12-16, simulated mode)

Observed = run in the pr-feedback-2 job (`npx vitest run briefing outlook-calendar bundle-size ai-suggestion`: 423 tests, all passing after one stale test was fixed). Rows that cite "the shards" rest on an earlier round's three-shard run (83 failing files of 1,669, none an F-030 test, not run on the base): Inferred for this round. The full suite is the coordinator gate suite. A person adds the real evidence in the last column of the table above.

| NFR | Result in this run | What a person adds (owner, gate) |
|---|---|---|
| NFR-001 / NFR-PERF-06 **[Proposed, not binding]** | `tests/performance/briefing-speed.test.ts` is in the shard runs and none of the three shards failed it (Observed). Times are not recorded in this note: `not run` for the recorded-times part. | 90% measurement (Tech lead, F-036) |
| NFR-002 / NFR-UX-01 | `briefing-a11y.spec.ts` in the browser run: Observed pass (84 passed, 5 skipped across the briefing specs and smoke set) | Independent audit (F-036) |
| NFR-UX-03 to 10 | `briefing-pack.spec.ts`, `briefing-pictures.spec.ts`: Observed pass | G5 picture review (Product owner) |
| NFR-003 / NFR-AI-01 | AI path built on the mocks (T018 to T020); the assistant is the mock, so the Australian location is not shown: `not run` for the real service | Location recorded (F-019 OI-02) |
| NFR-004 / NFR-INT-09 | `briefing-offline.test.ts` not in any failing file of the three shards: Observed | none |
| NFR-AI-02, 03, 04, 05, 06, 07, 08, 09, 10, 13 | Mock side Inferred from `ai-lines.test.ts`, `briefing-ai-lines`, `briefing-ai-faults` and `briefing-ai-log` (Observed pass in this job, `vitest run briefing`); the quality set (07) and spend cap (09) are not built here; real-service evidence `not run` | Sandbox T-HAND-01, 02, 04; Microsoft terms check; F-034; F-036 |
| NFR-AVL-10 | Records-only pack when the assistant is down: `briefing-ai-faults.test.ts` (assistant down, log writer down, a check failing): Observed pass in this job | none |
| NFR-PRV-03 | Meetings door uses the body-free read (CR-F017-BRIEF): `briefing-meetings` security tests check the `$select` holds no body or bodyPreview and that no body text reaches a reply, log line or the access log; zero calendar calls while F-018's switch or the opt-in is off | none (owner ruled, CR-F017-BRIEF) |
| NFR-RF-01, 04 | `briefing-fence`, `briefing-surfaces`, `briefing-answer-key-isolation` in the shards, none failing: Observed. `npm run probe` result `incomplete` (recordDoors not tested without a plan; document, outlook and public-source doors pass) | Sandbox ring-fencing run (person) |
| NFR-SEC-L01, D03, D05 | `briefing-export`, `briefing-seal` tests: none in a failing file: Observed | T-HAND-05 (person) |
| NFR-ARC-01 | `briefing-export` tests as above: Observed | none |
| NFR-SEC-D03, NFR-PERF-10 | review only: `not run` | Architect, F-036 |
| First-load size (NFR-004 guard) | 179,891 bytes gzip against 180,000, mutation failed the guard at 186,552: Observed in the earlier round of this feedback | none |

## Sources used

See `plan.md` "Sources used".
