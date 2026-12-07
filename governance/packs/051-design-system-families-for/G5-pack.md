# G5 pack — F-051 theme across every screen — prepared by agent for human review

**Needs input.** The build for pr feedback 2 is done. Three things need a person before this can pass: the merge commit,
the two data review records, and a test run once they exist. This is not a pass.

## 1. What you are approving

The working tree of `sdd/F-051` against `chore/sdd-factory-setup` (`0978795`): 426 tracked files, +20,181 / -1,123, plus
untracked new tests, pictures and review files. HEAD is `1ea213a`. **The merge is still open and nothing from this round
is committed** (`git commit` was denied).

| File | SHA-256 (first 12) |
|---|---|
| `specs/051-design-system-families-for/spec.md` | `a5fa1fdd43ec` |
| `specs/051-design-system-families-for/plan.md` | `e9fecf067cea` |
| `specs/051-design-system-families-for/tasks.md` | `6b0ce70e1a24` |
| `specs/051-design-system-families-for/implementation-notes.md` | `ca548b4dbff4` |
| `data/synthetic/seeds/sys-001.json` | `ab9720790a71` |
| `data/synthetic/seeds/sys-001-changes.json` | `ea9cad343665` |

Start with the pictures: `specs/051-design-system-families-for/evidence/after/` and its `side-by-side.md`.

## 2. Summary in five lines

1. The base is merged: F-028's Ask button sits beside "+ Create", and its pane is themed with no change of behaviour or words.
2. T041 to T045 and the pr review fixes are built. All tasks are ticked; T033 stays **deferred**.
3. Three screen faults found in this round are fixed: small source chips, a cut-off Ask pane, and dates split at 1280 px.
4. The pack is 2.11.0. The identity seeds differ from the base only in version and generation or review ids.
5. Everything ran in simulated mode, with synthetic data.

## 3. Trace coverage

- `check_traceability.py` passes: no requirement without a task, no task without a trace id.
- The 45 tasks are over the cap of 40; the coordinator accepted that for this round.
- F-016's interaction screens are not on the base, so they are not themed here.

## 4. Check results (Observed)

No independent E-review was run by the builder (A1 rule 11).

| Check | Data | Result |
|---|---|---|
| Browser suite, full, after the last code change | 2.10.0 | 1,136 passed, 299 skipped, 0 failed |
| Second brand; live-mode refusal | 2.10.0 | 68 passed; 1 passed, 4 skipped |
| `npm test` | 2.10.0 | 807 files passed, 10 failed under load; all passed re-run alone |
| Record doors with `register-counts`; assistant door | 2.10.0 | 10 tests passed |
| `npm run probe` without a plan file | 2.10.0 | `incomplete` for record and assistant doors (covered by the row above) |
| Quick speed checks; bundle size | 2.10.0 | pass; long runs deferred (WVR-PERF-01) |
| `npm test` | **2.11.0** | 722 files passed, **93 failed**: 89 want the review records, 4 are slow under load. Named in the notes |
| Build, lint, type check, contrast | 2.11.0 | pass |
| Residency; Graph scopes; traceability | 2.11.0 | pass (12 processing locations unrecorded) |
| `gitleaks detect` | - | **not run**: not installed |

**The browser suite has not run on 2.11.0**: the system does not start there yet.

Not shown by this evidence: access rules against real services. The mocks are early warning only; see
`specs/051-design-system-families-for/sandbox-handoff.md`.

## 5. Open items

| Item | Owner |
|---|---|
| Commit the open merge (staged files), then this round's work. Leave `test-results/` out | coordinator |
| Write GEN-017 and GEN-009-R7, then re-run `npm test` and `npm run test:e2e` | product owner, then coordinator |
| Re-approve G2 (`spec.md` renumbering) and G4 (`tasks.md`) | coordinator |
| Word FR-064 (Reports and Settings) and note FR-061 (full record read in the panel) | coordinator |
| F-050's "chips share one line" check moved from 1280 to 1440 px, so a long chip pair stacks at 1280. **Confirm** | code owners |
| The second-brand check leaves out the style guide's preview. **Confirm or ask for a change** | code owners |
| Some tests were written after the code, and existing tests were changed (listed in the notes) | code owners |
| D14 (OI-F051-04), REG-004 (OI-F051-05) and glossary terms (OI-F051-07) interim defaults | their owners |
| Other `ASSUMPTION:` entries: notes, "Decisions taken by default" | code owners |
| Install `pipeline/proposed/f051-theme-checks.yml` | code owners |

## 6. Changes since last approval

`spec.md`: the coordinator's renumbering and trace rows. `tasks.md`: Phase 3 and ticks. F-006 and F-009 contracts: pack
version. Other plan documents updated by tasks are listed in the notes.

## 7. Agent self-check

- No commit, push, pull request or deploy. No approval written. No new dependency. No real data.
- The staged `governance/approvals` and `governance/packs/028-*` files come from the base merge, not from this agent.
- One `npm run generate --dry-run`, meant only as a permission probe, really ran the generator (on 2.10.0). It was
  regenerated at 2.11.0 afterwards.
- Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Do not approve yet. Approve after the merge is committed, the two records are written, and `npm test` and the browser
suite pass on 2.11.0.

## How to read this change

Follow "How to read this change" in `specs/051-design-system-families-for/implementation-notes.md`: tokens, shared
parts, the shell, the stakeholder list, record pages, Home and its count door, forms and dialogs, the Ask pane, then
`tests/e2e/design-theme-checks.spec.ts`.

## Sources used

| Path | Version or hash (first 12) |
|---|---|
| `specs/051-design-system-families-for/review/pr-feedback-2.md` | as in the working tree |
| The files in section 1 | as listed |
| `governance/baseline/BASELINE-MANIFEST.md` | versions as listed there |
