# Constitution Amendment Notes: F-004 Replanning

**Ready for review.** **Decision:** One PATCH amendment, 1.1.0 → 1.1.1. P10 (Test first) is
clarified. Nothing else changes.

## Evidence reviewed

- `specs/004-sign-in-with-entra/spec.md`, `plan.md`, `analysis.md`
- `specs/004-sign-in-with-entra/tasks.md` (no `## Phase N: Convergence` section; 141 of 141 ticked)
- `specs/004-sign-in-with-entra/implementation-notes.md`
- `specs/004-sign-in-with-entra/reviews/pr-review.md` and `review/pr-feedback-1.md` to `-3.md`
- The F-043 amendment notes this file replaces (git history) and
  `specs/011-azure-hosting-as-code/implementation-notes.md`, so the reasoning stays consistent

## Tests against `prompts/replan.md`

| Reason to amend | Found in F-004? | Evidence |
|---|---|---|
| A recurring failure the principles did not prevent | **Yes: fail-first evidence missing, third feature in a row** | See "Why P10 is clarified" |
| A decision every later feature must follow | Not at constitution level | Candidates 3 to 5 below |
| A principle that proved wrong or unworkable | No | `analysis.md` §"Constitution alignment" finds no breach at plan time |

There was no Convergence phase. The gaps below were found by pr feedback rounds 1 to 3 and the
pr review.

## Why P10 is clarified

**Source:** `implementation-notes.md` §"Deviations" and §"pr feedback #2: Tests-first record";
`reviews/pr-review.md` lines 21 and 28; `pr-feedback-1.md` item 1.

- **T037 to T044:** "I wrote the backend code (T045 to T053) before those tests, so those tests
  were never seen red against a missing implementation." Four were mutation-checked afterwards;
  `bff-refusals`, `request-id`, `bff-auth-contract` and `tls-bff` were not.
- **T105 to T112:** written before their code but "I did not run them before writing the code".
- **T140, T141:** "the script and its test were written together".
- **T013:** the red run had to be asked for at pr feedback #1, then recorded.
- The pr review listed the missing red runs as "worth fixing… not blocking" and carried them to
  the approver. So, as written, P10 was treated as advisory at the code gate.

**This is the third time in a row:** F-011 ("Not observed failing first: T027 to T030… every test
of `tests/infra/`"), F-043 T136, and now F-004, which is worse because some code came before its
tests. The F-043 notes set the threshold: "If a third feature shows the same gap…, a PATCH
clarification to P10… would then be earned." That threshold is now met.

The two human-owned controls the F-043 notes proposed have not been installed. A grep of
`governance/prompts`, `governance/scripts`, `governance/evals` and `governance/gates` for
"first failing run" or "fail-first" finds nothing (**Observed**). So the gap repeated without
them. The amendment does not replace those controls. They are still the stronger fix (candidate 2).

**The change.** P10 still says "write a test that fails before implementation". It now also says:
(a) run the test and see it fail before the code is written, (b) record that run as Observed
evidence, and (c) a test written after its code, or never seen to fail, is a P10 gap for the code
gate to decide and is never reported as a pass.

**Why PATCH, not MINOR.** No new obligation is added. AGENTS.md already says "a test must fail
before the code makes it pass". A6 already requires Observed or Inferred labels, and E06 already
reviews test-first evidence. The amendment states in the constitution how compliance with the
existing MUST is shown and reported. If the approvers read the recording duty as a materially new
rule, it becomes 1.2.0 with the same text. **This is a human decision.**

**What it does not do.** It does not loosen P10. It does not accept a mutation check after the
code as a substitute for a red run. If a person wants to accept that, it is a waiver under Part C
rule 5 and not part of the constitution.

## Candidates looked at and not amended

1. **Commands refused in non-interactive sessions (fourth time).** gitleaks is `not run` again
   (`implementation-notes.md` line 208). The implementer reported it correctly. This is a
   permission matter, not a principle. **PROPOSAL** (repeated from F-043): a person should allow the
   exact gitleaks, depcruise and Spectral commands in `.claude/settings.json` and `tool-policy.yaml`,
   or wrap each one in an allowed `npm run` script.
2. **Controls behind P10.** **PROPOSAL** for the tech lead (human-owned files):
   (a) E06 rejects a G5 pack that has a test-first task with no Observed failing run, unless a
   person accepts the stated reason;
   (b) add a check under `governance/scripts/` that compares the first commit of each test with
   the first commit of the code it exercises;
   (c) the tasks template still says tests are "optional" and "if included". This has been pending
   since 1.1.0.
3. **Seed review control** (`mocks/shared/seed-review-check.ts`): a generated seed is refused until
   a person's review record matches its hash. Later seed features should reuse it. It applies the
   synthetic-data baseline and P10's "synthetic or approved" rule. It is a mechanism, so it belongs
   in the plan and ADRs, not in the constitution.
4. **BFF authentication pipeline and outbound-call limit** (`services/bff/src/auth/`,
   `bff-outbound-calls.test.ts`). P4, P6, P7 and P19 already govern these. They are shared modules
   for later plans to reuse, not new principles.
5. **One shared mock run manager** (`startLocalSuite`). This is mock architecture under P18 and
   the AGENTS.md mock rules. It is not constitutional.

## Outcome

- `governance/packs/constitution/constitution.draft.md` is now 1.1.1
  (SHA-256 `189269216006…`). `.specify/memory/constitution.md` is unchanged at 1.1.0
  (`9d434b4e4a81…`).
- The only text changes are in P10, the version and date line, the sync impact report and a new
  Part C "Amendment log".
- No MUST was loosened. The mission and tech stack are unchanged. No file under `specs/` was
  touched.
- Affected open features: F-005 and F-008 (unmerged `sdd/F-*` branches). The earliest gate to
  re-check is G5.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/packs/constitution/constitution.draft.md` | 1.1.1 (proposed) | `189269216006` |
| `specs/004-sign-in-with-entra/spec.md` | As merged | `e47ecd0ebdc5` |
| `specs/004-sign-in-with-entra/plan.md` | As merged | `bf37ec6834ed` |
| `specs/004-sign-in-with-entra/tasks.md` | 141 of 141 ticked | `27973baa2ae9` |
| `specs/004-sign-in-with-entra/analysis.md` | G4 | `ad77ac02654f` |
| `specs/004-sign-in-with-entra/implementation-notes.md` | After pr feedback #3 | `e72cd2866b6d` |
| `specs/004-sign-in-with-entra/reviews/pr-review.md` | Final pass | `6dfa2942e462` |
| `specs/011-azure-hosting-as-code/implementation-notes.md` | After converge | `395baa11b432` |
