# Constitution Amendment Notes: F-037 Replanning (Public feeds and consultation portal connectors)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**). The draft is left exactly as it was, as
`prompts/replan.md` asks when nothing qualifies.

**For a person to look at first:** follow-up 1 below. The code gate replaced the product owner's
G3 record, so two dated conditions (OI-02 and OI-04) are no longer in the current approval file.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- `tasks.md` from "Notes for analyze" on, with Phase 13: Convergence (T077, T078); `analysis.md`.
- `implementation-notes.md` in full; `reviews/pr-review.md` (pass 2).
- `review/`: all except `impact.md`. The G3, G4 and G5 records, the G6 pack, the stop note, DLG-001.
- The default ports in the code at the build commit `5f93b48ee6` and now, and the two start tests.
- `spec.md` and `plan.md` were not read.

Run in this stage: `check_gate.py` (G0, baseline, F-037 G4 and G5: all passed) and
`check_traceability.py` (failed, follow-up 4). Test results quoted below come from the files
(**Inferred**); no test was run.

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Both new mocks took a port another mock already used (3448, 3449), so `npm run start:local` could not start | DEC-F037-MERGE-01, -02 | P10 already says the one start command must serve the mock. See "The port clash" below |
| Two limiter cases (T-RATE-01) failed at convergence, then passed with no code change | T077; PR review pass 2 | Convergence caught it. One feature; the cause was never found (follow-up 5) |
| A test run rewrote tracked files in `test-results/` | T078 | Housekeeping |
| Pack version, seed review ids and document section numbers clash at each base merge | Base merge notes | Recurring, from features built side by side. WVR-SEED-01 covers version-only seeds; P3 covers identifier lists |
| The plan shared one run's credential and state with the scenario engine | Plan feedback 1, B1 and B2 | P6 and the review **worked**: fixed before any code |
| Sample ids the scenario engine refuses | Plan feedback 2, B5 | P3 **worked**: the ids were changed, not F-043's contract |
| Build tasks placed before their tests | Tasks feedback 1 | P10 **worked**: fixed before any code |
| A new test's input could never make it fail | T052 (T-POS-03) | P10's failing run **worked**: the fault was found and fixed |
| The code review is older than the last code commits | Follow-up 3 | Recurring (F-024, F-026, F-027, now F-037). Article 6 already asks for an independent review; nothing checks its age. More wording would not help; the driver check would |
| Tests fail at the 5 s limit under load | G5 record | Recurring; a test-settings matter, with its owner in G5 |

### The port clash

G5 describes this as a merge fault. **That is right for 3449 but not for 3448** (**Observed**).
F-041 merged on 8 Dec and is an ancestor of F-037's build commit of 10 Dec, where both mocks
already had 3448 as their default. The clash was there when T024 and T027 were ticked.

It was missed because F-037's start test uses `startSystem`, which gives each part a free port.
Only `tests/system/start-command.test.ts` uses the real ports, and the notes do not record it being
run in the build. P10 already asks for the one start command, so this is P10 not followed, not a
missing rule.

**PROPOSAL** (code owners): one small test that the default ports in `settingsPorts()` are all
different. It needs no started system, so a busy machine cannot hide a clash.

## Decisions every later feature must follow

None needs constitution text. The engine's credential grant (ADR-F037-05) and the caller-held read
position (ADR-F037-03) concern F-044 and F-045 only, and their plans read those ADRs. The shared
mock files in `mocks/shared/` are reused through P3.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md` is
  left as it is, as in the earlier no-change replannings; it still describes F-041's amendment.
- Follow-ups for a person, not this file:
  1. **Product owner: approval records replaced at the code gate.** `tools/sdd_governed.py`
     line 259 rewrites a stale G2, G3 or G4 record with the code gate's approver and one fixed
     sentence. For F-037 this removed from G3 the product owner's name and the conditions OI-02
     (before F-045's plan) and OI-04 (before any sandbox or live use of CON-16). The same sentence
     is in 45 approval records (**Observed**). Nothing is lost from git: `af204253d8` holds the
     earlier text. **PROPOSAL:** keep the earlier approver, notes and conditions and add the
     re-approval below them. Until then, treat both conditions as still in force; `tasks.md` H2
     and H4 also carry them.
  2. **Wrong ports in approved files.** The plan documents, ADR-F037-01, the mock specifications
     and both mock contracts still say 3448 and 3449; they should say 3452 and 3450 (listed in G5).
     `mocks/README.md` also says the start part is "not built yet", which is out of date.
  3. **Code review after the merge.** Pass 2 was committed at 08:18 on 11 Dec; the base merge
     followed at 10:56, then the port and test changes up to 12:04. No later review is on file.
     Decide whether to run one, with F-024, F-026 and F-027. The earlier **PROPOSAL** stands: the
     driver refuses the code gate when the review is older than the last code commit.
  4. **Traceability fails** on one line: T078 has no trace id (**Observed**). Harmless, but the
     check is red on merged work and G5 does not mention it.
  5. **T-RATE-01:** no cause was recorded for the earlier failure. Watch for it in full runs.
  6. **Architect:** a limiter wait uses one of the three tries (T051), and what "a position of
     another organisation" means (T035). Both are open in the stop note and not answered in the
     files read.
  7. **Ring-fence evidence:** the new probe doors run on mocks, so they are early warning only.
- Still open from earlier rounds: F-027's follow-ups 1 to 7 (see git `57643318d2`; the first, the
  restricted-content guard, needs the security lead), F-024's follow-ups 1 to 5 (git
  `f184cbd117`), and Part C rule 6 saying the roadmap "is not present in this checkout" (a
  patch-level fix, for a person).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/037-public-feeds-and-consultation/tasks.md` | As merged (`a2477210da`) | `97a992e375b0` |
| `specs/037-public-feeds-and-consultation/analysis.md` | As merged | `557a6045f5cc` |
| `specs/037-public-feeds-and-consultation/implementation-notes.md` | As merged | `d8babfde4309` |
| `specs/037-public-feeds-and-consultation/reviews/pr-review.md` | Pass 2, as merged | `9e685b72a048` |
| `specs/037-public-feeds-and-consultation/review/pr-feedback-1.md` | As merged | `33aa90ee792f` |
| `specs/037-public-feeds-and-consultation/review/spec-feedback-2.md` (same text as feedback 1) | As merged | `d9a620f83772` |
| `specs/037-public-feeds-and-consultation/review/plan-feedback-1.md` | As merged | `3d145e8c9e27` |
| `specs/037-public-feeds-and-consultation/review/plan-feedback-2.md` | As merged | `9ede33ee6568` |
| `specs/037-public-feeds-and-consultation/review/tasks-feedback-1.md` | As merged | `b9f4ab5ec642` |
| `specs/037-public-feeds-and-consultation/review/replanning-items.md` | As merged | `d3fb583659b7` |
| `governance/approvals/037-public-feeds-and-consultation/G5.yaml` | 2026-12-11 | `133c4d6a8caf` |
| `governance/approvals/037-public-feeds-and-consultation/G3.yaml`, `G4.yaml` | As merged, and at `af204253d8` | see git |
| `governance/packs/037-public-feeds-and-consultation/G6-pack.md`, `G01-stop-note-implement.md` | As merged | `4cd4daf78337` (G6 pack) |
| `governance/decisions/agent-delegation.yaml` (DLG-001) | Approved 2026-12-05 | `c311e07c563a` |
| `tools/sdd_governed.py`, `scripts/local-system/`, the two start tests | As merged | see git `fc1f7896b0` |
