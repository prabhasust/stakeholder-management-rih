# G5 pack — F-051 theme across every screen — prepared by agent for human review

**Needs input.** The build for pr feedback 3 is done. The two data review records and a test run on them are still
missing. This is not a pass.

**Full suite and browser suite at 2.11.0 run after the owner's records; evidence so far is at 2.10.0.**

## 1. What you are approving

`sdd/F-051` against `chore/sdd-factory-setup` (`0978795`): the coordinator's snapshot `e9d7829` (438 files,
+19,964 / -1,123), plus the notes and this pack as left in the working tree. The builder made no commit.

| File | SHA-256 (first 12) |
|---|---|
| `specs/051-design-system-families-for/spec.md` | `bc2126e91d5f` |
| `specs/051-design-system-families-for/plan.md` | `e9fecf067cea` |
| `specs/051-design-system-families-for/tasks.md` | `6b0ce70e1a24` |
| `specs/051-design-system-families-for/implementation-notes.md` | `dc053dc48eaf` |
| `data/synthetic/seeds/sys-001.json` | `ab9720790a71` |
| `data/synthetic/seeds/sys-001-changes.json` | `ea9cad343665` |

Start with the pictures: `specs/051-design-system-families-for/evidence/after/` and its `side-by-side.md`.

## 2. Summary in five lines

1. At 1280 px the top bar shows the page name in full; the search box gives up width first.
2. A pair of status chips shares one line at 1280 px again, and F-050's check is back at that width.
3. Home has one column while the Ask pane is open below 1600 px.
4. FR-061 and FR-064 are worded as built. All tasks are ticked; T033 stays **deferred**.
5. This round changed three style sheets and three browser specs. Everything ran in simulated mode, with synthetic data.

## 3. Trace coverage

- `check_traceability.py` passes: no requirement without a task, no task without a trace id.
- With `--stage implement` it **fails**: BRU-014, FS-COM-03, FS-COM-05, FS-NOT-01, FS-POS-07, FS-RSK-01 and FS-SOC-01
  show as without tests. `spec.md`'s coverage table puts them out of scope.
- The 45 tasks are over the cap of 40; accepted.
- F-016's interaction screens are not on the base, so they are not themed here.

## 4. Check results (Observed in the round named)

No independent E-review was run by the builder (A1 rule 11).

| Check | Round | Data | Result |
|---|---|---|---|
| Browser suite, full, after the last code change | 3 | 2.10.0 | 1,143 passed, 299 skipped, 0 failed |
| Second brand; live-mode refusal; after pictures | 3 | 2.10.0 | 72 passed; 1 passed, 4 skipped; 66 passed |
| `npm test`, full | 2 | 2.10.0 | 807 files passed, 10 failed under load; all passed re-run alone. **Not run in round 3** |
| `npm test`, full, twice | 3 | 2.11.0 | **failing**: 89 files, then 90 (the extra one passed run again). The 89 want the review records |
| Build, lint, type check, contrast, bundle size | 3 | 2.11.0 | pass |
| Residency; Graph scopes; baseline hashes; traceability (default stage) | 3 | 2.11.0 | pass (12 processing locations unrecorded) |
| `npm run probe` | 2 | 2.10.0 | **`incomplete` for the record and assistant doors** (see below) |
| Quick speed checks | 2 | 2.10.0 | pass; not run in round 3 |
| Secret scan | - | - | **gitleaks not run**: the project has no npm script for it |

**The browser suite has not run on 2.11.0**: the system does not start there yet.

`npm run probe` leaves the record and assistant doors untested without a plan. These 10 tests cover them and passed in
round 2 at 2.10.0 (no server code has changed since):

- `tests/system/access-probe-register.test.ts`: `nfr_rf_01` every register read door refuses every hidden record.
- `tests/system/access-probe-records.test.ts`: four `fr_005` tests (with a plan; without a plan; a backend that does not
  answer; a plan that cannot be read).
- `tests/security/assistant-ring-fence-probe.test.ts`: `us2_s11` Retail users refused every Network question; a planted
  leak fails the run; without a plan the door is not tested; the door's adapter is registered; F-006's pack lists the
  assistant surface.

Not shown by this evidence: access rules against real services. The mocks are early warning only; see
`specs/051-design-system-families-for/sandbox-handoff.md`.

## 5. Open items

| Item | Owner |
|---|---|
| Write GEN-017 and GEN-009-R7, then run `npm test` and `npm run test:e2e` at 2.11.0 | product owner (coordinator drafts) |
| Place WVR-F051-01 and WVR-PERF-01 (owner decision 7 Dec 2026, record pending) | product owner |
| Re-approve G2 (`spec.md`: renumbering, FR-061, FR-064) and G4 (`tasks.md`) | coordinator |
| `tasks.md` still says the detail panel "reads only the fields it shows"; FR-061 now says full record read | coordinator |
| Snapshot `9d80b86` holds temporary 2.10.0 data (made for testing, since restored). Squash it, or take no data from it | coordinator |
| Three marks on one row wrap below 1440 px, and the search words can end in "…" (notes, "Cases that do not fit") | code owners |
| The second-brand check leaves out the style guide's preview (accepted as recorded) | - |
| Some tests were written after the code, and existing tests were changed (listed in the notes) | code owners |
| D14 (OI-F051-04), REG-004 (OI-F051-05) and glossary terms (OI-F051-07) interim defaults | their owners |
| Other `ASSUMPTION:` entries: notes, "Decisions taken by default" | code owners |
| Install `pipeline/proposed/f051-theme-checks.yml` | code owners |

## 6. Changes since last approval

`spec.md`: the coordinator's renumbering and trace rows; FR-061 and FR-064 wording. `tasks.md`: Phase 3 and ticks. F-006
and F-009 contracts: pack version. Other plan documents updated by tasks are listed in the notes.

## 7. Agent self-check

- No commit, push, pull request or deploy by the builder. No approval or review record written. No new dependency. No
  real data.
- For the browser runs the pack was set back to 2.10.0 and then restored; the restored files are identical to `8466606`.
- Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Do not approve yet. Approve after the two records are written and `npm test` and the browser suite pass on 2.11.0.

## How to read this change

Follow "How to read this change" in `specs/051-design-system-families-for/implementation-notes.md`: tokens, shared
parts, the shell, the stakeholder list, record pages, Home and its count door, forms and dialogs, the Ask pane, then
`tests/e2e/design-theme-checks.spec.ts`. For this round read "PR feedback 3 round": three short style rules and their
three browser checks.

## Sources used

| Path | Version or hash (first 12) |
|---|---|
| `specs/051-design-system-families-for/review/pr-feedback-3.md` | `96799ed80798` |
| The files in section 1 | as listed |
| `governance/baseline/BASELINE-MANIFEST.md` | `11ac1faacfb9` |
