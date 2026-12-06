# Constitution Amendment Notes: F-050 Replanning (Design system and modern UI theme)

**Ready for review.** **Decision: no change. The constitution stays at 1.4.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `973481983343…`, **Observed**).

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed

- `tasks.md`: **one Convergence phase**, Phase 11 (T041 to T045; Observed by reading the file).
  T041: `record-doors` `fs_acc_01` got 429 and `records-offline` hit its 600 s limit. T042: e2e
  order dependence (`register-confirm` after `register-archive`). T043: two assertions loosened
  for pack growth, restored to exact counts. T044: BRU-012 and BRU-014 routed to the spec owner.
  T045: final check run.
- `implementation-notes.md` (T036 finding list F-1 to F-7, convergence, PR feedback rounds 1 and
  2), `review/midbuild-decisions.md`, `review/pr-feedback-1.md`, `review/pr-feedback-2.md`,
  `reviews/pr-review.md` (0 blocking), and `analysis.md` "Constitution alignment" (no conflict).

## Why the convergence tasks were needed, and lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Growth of the synthetic pack broke tests owned by other features: count assertions (F-1, F-2), the `record-doors` rate-limit budget (T041 cause 1), and the assistant's 50-source limit after the rebase (PR feedback 2) | T041, T043; notes "T041 causes", "PR gate feedback #2" | P10 already says "do not weaken or remove a test to get a pass". The two loosened assertions were reported as findings (F-1, F-2) and restored in T043, so the rule worked. The limiter and the 50-source contract were not loosened. This is the first feature where pack growth hit three other features' tests at once, so it is not yet recurring. **PROPOSAL** for the synthetic-data owner and tech lead: tests read counts from the pack's answer key (as T043 now does for `access-log-entries`), not from literals |
| Edits outside F-050's folder (F-013 `record-doors` set-up, F-014 e2e and accessibility tests, `vitest.offline.config.ts` split, F-006 and F-009 contract version consts) | Notes "Plan documents updated (convergence)", T036 lists 1 to 3, PR feedback 2 | Covered by P3 1.4.0 and Article 8 rule 2, and each file was listed for G5 by class. This is the **fifth feature running** (F-009, F-013, F-014, F-019, F-050); the F-014 and F-019 replannings already found the gap is a missing control, not missing wording. **PROPOSAL (repeated from F-013, F-014 and F-019):** a person adds a CI or E06 check that lists every changed file outside the feature's own paths and fails unless a CR or G5 list row names it |
| Pack-version collision: built on 2.7.0, renumbered to 2.9.0 at rebase, new seed reviews GEN-015 and GEN-009-R5 needed before any started-system test could pass | Mid-build decision 1; PR feedback 2; PR review "no whole-repository green run" | Merge order decides the version (rule D4, DEC-F017-14). **Fourth feature running** (F-014, F-017, F-019, F-050). Still a process cost, not a product principle. **PROPOSAL (repeated from F-017 and F-019):** one coordinator step assigns the pack version at merge, and a version-only seed change reuses its earlier review |
| Offline wrapper close to the 600 s limit | T041 cause 2 | Same fix as F-019 (split into a wrapper of its own); no limit raised. Test-harness sizing. P10 held |
| e2e order dependence through a shared started system | T042 | Test isolation defect, fixed with a reset; no spec skipped or retried. One instance |
| Visual defects (overflow, sensitivity shown twice, two titles) that the tests did not catch, found from the after-screenshots | PR feedback 1 | First UI-theme feature, one instance. Each fix went test-first, and P13 (WCAG 2.1 AA) and FR-017 already required the outcome. Screenshot review at the code gate is a review practice, not a principle |
| Port 3000 held by another session's process | Notes T045, continuation run | Environment, not a rule gap |

## Decisions every later feature must follow

F-050 adds shared pieces: the design tokens and component tokens (`packages/design-tokens`), the
token-use check in fail mode (`scripts/check-token-use.ts`, run by `npm run lint`), the trust
strip (one sensitivity element per record page, FR-017), the record-page patterns (title row,
band, chips, quick links, count tiles), the people directory family, `PreviewLink` (one request
per opening), the style guide (simulated and sandbox only), and the brand-by-settings rule. P3
1.4.0 already makes later plans reuse them and name them in their Constitution Check. P13 and
P16 already cover accessibility and brand as settings, and the token-use lint now fails a build
on a literal, which is a technical control. They are feature artifacts and standards material
(`governance/standards/`, for its owner), not constitution text.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md`
  is left as it is, as in the no-change F-007, F-009, F-010, F-013, F-014, F-017 and F-019
  replannings.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout", but it is there (a patch-level fix, for a person). The tasks template still says tests
  are "optional".

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.4.0 (current) | `973481983343` |
| `governance/packs/constitution/constitution.draft.md` | 1.4.0 (unchanged) | `973481983343` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/050-design-system-and-modern/plan.md` | As merged (`a227fd7`) | `70e7e881c8bd` |
| `specs/050-design-system-and-modern/tasks.md` | As merged | `2dbfabcd5b40` |
| `specs/050-design-system-and-modern/analysis.md` | As merged | `ea7de2fc1710` |
| `specs/050-design-system-and-modern/implementation-notes.md` | As merged | `a5f6748041ee` |
| `specs/050-design-system-and-modern/review/midbuild-decisions.md` | As merged | `a8f47300c8ef` |
| `specs/050-design-system-and-modern/review/pr-feedback-1.md` | As merged | `dfa029d5c6a0` |
| `specs/050-design-system-and-modern/review/pr-feedback-2.md` | As merged | `4729586b0722` |
| `specs/050-design-system-and-modern/reviews/pr-review.md` | As merged | `745b714b96ed` |
| `governance/packs/constitution/amendment-notes.md` (F-019 replanning, `eb13ced`) | As committed | see git `eb13ced` |
