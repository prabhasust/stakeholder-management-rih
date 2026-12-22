<!-- id: D05 | version: 2.0.0 | owner: qa-lead | stage: plan,converge | status: draft -->
# NFR verification plan (D05): F-022

Rules: every NFR has a measurable target and a verification method; "reviewed" is used only where no test is possible,
and names the reviewer. Simulated results are **early warning only** (P18; NFR-INT-11); where an NFR needs the real
store or the real assistant, the row has a sandbox step run by a person after DEC-F022-05. Under WVR-001 the product
owner holds the architect, tech lead, security lead and compliance owner roles until 2027-03-31.

| NFR ID | Target (from NFR spec) | How verified (test / review / tool) | Environment | When (task / gate) | Evidence location | Owner |
|---|---|---|---|---|---|---|
| NFR-001 (NFR-PERF-02, -03) | 95% page loads ≤ 3 s; 95% searches ≤ 5 s | T-SPEED-01 (a few timed loads of each new page and each search, on the named worst cases), T-SPEED-03 (a planted delay makes it fail), T-SPEED-04 (0 font requests), under WVR-PERF-01 (`governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md`, approved 9 Dec 2026) | simulated, Local pack | Implement task for the speed tests; results in the G5 pack | G5 pack; Playwright timings | Tech lead |
| NFR-PERF-01, -09 | 200 concurrent users; repeated-load targets | **Deferred by WVR-PERF-01**: the one end-to-end performance pass over every screen and door of the finished app | test environment or quiet machine | **F-036 G4 or 31 Mar 2027, whichever is first** | F-036 plan and pack | Product owner (owner of the waiver) |
| NFR-PERF-10 | Flows and integrations stay within platform request limits with 50% headroom at peak | T-SPEED-02 (store requests per door within the budgets below, counted in the records mock's request log, access-log write included; a budget one lower is shown exceeded). Peak total below, **[Confirm]** | simulated for the count; sandbox for the platform's limit | Count: implement task; platform limit: sandbox after DEC-F022-05, then the F-036 pass | G5 pack; request usage report in sandbox | Tech lead; architect for the limit |
| NFR-002 (NFR-UX-01, 04, 05, 06, 09) | WCAG 2.1 AA, keyboard, never colour alone, responsive, plain English | T-A11Y-01 and T-KBD-01 over the four screens **and** `IssueForm`, `LinkDialog`, `VersionEditor`, `DecisionDialog`, the blocked message with its discard offer and the changed person and organisation section (registered in `tests/e2e/design-screens.ts`); T-WORDS-01 | simulated | G5 | axe report | Tech lead |
| NFR-UX-04, -09, **-10** | Reading level; colour never alone; every error says what happened and what to do next | **Review, not a test**: a named content and design review of the screen words (UI-05 and the field hints), the status icon-and-word pairs and every error message, by the product owner (reads the words; checks each error names what happened and what to do) | simulated screens | G5 (DEC-F022-08 wording is also confirmed there) | review note in the G5 pack | Product owner |
| NFR-003 (NFR-SEC-D06) | Tamper test by each role | T-TAMPER-01 (9 roles + listed identities, every route, connector direct) | simulated (early warning); **sandbox, by a person, after DEC-F022-05** | G5; sandbox before any live use | test report; sandbox record | Security lead |
| NFR-004 (NFR-SEC-D07, NFR-INT-09 to -11) | Synthetic only; no tenant; mocks not proof | T-OFF-01, T-PACK-03; mock results labelled early warning | simulated | G5 | suite run | Tech lead |
| NFR-RF-01 | Ring fence on every surface | T-FENCE-01, T-FENCE-02, T-DRF-04, T-DRF-08, T-REL-01, T-RET-01, T-ASK-01, T-ASK-02 | simulated (early warning); **sandbox on real services (GTE-INT-06), by a person, after DEC-F022-05**; the real assistant check of CR-F022-12 | G5; sandbox; re-run at release F-036 | ring-fencing pack; sandbox record | Security lead; compliance owner |
| NFR-SEC-A03 | Separation of duties | T-APR-03, T-CON-03 (mock parity) | simulated (early warning); **sandbox, by a person, for `own_draft` in the real store's action (RS-22)** | G5; sandbox | test report; sandbox record | Security lead |
| NFR-DAT-01, -06, -08, -10 | Audit; validation; review period setting; keyword search | T-AUDIT-01, **T-AUDIT-02 (the audit of the two new tables and of refused direct writes)**, T-ISS-01, T-APR-05 (both setting values), T-ISS-04, T-LIB-02 | simulated; **sandbox for the real store's record of refused direct writes** | G5; sandbox, a condition of lifting the refusal (`contracts/record-store-delta.md` §4) | test report | Tech lead; security lead |
| NFR-DAT-01 (retention), NFR-CAP-01 | Seven-year audit; capacity | Not tested here | — | Dataverse solution feature (DEC-F005-02) and F-008 | `cost-model.md` open questions | Cost owner; tech lead |
| NFR-AI-04, -08 | AI answers use only permitted sources; injection resisted | T-ASK-01 (injection trap AQ-F022-08), T-CONF-04; **sandbox check of the real assistant, by a person** | simulated; sandbox | G5; sandbox after CR-F022-12 is applied | test report; sandbox record | Architect; product owner |

## Store-call budgets per door (WVR-PERF-01 keeps these inside the feature)

**Proposal**; upper bounds on store requests carrying one request id, **counting the access-log write** (a read of a
restricted or ring-fenced record, and every write, make one) and counting each of the three actions as one request
(the action writes its own entry inside the call). The first measurement may lower a number, never raise it without
the tech lead's decision. T-SPEED-02 counts them in the records mock's request log.

| Door (operation) | Store requests, worst case | What they are |
|---|---|---|
| `listIssues` | 3 unfiltered; **26** with a viewer-dependent filter (OI-F045-LISTISSUES, product owner 22 Dec 2026, raised to the count measured with F-030's and F-045's records together; 23 on 20 Dec 2026, the count measured with F-045's records alone; OI-BUDGETS-LISTISSUES, product owner 19 Dec 2026, raised to the count measured with F-031's and then F-030's records; 20 after F-031; was 19 by DEC-F022-BUDGETS, and 9 before) | issue page 1 + links 1 (role filter) + log 1; at year-3 volume (400 issues) the filter reads at most 4 store pages: 4 + 4 + 1 |
| `searchIssues` | 4 | search 1 + links 1 + people 1 + log 1 |
| `prefillIssueFromInteraction` | **7** (DEC-F022-BUDGETS; was 5) | interaction 1, links 1, people 1, organisations 1, log 1 |
| `getIssue` | **13** (DEC-F022-BUDGETS; was 9) | issue, links, people, organisations, relation rows, interactions, positions, approved versions, log |
| `listPositions` | 3 unfiltered; **9** with a viewer-dependent filter | positions page 1 + open versions 1 + log 1; filtered: 4 pages × 2 + 1 |
| `searchPositions` | **6** (DEC-F022-BUDGETS; was 4) | position search 1 + version search 1 + open versions 1 + log 1 |
| `getPosition` | 6 | position, versions, links, people, issue (5, as the plan) + log |
| `listEligibleApprovers` | 4 | position 1, hub users 1, confirmed membership 1, log 1 |
| `createIssue` | **12** (DEC-F022-BUDGETS; was 6) (at most 8 links, one change set); **16** at the 100-link limit | link targets by `whereIn` ≤ 3 + change sets (1; at most 11) + log 2 |
| `updateIssue`, `linkToIssue` | `updateIssue` **17** (DEC-F022-BUDGETS-2; was 5), `linkToIssue` 5; 7 when the target is a position with an open version | issue, target, write, log 2 (+ position, versions) |
| `createPosition` | **12** (DEC-F022-BUDGETS; was 4) | issue 1, change set 1, log 2 |
| `updatePosition`, `linkPersonToPosition`, `changePositionOwner` | `updatePosition` **11** (DEC-F022-BUDGETS-2; was 6), the others 6 | position, versions or the state check, write, log 2 |
| `createPositionVersion`, `updatePositionVersion` | `createPositionVersion` **12**, `updatePositionVersion` **10** (DEC-F022-BUDGETS-2; both were 5) | position, versions, write, log 2 |
| `namePositionApprover` | **6** (DEC-F022-BUDGETS-2; was 5) | position, versions, eligibility 2, the action |
| `retirePosition` | **6** (DEC-F022-BUDGETS-2; was 4) | position, versions, the action, log on a failure |
| `submitPositionVersion`, `approvePositionVersion`, `returnPositionVersion`, `returnPositionVersionToDraft`, `discardPositionVersion` | `submitPositionVersion` **9** and `approvePositionVersion` **9**, `returnPositionVersion` **7** (OI-F032-BUDGETS, product owner ruling 19 Dec 2026, "Raise to measured, both"; each was 6; the ceilings, any later rise fails); `returnPositionVersionToDraft` and `discardPositionVersion` 6 each | position, version, eligibility 1 to 2, the action, backend log on a failure |
| `discardOpenDraftUnseen` | **11** (DEC-F022-BUDGETS-3; was 4; the ceiling, any later rise fails) | position, the state check, the action, log on a failure |

**F-014's budgets still hold** (CR-F022-05): person page ≤ 8, organisation page ≤ 16, list ≤ 24. The two new fields
are columns of the issue rows the page's linked-record read already fetches, so the change adds no request, and the
access-log entry of a restricted read is one per request as before (**Inferred**; T-SPEED-02 re-counts all three after
CR-F022-05 and fails on any more).

## Request total at peak (IA-11; NFR-PERF-10): **[Confirm]**

**Inferred** from the budgets, not measured: if all 200 users (NFR-PERF-01) opened the heaviest read page in the same
moment, F-022 would cause 200 × 9 = **1,800 store requests**, each made as the signed-in user. That is a ceiling of
the burst, not a rate. **[Confirm]** against the platform's request limits with 50% headroom (the limit value is not in
the baseline and is not guessed here): a person reads the platform limit and the request usage report in sandbox after
DEC-F022-05; the end-to-end pass at F-036 (WVR-PERF-01) measures the real rate. Owner: architect.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/D05-nfr-verification-plan.md` | 2.0.0 | not computed |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` (manifest) |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | 9 Dec 2026 | not computed |
| `specs/022-issues-positions-and-message/reviews/E04-nfr-review.md` | plan pass 3 | not computed |
| `specs/014-stakeholder-register-and-organisation/test-strategy.md` (TS-39) | merged F-014 | not computed |
