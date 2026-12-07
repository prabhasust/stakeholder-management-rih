# G5 pack — F-051 theme across every screen — prepared by agent for human review

**Ready for review**, with the gaps in section 4. This is not a pass.

## 1. What you are approving

The change on branch `sdd/F-051` against its merge base with `main` (`ef4f7804b3a9`): 755 files, +31,927 / -4,177
(includes pictures and generated data). Last snapshot commit `8585043b3231`; three files have later uncommitted changes
(marked *).

| File | SHA-256 (first 12) |
|---|---|
| `specs/051-design-system-families-for/spec.md` | `c85a010e48e4` |
| `specs/051-design-system-families-for/plan.md` | `e9fecf067cea` |
| `specs/051-design-system-families-for/tasks.md` * | `0ee675b65e7b` |
| `specs/051-design-system-families-for/implementation-notes.md` * | `b71eeb35416b` |
| `tests/performance/themed-pages.perf.ts` * | `4e855febf667` |

Start with the pictures: `specs/051-design-system-families-for/evidence/after/` and its `side-by-side.md`.

## 2. Summary in five lines

1. Theme version 2 is on every screen in the screen list, built from shared parts.
2. The stakeholder list has its toolbar, row selection and detail panel; Home, sign-in, record pages, forms and dialogs are re-themed.
3. One new server read: organisation counts by type for Home (`services/bff/src/register/organisation-type-counts.ts`).
4. All tasks are ticked. T033 is ticked as **deferred**: the every-screen speed run was not completed.
5. Everything was run in simulated mode, with synthetic data.

## 3. Trace coverage

- **No task traces to FR-059, FR-060, FR-061, FR-062, FR-064 or FR-065** (spec amendments), and T039 and T040 carry no
  trace id, so `check_traceability.py` fails. Inferred: T039 and T040 built the list behaviour among these. A person
  should confirm the mapping.
- No id in `tasks.md` is missing from `spec.md`.
- Moved-out ids: `review/moved-out.md`; differences from T038's list are in the notes, "Seen and not changed".
- F-016 and F-028 screens are not on the base, so they are not themed here.

## 4. Review results

No independent E-review was run: a builder does not arrange its own review (A1 rule 11). The design review against
design reference §2 was the builder's own: 0 findings open.

Observed in this run:

| Check | Result |
|---|---|
| Build, lint, type check, contrast | pass (re-run after the last edit) |
| `npm test` (before the last speed-test edit) | 792 files passed, **1 failed once** (`register-offline`, an internal-people list test); passed on re-run. Treat as intermittent |
| `npm run test:e2e` | 1,046 passed, 285 skipped, **1 failed**; fixed and the affected specs re-run (119 and 169 passed). **The whole suite was not run again** |
| Second brand; live-mode refusal | 65 passed; 1 passed, 4 skipped |
| `npm run probe` | **incomplete**: record and assistant doors not tested |
| Speed | pre-sign-in screen and planted delay pass; 7 skipped |
| Foundation scan, theme threats, bundle budget | 18 passed |
| Residency; Graph scopes | pass (12 processing locations unrecorded); pass |
| `gitleaks detect` | **not run** (needs approval) |
| Traceability | **fails** (section 3) |

Not shown by this evidence: access rules against real services. The mocks are early warning only; see
`specs/051-design-system-families-for/sandbox-handoff.md`.

## 5. Assumptions and open questions

| Item | Owner |
|---|---|
| D14 interim default for Home counts and cards (OI-F051-04) | compliance owner |
| REG-004 profiling not engaged, interim (OI-F051-05) | compliance owner |
| Glossary terms "Home card", "type strip", "design target" (OI-F051-07) | glossary owner |
| Waiver WVR-F051-01 is named in `G4.yaml` as drafted; its file is not in this checkout. Record it | product owner |
| Speed: 29 of 39 loadable screens were measured before the deferral, all inside budget. Person and organisation pages and several dialogs are unmeasured. The test needs a fresh sign-in before the login expires | tech lead, at the end-to-end pass |
| The second-brand check now leaves out the style guide's preview, which keeps placeholder values. **Confirm or ask for a change** | code owners |
| Some tests were written after the code, and existing tests were changed (both listed in the notes). No `expect` line about roles, allowed keys, 403 or 404 changed | code owners |
| Other `ASSUMPTION:` entries: notes, "Decisions taken by default" | code owners |
| Install `pipeline/proposed/f051-theme-checks.yml` | code owners |
| `spec.md` uses SC-019 and SC-020 twice; T038 lists FR-063 as moved out though it was followed | coordinator |
| Run `git restore test-results/` before committing: test runs deleted or rewrote tracked files there | whoever commits |

## 6. Changes since last approval

G4 was re-approved on 7 Dec 2026 for the amended T033. Since then only boxes were ticked in `tasks.md`, and the G4
check passes. Plan documents updated by tasks are listed in the notes, "Plan documents updated".

## 7. Agent self-check

- No commit, push, pull request or deploy by this agent. The "wip(F-051): snapshot" commits were made by something else.
- No new dependency, no real data, no human-owned file edited.
- The speed test was also changed from outside this session while it ran (the deferral skips). The amended task and
  `G4.yaml` support them; the completeness check is skipped too, which the task text does not name.
- One speed run was stopped at the two-hour background limit; the cause was a fault in the test, since fixed.
- Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Approve **after**: running `gitleaks detect`, running the whole browser suite once more, recording WVR-F051-01, and
deciding how FR-059 to FR-065 are traced. If the intermittent test fails again, raise it as a defect.

## How to read this change

Follow "How to read this change" in `specs/051-design-system-families-for/implementation-notes.md`. In short: tokens
(`packages/design-tokens/`), shared parts (`apps/web/src/shared/theme-components/`), the shell, the stakeholder list,
record pages, Home and its count door, forms and dialogs, then `tests/e2e/design-theme-checks.spec.ts`.

## Sources used

The files and hashes in section 1, `governance/approvals/051-design-system-families-for/G4.yaml` and
`checklists/open-items.md`. Baseline versions are those of `governance/baseline/BASELINE-MANIFEST.md`.
