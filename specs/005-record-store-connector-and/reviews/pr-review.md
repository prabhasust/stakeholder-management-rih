# Independent review: pr gate

Pass: 4

Blocking findings: 0

Gates before G5 (`check_gate.py --feature 005 --gate G4`, **Observed**): fails with G2 STALE (`spec.md`) and G3 STALE (`data-model.md`, `plan.md`, `contracts/records-seed.schema.json`). G4 is not listed. These are expected at this gate: the spec, plan and data-model edits came from earlier plan and code gate feedback. A person re-approves G2 and G3 with this gate.

## Earlier findings (pass 3) and feedback #4
1. G5 pack stale-approval list wrong (worth fixing): **not fixed**. `G5-pack.md` line 22 still names `docs/architecture/architecture.md` for G3 and `tasks.md` for G4. The gate check lists G2 `spec.md` and G3 `data-model.md`, `plan.md` and `contracts/records-seed.schema.json`. It lists neither G4 nor the architecture document.
2. Nothing committed (worth fixing): **not fixed**. `git status` shows 71 changed or untracked entries. It is a person's step.
3. Spectral not run: unchanged, stated honestly in the pack.
4. Eight tests never seen failing (feedback #4): **fixed**. `implementation-notes.md` lines 57-75 give a table for T045, T046, T048, T049, T072, T074 (bad data and duplicate), T075 and `records-handoff-notes.test.ts`. Each row has the behaviour broken, the file, the failure seen and the passing run after restoring. The failures name the test and the expected and received values. For T049 and T075 the failure is a time-out, and the notes say so (**Observed**, by the author; **Inferred** by me, as I did not repeat the breaks).
5. Decisions for the code gate (feedback #4): **fixed**. Lines 224-230 record the 11 differences, the five proposals and the ETag-on-204 Confirm item as the product owner's decision under WVR-001.
6. The code was restored: `grep` for the break in `mocks/record-store/reply.ts` finds nothing, and `npm test` gives 316 files and 2,201 tests passed (**Observed**). No test file was weakened that I could see, and the file counts match the earlier pass.

## Blocking
- None.

## Worth fixing
- `G5-pack.md` line 22: restate the stale list as the gate check reports it (G2 `spec.md`; G3 `data-model.md`, `plan.md`, `contracts/records-seed.schema.json`). Fix: edit the pack before approval, so the approver re-approves the right files.
- Nothing is committed, and AGENTS.md asks for one task per commit (`T### [FR-###] summary`). Fix: a person commits or squashes with an explained message before merge.
- Spectral contract lint was not run. Fix: run it where the tool exists before G6.
- `G5-pack.md` line 86 still calls the proposals "section 5" items to confirm, but feedback #4 already recorded them as decided. Fix: update the pack so the approver does not see them as open.

## Assumed defaults for the approver
| Item | Where | Note |
|---|---|---|
| An undeclared field is refused as `bad_data`, not dropped | implementation-notes difference 6 | Accepted by the product owner (WVR-001) |
| Five proposals (internal-only types setting, owning-team ids, AI suggestion target, `withoutSecuredNulls`, the nine defaults) | implementation-notes "Proposals the code gate confirms" | Accepted by the product owner (WVR-001) |
| Mock `Retry-After` of 30 s equals the call budget | difference 10 | Accepted |
| ETag header on a 204 | difference 5 | Stays a Confirm item for the sandbox run |

## Checked and found sound
- Output size: the seed counts test asserts every kind × scope × sensitivity case, canaries and fault fixtures (checked in pass 3, test still passes).
- Canary test has a non-vacuous control; the network-off run is part of `npm test`.
- Connector behaviour (identity refused before any call, write-once on retry, scope and sensitivity change refused, reply checked against the contract, diagnostics without values) is as pass 3 found it; no connector source change is listed since then apart from the temporary breaks, which were restored.
- Protected files: `git diff HEAD` on `AGENTS.md`, `CLAUDE.md`, `.github`, `governance`, `.claude`, `policy`, `.specify` and `prompts` is empty. No dependency added.
- No connector set to live; no real data in fixtures.

## Sources used
| Path | Version | Hash |
|---|---|---|
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
| `specs/005-record-store-connector-and/implementation-notes.md` | working tree | not computed |
| `specs/005-record-store-connector-and/review/pr-feedback-4.md` | working tree | not computed |

Verdict: Ready for human decision.

STATUS: done
STAGE: pr review  FEATURE: 005-record-store-connector-and
CHANGED: specs/005-record-store-connector-and/reviews/pr-review.md
CHECKS: test ✔ (316 files, 2,201 tests, observed this pass); build, lint, typecheck, residency, graph-scopes not run by me
NEXT HUMAN ACTION: Correct the pack's stale-approval list, commit the work, re-approve G2 and G3, then decide on G5.
