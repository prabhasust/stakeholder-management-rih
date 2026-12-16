# Independent review: pr gate

Pass: 2

Blocking findings: 4

Gate state (Observed): `check_gate.py --feature 022 --gate G4` fails only on G3 STALE for four contract files (`issues-positions-bff.openapi.yaml`, `issues-positions-ui.md`, `message-library-answer-key.schema.json`, `record-store-f022.openapi.yaml`) and G4 STALE for `tasks.md` (ticks, and T086 added earlier). All are expected at this gate; a person re-approves them. `issues-positions-ui.md` changed for CR-F022-RL (wording only, UI-05). Other plan documents changed by the tasks are listed in `implementation-notes.md`. The G0 record and GEN-034 seed record are present (commit 84aee903); I relied on them.

## Earlier findings (pass 1)
| Earlier finding | State |
|---|---|
| 62 of 86 tasks open, no screens | **Fixed in the main.** 81 ticked, 5 open: T003, T068, T073, T074, T085. Doors and screens exist. The remainder are covered by the new findings below. |
| Full test run exits 1; earlier-item tests broken by pack 2.31.0 (T086) | **Not fixed.** T086 is ticked, but I re-ran `tests/integration/accountability-pack.test.ts` and `commitment-pack.test.ts` (Observed): both still fail (148 issues against 138 expected; 13 base records differ incl. `PACK-POS-001…`; 17 commitments differ against 4 allowed). See blocking 1. |
| "How to read this change" missing | **Fixed.** `implementation-notes.md` now has the section and per-round notes (T075 ticked; runbook and release notes written). It is split over several rounds; a single current note for the PR is worth fixing. |
| T003 / RS-20..26 versus RS-38..44 | **Not fixed.** Held for the owner (ruling 7). See blocking 4. |
| Worth fixing items (type-check, scan, `test-results` artefacts) | Type-check now passes (notes, not re-run here). No security scan command; Spectral absent. `test-results/*` run artefacts are still modified or deleted in the tree (see below). |

## Blocking
- `tests/integration/accountability-pack.test.ts:140` and `tests/integration/commitment-pack.test.ts:208`: earlier-feature tests fail because the F-022 pack changes earlier records. T086 was ticked but its named exclusion list was not added to these two files (it covers only the ones it names). Fix: add the named F-022 list (only the items F-022 adds or changes) to both, as F-020 and F-033 did, record it, and re-run each file alone. If a base record really changed, that is a scope decision for a person.
- Browser specs for the feature's own screens are red and undiagnosed (`implementation-notes.md`, browser round and T068 profile): 11 failures in `f022-approval`, `f022-issues`, `f022-record-pages`, `f022-step7` (8 are 60 s click timeouts, plus "approver who wrote the version" and fr_005 finding no element). Nobody has said whether the specs or the screens are wrong; a missing "Issues" tab on the person page would be an app fault against FR-0xx. T085 is open with 18 states having no picture. Approving would accept unverified approval, issue and record-page behaviour (US1, US3). Fix: diagnose each, fix the screen or the spec, and re-run these specs and the smoke set. The ML-101 "priority" wording (fr_004) needs a spec-side change (the fixture is the trap text), not a weakened assertion.
- `tests/system/f022-store-budgets.test.ts`: six doors exceed the budgets in `nfr-verification-plan.md` (listIssues role filter 19/9, getIssue 13/9, createPosition 12/4, createIssue 12/6, searchPositions 6/4, prefillIssueFromInteraction 7/5). NFR-001 / SC-010 are unmet and the decision (cut the read-back, which changes the reply, or restate the budgets) belongs to the tech lead; it is undecided. Fix: the tech lead rules by change request before approval; do not approve with these red unless the ruling is written.
- T003 / DEC-F022-10: approved plan documents say RS-20..RS-26; code and contracts use RS-38..RS-44. Undecided and held for the owner. Fix: the owner rules, and the documents or a change request record the numbers.

## Worth fixing
- T073 and T074 (NFR verification and the threat-by-threat walk) are not done; the full `npm test` and `npm run test:e2e` never ran to a result, and `npm run probe` reports `incomplete`. This is the once-per-feature round that waiver WVR-E2E-01 expects before the G5 pack. A person or a longer run must do it.
- `tests/security/web-direct-call-boundary.test.ts` fails on a dependency-cruiser cycle between `shared/feed/FeedCard.tsx` and `FeedInteractionCard.tsx` (Observed). Neither file is changed by this branch (the only feed change against the base is `feed.css`), so it is probably not F-022's, but it needs an owner.
- Notes say the 18 un-pictured states and the three "decision" items in the T085 table (modal position, form spacing) need the tech lead.
- `test-results/`: tracked artefacts are deleted or modified in the working tree (`contrast-report*.json`, `debug-t016.txt`, `register-*.json`, `themed-performance.json`, `interaction-store-calls.json`) and many untracked result folders exist. These look like run output; do not commit them, or say why.
- Reviewer judgement on tests: the speed spec now waits for the search reply, which strengthens it; the a11y and keyboard edits relax one thing (focus on `body` is allowed after the last control of a native modal). That is justified in the notes (matches `design-register-theme.spec.ts`).
- The "How to read this change" text is spread over three rounds; write one for the PR.
- No scan command in `package.json`; GTE-ARCH-03 (Spectral) unproven.

## Checked and found sound
- Ruling CR-F022-RL: `library-messages.ts` and UI-05 agree and the grade 9 allowance is removed from `tests/unit/f022-reading-level.test.ts`; scores 5.4 per the notes.
- CR-F022-LP: `issue-interaction` is added additively to the local-pack `kind` enum, and nothing else in that schema changed (diff inspected).
- The three ML-202 / ML-203 answer-key entries now say 403, which matches the owner's ruling and the approved rights; the generated JSON and log changed accordingly, and no right, contract or code changed. The hand-written author-discard test follows (403).
- No assertion was removed to get a pass in the round's test edits (diff of `f022-*` specs inspected); budgets were not raised; the reverted store-request cut left no source change.
- 503 outside simulated mode is documented in `sandbox-handoff.md`; no live connector, secret, real data or non-Australian region seen in the changed files (inspection only).
- `tasks.md` changes are ticks and T086 only; human-owned files are not touched beyond the named contracts and the CR-approved schema and wording.
- Build, lint, type-check, validate and reconcile are reported passing in the notes; I did not re-run them (not run). I ran only the three test files named above.
