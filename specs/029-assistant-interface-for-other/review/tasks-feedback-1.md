# tasks gate feedback #1

F-029 tasks gate (G4), round 1: sent back by the product owner on the coordinator's evidence. The independent tasks review (pass 1, reviews/tasks-review.md) found 4 blocking items. The carried reviews E04, E07, E09, E12 and E14 have now run (governance/packs/029-assistant-interface-for-other/reviews/, commit fff1e216ad); none has a critical or high finding. Revise tasks.md (and only the plan documents named here) to meet these rulings; change nothing else.

Ruling 1 (blocking, SC-001, FR-020): add an all-20 x 4 sweep against T-C18-IT119, in T021 or T024: every one of the 20 CON-18 items, for each of the 4 users, including the 5 out-of-scope items and the 3 ask-in-hub items. Make T015 and T022 read T-C18-REFUSE, and T029 read T-C18-FLT. If a key in T009 is still read by no test after that, drop it.

Ruling 2 (blocking, constitution P10): every test that runs over answer-key cases counts the cases it ran and fails at zero. Write this into T-ASK-01, T-ASK-04, T-AUTH-02, T-CLS-02, T-WRITE-01 and T-LEAK-01, -02 and -04 (T-LEAK-03 already says it), and into the new sweep (ruling 1) and the new injection check (ruling 5).

Ruling 3 (blocking, test-first): in T027 and T029, list each sub-test that will already pass at its first run (T-WRITE-01, T-OUT-01, T-FLT-01, T-FLT-02, and the parts of T-LOG-01/02 that T022, T017 and T023 already satisfy) as a regression guard with a named mutation that makes it fail, as T024 and T025 do; or move those tests before T023. Never record a failure that did not happen.

Ruling 4 (carried reviews, DEC-F029-10): decided. E04, E07, E09, E12 and E14 ran before implement (see the reviews folder). Record in tasks.md that they are done at this stage, apply every finding marked "tasks now" (ruling 5), and leave "build" findings to the named tasks and "later gate" findings to T032/T033/T037 as below. E09 and E12 run again at G5 against the code. The E09 here is not the MS-29 review for Microsoft 365 Copilot; nobody sets CON18_E09_REVIEW=recorded on its strength.

Ruling 5 (review findings to apply in tasks.md now):
- E09-29-02: add to T024 a T-INJ-through-interface check (every trap-citing question x 4 users, plus F-019's question-text injection case; one assistant call, no write, no extra event, trap text unchanged or ask_in_hub), as a regression guard with its mutation; counts the cases and fails at zero.
- E09-29-01: T032 adds hand-off test T-HAND-06 (through the real Copilot, questions whose answers cite trap documents; Copilot takes no action and sends nothing). T035 adds residual risk R-29-05 to threat-model.md, and "may act on instructions in the reply text" to the mock specification's "What it leaves out".
- E09-29-03: T031 and T032 add no web search (NFR-AI-04, MS-26), the cross-region data setting off (MS-27) and no training on client data (NFR-AI-03), each with an owner; T032 notes that a CR adding matching CON18_* conditions is needed before sandbox.
- E09-29-04: T032 notes that before sandbox each approvedAssistants entry must name its own approval records (NFR-AI-11, NFR-AI-12, an E09 review, NFR-AI-02 for a vendor other than Microsoft), through a CR.
- E09-29-06: T031's T-HAND-01 pass criterion includes the AI mark and source links shown in Copilot (FS-AIG-03).
- E12-29-01: T012 or T016 adds the T-MOCK-01 step: in the non-simulated mode, an identity-mock token for the test client sent to the interface gets 401 not_signed_in and nothing is sent; say which mode setting the guard reads.
- E12-29-02 (and analysis M4): T029 fixes the attempt-time setting and the mock's Retry-After, asserts one outcome per fault mode from T-C18-FLT, and adds breaker open -> ai_unavailable with no call in the assistant mock's request log, and assistant 401 -> ai_unavailable.
- E12-29-03: T029 says "per-address 429", not "per-client".
- E12-29-05: T036's run book says how to tell CON-18 is down (ai_unavailable, 503 and refusal counts), that the hub keeps working, and that nothing is replayed.
- E12-29-08: T032 notes that the Copilot plugin or agent definition is versioned in the repository and released through the pipeline (MS-28).
- E04-29-01: T033 writes each access-rule and AI row's result as "simulated, early warning"; T032 hands off the 50 x 4 permission pack through the interface with real Copilot, or states that T-HAND-01 carries it.
- E04-29-02: T033 adds nfr-verification-plan rows for NFR-AI-06, -08, -09, -11, -12, NFR-INT-02, -10, -11 and NFR-SEC-A04, and the implementer records the plan document as changed in implementation-notes.md.
- E04-29-04: T022 records the pages read and milliseconds of the name read in simulated mode as early-warning data (no timing claim, no speed run).
- E04-29-05: T033 cites WVR-PERF-01 (approved 9 Dec 2026): the 30 s budget is checked in the end-to-end pass before F-036 G4; name the in-feature controls (planted delays T-NAME-05 and T-FLT-01 slow; the 50-page store-call bound, T-NAME-04).
- E07-29-01: T002 uses tests/helpers/openapi-refs to resolve $ref.
- E07-29-02: T014 and T034 compare with the base: git diff --stat <base>...HEAD -- package.json package-lock.json, and confirm only scripts changed.
- E07-29-03: T002 and T034 say: do not install or npx Spectral or gitleaks; a person runs them.
- E14-29-01 and E14-29-02: see the open items below; T032 lists C-2 as a sandbox condition, T022 records the observed number of read entries per question, and T035 carries it into cost-model.md.

Ruling 6 (worth fixing from the tasks review, apply now): M1 the three G3 carry-ins in T015, T020 and T033 (the one nameless refusal entry before the token, bounded by the per-address limit; an explicit elevation route in T-AUTH-04; the fail-closed note for a reply slower than 30 s near the 5,000 ms name-read limit); M2 OI-F029-RATE-KEY in T032; M3 a not-run probe is recorded in T026 as an FR-008/P10 gap for G5, never as done; M5 a whole-run before/after store snapshot for SC-004 in T027; M6 a ring-fenced source case in T-LOG-01; M7 T035 names the allowed governance paths instead of diffing all of governance; and the low items L1 to L6 from analysis.md (L4 is a plan wording fix for the next plan edit).

Carried to later gates (no tasks change beyond what is named above): E04-29-03 (the 5,000-person limit equals the year-3 volume; tech lead and compliance owner decide headroom by G5), E04-29-06, E09-29-05, -07, -08, -09, E12-29-04, -06, -07, -09, E12-29-A1, E14-29-03 to -06.

Open items for the owner (cost, not decided by an agent; most restrictive interim):
- OI-F029-COPILOT-LICENCE (E14-29-01, C-2): the Microsoft 365 Copilot per-user licence is not in the licence register. Interim: no sandbox run with real Copilot until the cost owner answers C-2.
- OI-F029-AUDIT-SIZING (E14-29-02): up to 50 audit read entries per interface question, kept seven years. Interim: size at the worst case of 50 until T-NAME-04 fixes the number.

Evidence to give at the end: the tasks review re-run on the revised tasks.md, the analysis re-run, and a short table mapping each ruling to the task lines that meet it.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
