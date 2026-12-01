# Constitution Amendment Notes — F-048 Replanning

**Ready for review.** **Decision:** No constitution amendment. The constitution stays at 1.1.0.

## Evidence reviewed

- `specs/048-local-data-pack-at/spec.md`
- `specs/048-local-data-pack-at/plan.md`
- `specs/048-local-data-pack-at/tasks.md` (has `## Phase 8: Convergence`, T085 to T087)
- `specs/048-local-data-pack-at/analysis.md`
- `specs/048-local-data-pack-at/implementation-notes.md`
- The F-012 notes this file replaces (git history, commit `a08a099`), for consistency of reasoning

## Tests against `prompts/replan.md`

| Reason to amend | Found in F-048? | Evidence |
|---|---|---|
| A recurring failure the principles did not prevent | No | The convergence tasks are about checks that could not run in the session, not about a gap in the product rules. See "Why convergence was needed" |
| A decision every later feature must follow | Not at constitution level | See candidate 2 below |
| A principle that proved wrong or unworkable | No | `analysis.md` §Constitution alignment: no conflict with P1 to P20 or Part B. P10 and P18 were applied as written |

## Why convergence was needed

Phase 8 has three tasks. Each one exists because a command could not run in the session, not
because the build broke a rule (**Source:** `implementation-notes.md` §Evidence):

- **T085:** lint and type-check were "not run" in the implement session because `node_modules`
  was empty. In the converge session both pass (**Observed** there). T085 is ticked.
- **T086:** quickstart steps 2 and 3 use `npx tsx …`, which the shell refused without approval
  in a non-interactive session. The same behaviour is proved by `reconciliation.test.ts`,
  `supplied-list-refusals.test.ts` and `supplied-list-build.test.ts`, which pass. T086 and T078
  stay unticked.
- **T087:** the CPU count for NV-01 needs `sysctl -n hw.ncpu`, which was refused the same way.

The F-003 convergence (T061 residency locations, T062 injection assertions) had different causes,
so this is not the same kind of gap seen again. The constitution already says what to do when a
check cannot run (Part B and A6: report "not run", never ✔), and the implementer did that.

## Candidates looked at and why each is not an amendment

1. **Commands refused in non-interactive sessions.** The fix is a tool-permission or environment
   change (`.claude/settings.json` and `governance/harness/tool-policy.yaml`, both owned by a
   person), not a principle. **PROPOSAL** for a person: allow `npx tsx data/synthetic/*` and
   `sysctl -n hw.ncpu` for the implementer, or write quickstarts through `npm run` scripts that
   are already allowed; and make sure `npm ci` has run before an implement session starts.
2. **Shared modules named for later features** (`plan.md` lines 145 to 148:
   `name-screening.ts`, `office-holder-list.ts`, `seeded-random.ts`, `test-plants.ts`,
   `reconcile-local-pack.ts` and `local-required-values.json`). The rule is "the Pilot pack
   feature extends these, not builds parallel ones". It binds one later feature, not every
   feature, and P3 (no speculative layers) already covers it. The approved plan records it, so the
   Pilot pack feature's plan review will see it. The F-012 notes treated their shared conventions
   the same way.
3. **Name screening and the reconciliation check.** F-048 closes the F-003 gap where a pack that
   drifted from the Synthetic Data Specification still passed its own tests. The reconciliation
   now runs inside `npm test`, and screening checks every invented person against a test list of
   invented office-holders. These are controls that put P1 and P10 (synthetic data only) and the
   AGENTS.md "no real people" rule into effect. The principles were right; F-003 lacked a
   control. Nothing in the constitution is missing.
4. **Test-first evidence that is Inferred, not Observed.** The implementation notes say many test
   files were written while the module did not exist (import error) but were not each run red on
   their own. P10 already requires a failing test first, and E06 reviews the evidence at G5. This
   is a G5 review point, not a reason to change P10. P10 must not be loosened to accept import
   errors as red. **PROPOSAL** for the G5 reviewer: decide whether this evidence is enough for
   F-048.
5. **Real lists supplied by a person run only on an Australian machine (DEC-05).** This is a
   review-only control for F-048 and F-036. P9 already covers it.

## Outcome

The default no-change outcome applies. `.specify/memory/constitution.md` and
`governance/packs/constitution/constitution.draft.md` are unchanged and byte-identical
(SHA-256 `9d434b4e4a81…`). No MUST was loosened, and the mission and tech stack are unchanged.
No file under `specs/` was touched. `G1-pack.md` is unchanged because there is no new draft to
approve.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/packs/constitution/constitution.draft.md` | 1.1.0 | `9d434b4e4a81` |
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/048-local-data-pack-at/plan.md` | G3, T078 edits | `9a78cbfcd119` |
| `specs/048-local-data-pack-at/tasks.md` | after converge (ticks) | `676a30bb0408` |
| `specs/048-local-data-pack-at/analysis.md` | G4 | `0e0682c3e150` |
| `specs/048-local-data-pack-at/implementation-notes.md` | after converge | `ce81762cb589` |
