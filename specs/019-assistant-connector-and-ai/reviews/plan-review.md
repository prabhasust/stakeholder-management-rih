# Independent review: plan gate

Blocking findings: 0

Pass: 3. Reviewed against `governance/prompts/reviews/E02-architecture-plan-review.prompt.md` and `E03-security-threat-review.prompt.md`. This pass follows the later-pass rules in `prompts/independent-review.md`:
- it checks each pass-2 item;
- it checks what the plan-feedback-2 revision changed;
- it raises a new finding only if that finding is blocking.

Reviewer: an independent run, read-only. This review is the only file this run wrote.

**Gate chain (Observed, 2026-12-05, this pass).**
- `check_gate.py --baseline`: PASSED. Waiver WVR-001 is noted.
- `check_gate.py --gate G2`: **STALE**, because `spec.md` changed after approval. This is expected at the plan stage. The person re-approves `spec.md` at this gate.
- G3 was not checked, because it is the gate under review.

**What changed in `spec.md` since G2 (first item).** `checklists/spec-changes.md` now has 13 rows:
- Rows 1 to 10 are as reported in pass 2 (the G2 note and **Decision PF1**).
- Rows 11 to 13 are new and come from **Decision PF2** (`review/plan-feedback-2.md`):
  - **OI-02** (`spec.md` line 544): sandbox now also needs a confirmation that data movement across regions is off (MS-27), recorded with who confirmed it.
  - **New OI-11** (line 553): a proposed roadmap line for F-028 carrying the assistant safety duties that F-019 cannot build.
  - Status line, Labels line, Clarifications (lines 67 and 68) and the Sources row.

I read each of these places. No requirement, scenario or success criterion changes. OI-02 is stricter. OI-11 is a **Proposal** for a person and adds no F-019 scope.

## Blocking

None.

## Worth fixing

- **Vendor contract error bodies will fail the shared lint at G5.**
  - Where: `contracts/assistant-copilot-studio.openapi.yaml` `components.responses.Error` and `Throttled` (lines 227–240), which use `application/json`.
  - `.spectral.yaml` rule `srih-errors-use-problem-details` (API-06, severity error) requires `application/problem+json` on every 4xx and 5xx response under `paths`. A lint error blocks the pull request (API-12).
  - The vendor shape cannot change. F-008's mock contracts use the same pattern (`audit-labels-mock.openapi.yaml` line 20).
  - Nobody has decided how vendor-copy contracts pass this rule. Neither E12 nor DEC-F019-11 mentions it.
  - Fix: add it to DEC-F019-11 so the tech lead, who runs the lint by G5, decides on a ruleset override for `x-copies-interface` files or a recorded exception. `.spectral.yaml` is human-owned.
- **Contract lint and parse are still not run (GTE-ARCH-03).** This is unchanged from pass 2.
  - Where: `plan.md` P5; DEC-F019-11.
  - P5 is honestly marked NOT RUN, and the first implement task parses all four files.
  - Running a parser was not permitted in this session either. I read all four files by eye after the 1.1.0 changes and found no syntax error. I specifically checked:
    - the flow-mapping descriptions in the vendor contract (lines 163, 198, 210 and 211): they are quoted, or contain no comma or `: `;
    - the `RetryAfter` `oneOf`;
    - the BFF `AnswerSource` `allOf`.
- **Small text slips.** None changes what gets built.
  - Vendor contract `Throttled` description (line 235) still says "Retry-After in seconds", but the header it refers to (lines 154–163) now also accepts an HTTP date. Fix: "Retry-After in seconds or as an HTTP date".
  - `assistant-seed.schema.json` description (line 5) cites "plan feedback 2 item 8" for `x-data-class`. That is PF2 item 1 (E12 W8), not item 8. Fix: correct the citation.

## Earlier findings: fixed or not fixed

| # | Pass-2 item | Status | Evidence (Observed) |
|---|---|---|---|
| 1 | E09 and E12 not run | **Fixed** | Both reports exist under `governance/packs/019-assistant-connector-and-ai/reviews/`, and their hashes match G3-pack §1. Every finding is decided by PF2 items 1 to 19, and `plan.md` lines 45–71 map each item to where it was applied. P8 (line 123) records the E09 result |
| 2 | Contract lint and parse not run | Not fixed (named gap, DEC-F019-11) | See "Worth fixing" |
| noted | SCK lead-in "first failure withholds" could miss a later `denied` | **Fixed** | `data-model.md` §10.1 line 124: every source is checked, with no stop. T-SCK-04 (`test-strategy.md` line 22) puts an unapproved source **before** a refused one |

## What the plan-feedback-2 fixes changed, checked for breakage

- **B1, data classes (API-09).**
  - Every scalar property in both OpenAPI files and both JSON schemas carries `x-data-class` with a value allowed by `.spectral.yaml`. The Spectral rule checks only string, number, integer and boolean properties, so array and object containers without a class are fine.
  - The classes follow PF2 item 1:
    - restricted: `activity.text`, `answerText`, `question`, citation `name` and `url`, and `title` and `link`;
    - general-personal: `approvedBy`, `approverName`, `responsiblePersonId` and `permittedViewers`.
  - DEC-F019-16 classes the vendor error `message` and the seed's opaque `records` as `restricted`. This is the most restrictive option, so the control is not weakened.
- **B2, retry rule (IA-09).**
  - I checked the claim against F-002. `connectors/shared/retry.ts:82-83` passes `isEligible` only the category, so a check on the category alone cannot tell 404 or 500 apart from 502 to 504.
  - The design is sound: the operation throws only the retryable failures and returns the others as a result (`assistant-port.md` line 40). F-002 is used unchanged, as P3 requires.
  - The design is consistent across the connector specification §6 (line 52), research R-05 and the vendor contract `responses.Error`.
  - T-FLT-09 asserts the call counts: 1 call for 404, 500, 400 and connection refused; 2 calls for 502, 503, 504 and a time-out.
  - The mock's `down` mode is 503 (`mock-specification.md` line 30), so "after the retry" in T-FLT-05 is still correct.
- **Breaker set (W3).** T-FLT-08 proves the breaker stays closed on `bad_data`, `unauthorised` and `forbidden`, and that a success resets the count.
- **Location passed to the filter (W1).** In simulated mode the filter is given `Australia` because the mock is on loopback (`data-model.md` line 186). This follows F-005's observed precedent. Sandbox still needs `CON11_PROCESSING_LOCATION=Australia` and the new `CON11_CROSS_REGION_MOVEMENT_OFF=true` (line 176). P9 is not weakened.
- **Mock run header (W4).** It comes from a settings-built header map in `index.ts`. In sandbox the factory refuses the setting, so the map is empty (`data-model.md` line 182). Mock tokens still work only on mocks (E03-10).
- **Sign-in sequence S7 (W5).** `architecture.md` lines 2692–2714 agree with threat S-03 and T-OBO-01:
  - the exchanged token is kept in memory only, until `exp` at most;
  - any exchange failure gives `200 ai_unavailable`, never a hub 401 or 403;
  - a missing credential refuses sandbox at start.
- **`no_sources_found` moved to the BFF (W9).** The vendor contract `Activity` description and the BFF `outcome` description (`answer-view.ts`) agree, and the connector only maps the vendor shape. The `citation-mapping.ts` → `mapping.ts` rename (W7) is complete: the old name survives only in `plan.md` line 59, which records the rename.
- **E09 items.**
  - Threat A-08 (platform-side LLM06) has a person-run control: the checklist and T-WRT-03 with Dataverse checked unchanged.
  - D-02 cites T-LOG-03.
  - "Answer text drawn from uncited content" is now listed as unprovable in simulation (connector specification §10, line 96) and is a sandbox criterion (line 110).
  - T-INJ-01 covers every trap plant and adds a question-text injection case with exact call, event and entry counts.
  - `answerText` states the plain-text rule.
  - Boundary coverage (`threat-model.md` line 73) now includes A-08 under B2.
- **Pack hashes.** All 31 SHA-256 values in G3-pack §1 match the working tree (Observed, `shasum -a 256`). The latest fixes are not yet committed; the driver's next snapshot will capture them.
- **Human-owned files.** Neither the uncommitted changes nor snapshot `deb2db7` touch a human-owned file. The E09 and E12 reports under `governance/packs/` are the coordinator's inputs, and they are not on the human-owned list.

## Checked and found sound

The pass-1 and pass-2 "sound" items (E02-1 to E02-11; E03-1 to E03-10) still hold. I re-checked the places PF2 touched:
- **E02-1.** FR-009 → T-FLT-08 to T-FLT-11. FR-014, FR-015 and FR-023 → T-SBX-00 (by a person). FR-021 → T-WRT-03.
- **E02-7.** CON-11 has a connector specification and a mock. Retry and breaker sets now match IA-09 and IA-10.
- **E02-9 and E03-4.** Processing location: the sandbox block needs both the location and the cross-region confirmation, each recorded with who set it (`data-model.md` lines 188–195).
- **E02-10.** No new package. `x-data-class` is registered as an annotation keyword, not by turning strict mode off (DEC-F019-11).
- **E03-1.** Every trust boundary is covered, including A-08.
- **E03-5.** OWASP LLM01, LLM05 and LLM06 are covered on both the hub side and the platform side.
- **E03-7.** No new service identity. The confidential-client credential is used only for the on-behalf-of exchange in sandbox.

### Assumed defaults and decisions the approver confirms by approving G3

| Item | Default or decision | Note |
|---|---|---|
| DEC-F019-01 | Pack 2.5.0 → 2.6.0; all 25 seeds re-derived | A-04 |
| DEC-F019-02 | Four fixed test users (A-13) | — |
| DEC-F019-03 | ACCESS-019: user 1 sees it, user 3 does not; also routed to SYS-004 | A-08 |
| DEC-F019-05 | A source not found as the user = `denied` + alert. An archived record the user can still open = `withheld_unapproved_source` | **Decided** by PF1; the security lead confirms before G5 (E09-08 noted) |
| DEC-F019-06 | Attempt 20 s (8 s in tests); budget 28 s; 1 retry, **only** for a time-out, 429, 502, 503 and 504; breaker 5 / 30 s counting `timeout`, `unavailable` and `throttled`; question ≤ 2,000 characters; ≤ 50 sources | Retry and breaker sets decided by PF2 |
| DEC-F019-07 | Field modes only for A-06's seven `capture-item` fields | Assumption, most restrictive |
| DEC-F019-08 | Mock on loopback port 3445 | — |
| DEC-F019-09 | Document link uses F-024's route shape as a working value | — |
| DEC-F019-12 | Answers composed by template; six-week answer computed | — |
| DEC-F019-13 | No AI query entry for the BFF's own pre-question 401, 403 or 429 | **Decided** (PF1) |
| DEC-F019-14 | 40 tasks or fewer; no task edits `spec.md` after G3 | **Decided** (PF1) |
| DEC-F019-15 | Connection refused or reset is not retried | Assumption, most restrictive (PF2) |
| DEC-F019-16 | Vendor error `message` and the seed's `records` classed `restricted` | Assumption, most restrictive (PF2) |
| OI-11 | Proposed roadmap line for F-028's safety duties | Proposal; product owner, next replanning |
| P-01, P-02 | No text in the mock status view; 90% within 30 s, measured over the seeded set | — |
| ADR-F019-03 | IA-07 deviation (synchronous, no queue) | For the architect |

Verdicts:
- E02: Ready for human decision.
- E03: Ready for human decision. Before any sandbox run, these must close: DEC-F019-04 (permission), OI-02 (location and cross-region data movement off), OI-05 (spend cap), T-OBO-01 and T-SBX-00.
