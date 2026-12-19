# G5 pack: F-045 Policy and consultation watch

**Ready for review**, with three things left to a person: T035, T113 and T117/T118 (below). PR gate round 1 feedback is applied (`specs/045-policy-and-consultation-watch/review/pr-feedback-1.md`; details in `implementation-notes.md`, "PR feedback 1 applied"). The branch stays merged with the base that holds F-031 (pack 2.33.0, GEN-036, GEN-009-R26, record-store contract 1.9.0). No base merge, no renumber.

## What changed
Policy watch list and item screens, suggestions (accept, reject, link, unlink), receipt recording and refresh, the watch read job with failure handling and read health, the approved-source rule, the start path, docs. Read `implementation-notes.md` ("How to read this change", "Security close", "Plan documents updated"). This round: store-request ceilings set to the measured counts (T114), contract views closed by inlining (T115), F-034 settings contract (T116, no change needed), record-store 1.9.0 pins and SPEC lines, three F-031 tests that fail on later features, `reviewRecordId` GEN-009-R26.

## Evidence (Observed, this session, 2026-12-19)
- Files run on their own, never the full `npm test`: 13 files, 363 tests, all passed: store-budgets, record-door-conventions, admin-live-replies, record-store-contract-file, records-mock-description, records-mock-rules, canonical-model, record-store-mapping, f009-pack, data-quality-pack, data-quality-earlier-keys, messaging-seed, generator-access-cases, navigation-catalogue (the last also includes the unit and `policy-watch` copies where both exist). `policy-watch-contract-files` and `policy-watch-canonical-model` also passed.
- `npm run build` passed. `npm run lint` passed ("token-use: 0 findings").
- `npm run type-check` ran with no output and no failure reported, but its exit code was not captured, so it is **not recorded as Observed**.
- Not run, by the feedback: the full `npm test`, `--changed`, browser specs, the smoke set.
- Spectral (DEC-F045-16, H4): **not run**, the owner's. Command: `npx spectral lint specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml --ruleset .spectral.yaml`. gitleaks: not run: coordinator gate suite.

## Store-request ceilings (NFR-PERF-10, FR-006; OI-F045-BUDGETS closed)
The product owner ruled on 19 Dec 2026, verbatim: "Raise to measured, both". Each ceiling is the count measured for that case alone, and a later rise fails. The same numbers are in `plan.md`, `nfr-verification-plan.md`, `test-strategy.md`, the test and the G6 pack.

| Case | Ceiling (measured) | Old budget |
|---|---|---|
| list | 14 | 10 |
| item page, read-only / Q4 viewer | 12 / 12 | 9 / 11 |
| decide: accept / reject / lost race | 32 / 28 / 22 | 13 / 11 / 14 |
| link / unlink / linked-to | 23 / 18 / 4 | 6 / 4 / 3 |
| list of 50 rows (one row 11) | 21 | 10 |
| item page, 50 people and 50 issues | 13 | 9 |

Reviewer notes (full text in `implementation-notes.md`): "50 rows cost the same as one" cannot hold (21 against 11), so it is now two pinned numbers; the item-page case opens an item the earlier cases leave alone, because the count depended on case order (18 in order, 14 alone on the old item); T116 needed no change because F-031's CR-F031-07 already widened `SettingLimits.allowed`.

## Needs a person
- T035 and T117: a clean `npx vitest run --changed main` on an idle machine.
- T113 and T118: Spectral findings (H4), then CR-F045-13.
- H6: re-approve the plan documents listed under "Plan documents updated" (`plan.md`, `nfr-verification-plan.md`, `test-strategy.md`, the BFF contract).

## Human gate
A person reviews this pack and approves or rejects G5. The agent does not approve, merge or mark the gate passed.

## Sources used
| Path | Version | Hash |
|---|---|---|
| specs/045-policy-and-consultation-watch/tasks.md | as in branch | not computed |
| specs/045-policy-and-consultation-watch/implementation-notes.md | as in branch | not computed |
| specs/045-policy-and-consultation-watch/review/pr-feedback-1.md | round 1 | not computed |
| specs/045-policy-and-consultation-watch/review/coordinator-g10-decision.md | 2026-12-18 | not computed |
