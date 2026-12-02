# Spec changes made while resolving the requirements checklist

**Needs input**: the G2 approval record (`governance/approvals/008-audit-labels-security-monitoring/G2.yaml`) pins `spec.md` by SHA-256 `729baa64…`. Every change below makes that approval stale. A person re-approves `spec.md` at the plan gate, after reading this list. No approval was granted or recorded here.

Rows 1 to 27 name the `quality.md` item that caused the change; rows 28 to 40 (second list, below) come from plan feedback 1, rows 41 to 45 from plan feedback 2, and row 46 from plan feedback 3. Nothing else in `spec.md` was edited. The decision records (the G2 decision tables) were left as written, except where a row says otherwise. The current hash of `spec.md` is `a94371522242` (see the second list).

| # | Location in spec.md | Change | Item(s) |
|---|---|---|---|
| 1 | Header, `Status` | Now reads "Draft for G3 (G2 approved 2026-12-01; approval record …)". | CHK009 |
| 2 | Gate status (last line) | Now records the G2 approval by pointing to `G2.yaml`, and notes that the spec changed after it. | CHK009 |
| 3 | NFR-001 | "Simulated mode only" becomes: build and test runs are simulated; the sandbox run of CON-12's contract tests is made by a person, outside the build (as AGENTS.md states). | CHK001 |
| 4 | FR-004 | Boundary stated: an approval at or after submission plus the requested minutes is too late; the G2 approval note is cited. | CHK002 |
| 5 | US1-15 | Minute 60 added as a too-late approval, alongside minute 61. | CHK002 |
| 6 | Edge Cases, late approval bullet | "after the requested duration has passed" becomes "at or after the end of the requested duration". | CHK002 |
| 7 | FR-003 | The approver's group membership and the approval's arrival time are labelled **Proposal** P-10, because SIM 5.3 names neither. | CHK007 |
| 8 | FR-028 (privileged access mock) | Same label (P-10) added to the reporting sentence. | CHK007 |
| 9 | Assumptions and proposals table | New rows P-10 (tool reports group and arrival time), P-11 (detail grammar), P-13 (fail closed), P-14 (final states), P-15 (repeated-denial window). | CHK007, CHK010, CHK012, CHK021, CHK022 |
| 10 | FR-007 | "must not also forward … or a dedupe rule is needed" becomes one rule: the tool MUST NOT forward; if it does, a dedupe keyed on the elevation request is required. | CHK008 |
| 11 | FR-025 (CON-14 specification paragraph), US4-15 | Same single rule, for consistency. The D-Q11 decision record (G2 table) keeps its original wording. | CHK008 |
| 12 | FR-002 | A reason is non-empty text after trimming; a whole-number duration from 1 to the maximum. Zero, negative and non-whole values are refused at submission (P-03). No length limit on the reason (superseded by row 41: 500 characters, plan feedback 2). | CHK014, CHK015 |
| 13 | FR-010 | The `detail` grammar: keys, value pattern, 512-character limit, unknown keys refused; values the rules read (P-11; `data-model.md` section 3). | CHK010 |
| 14 | FR-013, admin-restricted-read bullet | `adminRole=ust_support_admin` is set only on a read during an elevation; a read outside one is refused and produces no read event. | CHK011 |
| 15 | FR-013, repeated-denials bullet | Ten minutes counted from the first of five; one alert per window (P-15). | CHK012 |
| 16 | Assumptions table, P-07 row | Added: a request, refusal, approval, approval refused by the hub, lapse, end, early end and failed removal are steps, not elevations. | CHK013 |
| 17 | FR-012 | "including after an outage of 30 minutes" becomes "however long the outage lasts"; 30 minutes is the tested case. | CHK017 |
| 18 | FR-023 | The numbers are stated: 5 000 ms per call; up to three retries from a 500 ms base with jitter; a 30 000 ms stop-calling period. Labelled Proposal R-16 (`research.md`). | CHK016 |
| 19 | US4-8 | Stop-calling rule added as an acceptance step: no call until the 30-second period passes. | CHK016 |
| 20 | FR-031 | Names Microsoft Graph v1.0 (paths to confirm, OD-3, ADR-003); notifications: none assumed (Assumption); the "leaves out" list is in `mock-specifications.md` (SIM-M365-05). | CHK019 |
| 21 | US3-8 (new) | Acceptance for FR-021's AI-exclusion and mock caller check. The hub-screen half is named as belonging to the screen's feature. | CHK020 |
| 22 | Edge Cases (new bullets) | Unset required settings fail closed (P-13); final states and second requests (P-14). | CHK021, CHK022 |
| 23 | FR-008 | Shortening the retention setting never deletes an entry; the post-period disposal is for the D-Q5 feature. The new feature has no ID until replanning. | CHK023 |
| 24 | US4-4 | Real-interface form has the same content and expected result as the seed form (FR-033). | CHK024 |
| 25 | FR-036 | The six fault fixtures are listed in `data/synthetic/answer-key/faults.json` (`research.md`, P-F008-05). | CHK025 |
| 26 | FR-019, FR-027, Integration touchpoints (CON-12 row, Scope coverage SYS-010 row), OI-3 | Base commit `bdacbb6` already lists `general` for SYS-010 and SYS-011 (verified with `git cat-file`). Adding `general` is therefore a merge before implement (plan OD-5), not a new person's edit before G3. The D-OI3 decision row is unchanged. | CHK029 |
| 27 | Scope coverage, CON-12 row | "US3-1 to US3-7" becomes "US3-1 to US3-8" for the new scenario. | CHK020 (consequence) |

## Consequences a reviewer should check

- `requirements.md` notes give the scenario counts as 58 after plan feedback 1 (US1 20, US2 13, US3 8, US4 17). That note is updated.
- The G2 approval record's hash no longer matches `spec.md`. The plan gate must re-approve. The check script will report it as stale until then.
- The Clarifications decision tables are kept as recorded. Where a decision's wording and the spec now differ, the spec text above governs and this list explains why.

## Changes made by plan feedback 1 (2026-12-01)

Plan feedbacks 1, 2 and 3 changed `spec.md` again. Its hash is now `a94371522242808f84447d350745e3eb91255f593dfdbcc2ff4349431341f612` (first 12: `a94371522242`). The G2 record still pins `729baa64…`, so the spec is **re-approved at the plan gate (G3)**, after the person reads rows 1 to 46. Nothing else in `spec.md` was edited.

| # | Location in spec.md | Change | Item(s) |
|---|---|---|---|
| 28 | Header, `Status`; Gate status | Says the spec is a draft for G3 re-approval and that plan feedback 1 was applied. | Feedback |
| 29 | FR-001 and its acceptance | A yes also returns the scopes and sensitivity levels of the role (the union for overlapping elevations); F-009 enforces; this feature tests the value. Acceptance gains US1-19. | CHK004 |
| 30 | FR-002 | Adds: a request refused for a missing or malformed item records nothing, so the access report does not list it; the hub's check returns what the role opens. Acceptance gains US1-19. | Review fix (400 is not recorded) |
| 31 | US1-19 (new) | Scenario for the returned scopes and levels: one elevation, two overlapping (union), none. | CHK004 |
| 32 | FR-003 and its acceptance | The arrival time is the hub's own clock when it reads the approval; the tool's timestamp is evidence only. Adds the **Proposed** read of refused approval attempts (P-16, CR-F008-04). Acceptance gains US1-20. | CHK003, CHK005 |
| 33 | US1-15, FR-004 | US1-15 says the hub reads the late approval at minute 61 by its own clock. FR-004 adds the hub-clock rule and states the longest access once: 2M − 1 minutes from submission. | CHK003, CHK006 |
| 34 | US1-20 (new) | **Proposed** scenario: a refused approval attempt reaches the monitoring mock once as an `access.denied` event for the approver. | CHK005 |
| 35 | FR-008 | Says a request refused for a missing or malformed item records nothing, and that the hub appends each step and works out the outcome without updating an entry. | Review fix; record store design |
| 36 | FR-010, US2-13 (new) | Adds the keys `door` and `requestId`; an `access.denied` event for a refused call carries both or neither (refused otherwise); a refused approval attempt carries `action=approve_elevation` and `refusal` (was `reason`; superseded by row 46). No field is added to SIM 5.2. | F-043 refusal events (P-17) |
| 46 | FR-010, US1-20 | `reason` removed from the detail keys; the refusal code of a refused approval attempt is carried in the new key `refusal`. A detail carrying `reason=` is refused by the event builder and the monitoring mock. | Plan feedback 3 (reason text never leaves the hub) |
| 37 | FR-025, FR-028, Integration touchpoints (CON-14 row) | Name the Proposed list of refused attempts and the tool's timestamp as evidence only. | CHK003, CHK005 |
| 38 | Integration touchpoints (CON-12 row) | "by G3" becomes "before any code that requests the permission (G4)". | CHK028 |
| 39 | Data and classification; Terms used | The directory identifier class `security` and the role list class `general` are recorded as confirmed by the compliance owner on 2026-12-01. The nine terms are recorded as accepted; the glossary edit is an open item before G5. | CHK030, CHK031, CHK032 |
| 40 | Assumptions and proposals; Scope coverage | P-02 owner and due updated; P-10 reworded (groups reported, timestamp is evidence only); new P-16 (refused attempts, Proposed) and P-17 (door and request identifier); coverage ranges now US1-1 to US1-20 and US2-1 to US2-13. | CHK003, CHK005, F-043 |

## Changes made by plan feedback 2 (2026-12-01)

| # | Location in spec.md | Change | Item(s) |
|---|---|---|---|
| 41 | FR-002, US1-3, P-03 | The reason is at most 500 characters after trimming; a longer one is refused, names the item and records nothing. US1-3 gains the 500 accepted and 501 refused case. | D-RSN, CHK034 |
| 42 | FR-003 | First "MUST" now says the privileged access tool logs each refused attempt. The Proposed read says the hub reads with an opaque cursor the tool issues, stores the last one and compares no clock. | Review worth-fixing; D-CUR, CHK033 |
| 43 | US1-5 | The mock logs the refused attempt; that the hub sees it and sends it on is marked Proposed and points to US1-20. | Review worth-fixing |
| 44 | US1-20, P-16 | US1-20 gains the case of an attempt stamped earlier than the last read but recorded after it, still listed and sent once. P-16 names the cursor. | D-CUR, CHK033 |
| 45 | FR-004 | "one request gives at most 2M − 1 minutes of access counted from submission" becomes "access ends no later than 2M − 1 minutes after submission"; the number and the bound are the same, and access itself lasts M minutes. | Review worth-fixing |
| 46 | FR-018 | Both label lists are settings (sensitivity labels: the only Graph route is beta; retention labels: no application route); no record-declaring label on the retention list. | D-OD3-2, D-OD3-6; convergence feedback 1 |
| 47 | FR-019 | Labels are applied and read delegated, on behalf of the signed-in user, with `Files.ReadWrite.All` and `Files.Read.All`; applying a sensitivity label is metered (USD 0.00185 per call, zero in simulated mode, monthly cap setting); the hub never applies a record-declaring retention label. | D-OD3-3, D-OD3-4, D-OD3-5; convergence feedback 1 |
| 48 | FR-036, SC-007, D-PLT, US3-5, A-04 | The audit and labels seed holds the pack's CON-12 access plants (the generation plan's count), not a fixed 20; its two fixtures sit inside the seed under the names every seeded system uses. | D-OD3-7 (decision 7); convergence feedback 1 |
| 49 | Decisions table, touchpoints row | New block "Decisions at the convergence gate" (D-OD3-1 to D-OD3-7); the touchpoints row says the register entries are approved. | Convergence feedback 1 |

**Requirement left Proposed until the baseline changes:** the read of refused approval attempts (FR-003 last sentences, US1-20, FR-028, P-16). A person changes the baseline (CR-F008-04).
