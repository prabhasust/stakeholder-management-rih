# Independent review: pr gate

Pass: 2

Blocking findings: 0

Scope and method. This is a later pass. I checked the pass 1 finding, then read what the feedback-1 round changed (`git diff fdfd180~6`: the nav, focus, badge, table and heading CSS and components, `design-polish.spec.ts`, `register-badges.spec.ts`, tokens, tasks, notes, packs). **Observed in this session:** `check_gate.py --gate G4 --feature 050` passes (waiver WVR-001 noted). **Not run by me:** the test suites, e2e, build and lint. Their results below are **Inferred** from `implementation-notes.md` and `review/pr-feedback-1.md`, which record the coordinator's Observed runs and the builder's final two full runs.

## Pass 1 finding
- Open tasks T042 and T045 and no green whole-repository run: **fixed**. Both are ticked in `tasks.md` (lines 415 and 418). The notes record e2e 532 passed, 0 failed, 58 skipped; `npm test` 734 of 734 files, 6,229 tests passed; second-brand 17 passed. Port 3000 was freed. Item 2 of the worth-fixing list says the record-doors explanation holds; the raised-limit profile is only referenced under `tests/` (the notes say a search of `services/`, `scripts/` and `apps/` found nothing). Duplicate G6 pack: **fixed**, only `governance/packs/050-design-system-and-modern/G6-pack.md` remains and `governance/packs/F-050/` holds only the G5 pack.

## Blocking
None.

## Worth fixing
- `apps/web/src/features/register/RegisterBadges.tsx` (the `showSensitivity` line): `&&<span` is missing a space. Cosmetic (RD readability). Fix: run the formatter.
- `implementation-notes.md` (feedback-1 round): the contrast report and bundle budget were **not re-measured** after the three nav tokens were added. I checked the pairs in `token-pairs.ts`: `component.nav.text` is `color.text`, and the hover and current backgrounds are `color.surface.alt`. `color.text` on `color.surface.alt` is already a listed pair (line 33), so I expect 0 failures. This is **Inferred**; a person should run `npm run tokens:contrast` once before release.
- Pr-feedback points 1 and 3 have regression tests that passed before the fix (the notes say so openly). They guard against return but do not prove the original defect. The focus-box fix (`component-tokens.css`) removes the outline on `main[tabindex="-1"]` and its `h1` on script focus only. Those elements are not Tab-reachable and test 3 asserts that a Tab-focused control keeps the ring, so FR-009 holds. A person should look at the heading on a real browser once.
- `tests/e2e/register-badges.spec.ts` (F-014 TS-08) was changed to expect the sensitivity once, in the trust strip. Reason is sound (feedback point 2), and the lock and level name are still asserted. Listed for the G5 reader because it edits a merged feature's test.
- `framework-form.spec.ts:372` timed out once under load and passed on rerun and in the second full run. It is a possible flake, not changed.
- Carried over from pass 1 and unchanged: no `npm run scan` script, gitleaks and Spectral not run; sandbox-only evidence (real-store parity for trust and the card view, access probe against real doors, Teams dark theme in a real tab) is not shown; the assumed defaults (board column rule, chip roles, eight build states, the bare word "network" rule) are labelled and are confirmed by the person approving G5; two BRU items (BRU-12 feed, BRU-14) are carried to F-051 and need the spec owner's confirmation.
- The three new component tokens extend F-050's token list and the contract schema is unchanged by this round. The spec owner should note them at G5, as the notes say.

## Assumed defaults for the approver
| Default | Where | Effect of approving |
|---|---|---|
| Page heading kept as the one `h1`, drawn as a small label above the title row | notes, point 6; F-010 FR-003 and FR-020 | Accepts the F-010 rule over the F-050 title row as `h1` |
| Sensitivity badge removed from record-page chip rows, kept on list cards | notes, point 2 | One sensitivity element per record page |
| `record-doors` runs under the raised test-only rate-limit profile | notes, T041 | Test set-up change to F-013's file |
| Offline suites split into two more wrappers | notes, T041 cause 2 | Person checks F-014 TS-41 evidence still holds |

## Checked and found sound
- Changes of this round match the six items in `review/pr-feedback-1.md` and add nothing outside them. P-01 (button case), P-02 (typeface) and F-051 items were left alone.
- Each of points 2 to 6 has a test in `tests/e2e/design-polish.spec.ts` or `RecordFacts.test.tsx` that asserts an observable (one sensitivity element, computed outline style, underline and width, table background and divider, font sizes and one `h1`). Test 1 checks `scrollWidth <= clientWidth` on every themed screen at 1280, 768 and 320.
- Navigation keeps the bar and bold as non-colour signals; the tint is from tokens; the ring rule is shared. No colour literal added in the CSS read (token-use reported 0 findings).
- No secret, region, real data, Graph scope or connector mode change appears in this round's diff. No human-owned file outside approvals and packs was changed by it; `.github/` untouched. The approvals and packs changes are person-written gate records, which I did not verify.
- `scratch-t041/` and `tmp-f050/` scratch files are removed. A "How to read this change" section is in `implementation-notes.md`.
- Gates before this one: G4 checked and passing; the G3 stale-for-plan-documents case does not arise on the check I ran.
