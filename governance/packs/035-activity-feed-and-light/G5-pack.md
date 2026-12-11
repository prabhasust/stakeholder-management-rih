<!-- id: F15 | version: 2.0.0 | owner: tech-lead | stage: implement | status: draft -->
# G5 pack — 035-activity-feed-and-light — prepared by agent for human review (PARTIAL)

**Needs input.** Most of the feature is built and tested in simulated mode. Seven tasks are not ticked (section 4) and one
test of an earlier feature fails because of a one-word difference a person has to settle (section 5).

## 1. What changed

- The ten activity doors (five read, five write), the four tables and their rules, the activity entry written with each change in
  F-014, F-016, F-018 and F-021, the pack 2.18.0 cases with their answer key, and the web screens: the feed, "Records you follow",
  a record's Activity tab, Follow, Mention a colleague, the colleague picker and the Noted toggle.
- This run: the navigation item **Activity feed** under My work (CR-F035-05 A and B, DEC-F035-COORD-01). F-010's profile schema and
  shell answer key allow 16 rows, the eight profile fixtures list `feed` for the six business roles, and the page is a registered
  feature page that owns `/feed/following` and `/feed/for/<kind>/<id>`.
- This run: the soft-deleted commitment's change in the pack is an activity row (A57), not a history row, so F-021's commitment page
  keeps its own count (DEC-F035-COORD-02).
- Ticked this run: T025, T036, T043, T053, T054, T057, T062, T070, T077, T081, T082.

## 2. How to read this change

1. Navigation: `packages/navigation-catalogue/navigation-catalogue.ts`, `navigation-icons.ts`, `activity-registrations.tsx` (the
   `registerFeaturePage("feed", …)` line), `Shell.tsx` (the old address workaround is gone), then F-010's two schema files and the fixtures.
2. Pack: `data/synthetic/config/activity-plan.json` (A57 added, H06 removed), then the regenerated files under `data/synthetic/`.
3. Tests whose expected values changed (none weakened): `tests/unit/shell/navigation-catalogue.test.ts`, `allowed-items.test.ts`,
   `environment-profile.test.ts` (15 to 16 rows), `canonical-model.test.ts` (29 to 33 tables), `scripts/list-routes.ts` (a row for `/feed`),
   `tests/integration/activity-pack.test.ts`, `activity-offline.test.ts` (one prefix added), `tests/e2e/activity-screenshots.spec.ts`.
4. Everything else is in `implementation-notes.md` (progress, decisions taken by default, plan documents updated).

## 3. Checks (**Observed** in this session unless marked)

| Check | Result |
|---|---|
| `npm run build`, `npm run lint` (token-use 0 findings), `npm run type-check` | passed |
| `check_residency.py`, `check_graph_scopes.py` | passed (0 problems; 12 unrecorded locations, none F-035's) |
| gitleaks | **not run** (needs an approval) |
| Activity system, integration, contract and unit suites (19 files) | passed |
| `activity-offline.test.ts` (3 offline runs) | passed |
| `npm run test:e2e:activity` plus the smoke specs `shell-navigation`, `shell-frame`, `route-guard` | 62 passed, 0 failed (8 skipped: the picture spec without `ACTIVITY_SHOTS`) |
| Pictures (`npm run test:e2e:shots-activity`) | 12 passed, 1 skipped (no key user has an empty feed) |
| Full `npm test` (once, this round) | 40 of 1189 files failed; after reruns see below |
| Full `npm run test:e2e` | **not run** (the activity and smoke specs above were) |

Full `npm test` after reruns of the failed files: fixed by this run's expected-value changes: `environment-profile`, `canonical-model`,
`design-screen-list`. Passed when rerun alone with a longer timeout (5 s load timeouts, **Observed**): the commitment, register-owners,
relationship, timeline-kind files and `supplied-list-leak` (it hashes `git diff`, which is large now). Failing and **not F-035's
(Inferred)**: `access-mock-parity` (section 5), `f009-pack` (generator names review GEN-009-R13, files say R14), `design-words`
(F-025's HomeBoard wording), `framework-pack-items` (item order), `start-command` (port 3000 already in use here). The integration
files that start the system were rerun last; see `implementation-notes.md`, "Results of run 6".

Gate check: G3 is STALE only for `threat-model.md` (T081), `activity-bff.openapi.yaml` (T001) and `activity-answer-key.schema.json`
(T020/T022), which the approved tasks told the implementer to change. Also changed and listed in the notes: F-010's two schemas, F-005's
contract, F-006's data model, pack-version pins of F-009, F-006 and F-048 contracts. A person re-approves them at the code gate.

## 4. Tasks not ticked

| Task | Why |
|---|---|
| T002 | the baseline `npm test` ran at the end of the work, not before it; its result is above |
| T073, T074 | no picture yet of the empty feed (the key has no such user), the picker with a not-sent colleague, or the author's "Noted by"; differences in `evidence/defects.md` |
| T076 | deferred under WVR-PERF-01 (DEC-F035-COORD-03): the speed spec exists and was not run |
| T083 | `access-mock-parity` fails and gitleaks did not run |
| T084 | final checks are not all green (section 3) |

## 5. Decisions for a person

1. **`access-mock-parity` (F-006) fails on every history row.** F-021's test line 107 allows a hidden field named
   `commitment-history.closureNote`, but the records mock names it `commitmentHistory.closureNote` (F-018's rule in
   `mocks/record-store/columns.ts`). They can never match. **Recommendation:** change that one literal in F-021's test. No pack change can fix it.
2. Restore the six tracked `test-results/*.json` files that Playwright deleted (`git checkout -- test-results`); not part of this change.
3. Re-approve `tasks.md` (ticks only), the stale G3 files above, and F-010's two schemas (15 to 16 rows).
4. The open items of the plan: OI-F035-01, P8, DEC-F035-04's acceptance, the hand-overs (OI-F035-07), the proposed glossary terms (OI-F035-09)
   and the writing-audit check (OI-F035-05) are unchanged by this run.
5. gitleaks and the full browser suite are for a person or a later round.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/035-activity-feed-and-light/tasks.md` | as left by this run | not computed |
| `specs/035-activity-feed-and-light/implementation-notes.md` | as left by this run | not computed |
| `specs/035-activity-feed-and-light/architecture/CR-F035-05-navigation-item-and-privacy-notice.md` | as read | not computed |
