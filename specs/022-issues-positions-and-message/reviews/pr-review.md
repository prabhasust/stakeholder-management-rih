# Independent review: pr gate

Pass: 3

Blocking findings: 4

Gate state: G3 STALE for the four contract files and G4 STALE for `tasks.md` (ticks and T086) are expected at this gate; a person re-approves them. I relied on the G0 record and the GEN-034 seed record (commit 84aee903). I did not re-run the gate check for G5.

## Earlier findings (pass 2)
| Earlier finding | State |
|---|---|
| 1. Earlier-feature pack tests (`accountability-pack`, `commitment-pack`) | **Partly fixed, not resolved.** `tests/support/f022-added-rows.ts` is added and holds only F-022 ids (sound, no earlier record on it). Re-run (Observed): `accountability-pack` still fails "every record of the base seed is in the seed byte for byte", and `commitment-pack` still fails "every item of earlier features ... byte-identical". Feedback ruling 1 allows leaving these red only with the record and requirement listed for the owner; the notes do list them (13 records, PACK-POS-001..006 and PACK-PVR-001..007, FR-028, RS-21, RS-24). So the owner must rule. See blocking 1. |
| 2. Browser specs red and undiagnosed | **Fixed (per notes; not re-run by me).** The notes give a cause per spec, with all 11 as spec faults, no forced click, and no assertion removed. `f022-screenshots` 408 of 408. I did not re-run browser specs (not run). |
| 3. Store budgets (six doors) | **Not fixed, by ruling.** Carried as OI-F022-BUDGETS to the tech lead. It is still undecided, so it stays blocking. See blocking 2. |
| 4. T003 / RS-20..26 vs RS-38..44 | **Not fixed.** Held for the owner (DEC-F022-10). See blocking 3. |

## Blocking
- `tests/integration/accountability-pack.test.ts` (base-seed check) and `tests/integration/commitment-pack.test.ts` (earlier-items check): both still red (Observed). F-022 changes 13 earlier records (placeholder positions and versions). The coordinator's ruling says to undo the change unless it breaks an F-022 requirement, and the notes claim it does (FR-028, RS-21, RS-24). That claim is the author's and is unconfirmed. Fix: the owner rules, either accepting the change and moving both files to `withoutF022Changes` (as `relationship-pack` and `document-pack` do), or changing FR-028 / the seed.
- `tests/system/document-answer-key-replay.test.ts` (sc_010, tabs and pages): red (Observed, both cases). `DOC-PARENT-POSITION-RETAIL-SENSITIVE` returns 404 where the key expects 200. The notes attribute it to F-022's seed change, but that is only inferred, and I did not check it against the base branch. A regression in an earlier feature's access answers is a break in the access rules. Fix: confirm against the base; if F-022 caused it, correct the seed or position visibility, or get an owner decision on the key. It must not stay unlisted. Add it to the owner items.
- `tests/system/f022-store-budgets.test.ts`: six budget tests red (listIssues role filter, getIssue, createPosition, createIssue, searchPositions, prefillIssueFromInteraction). NFR-001 / SC-010 are unmet and OI-F022-BUDGETS is undecided. Fix: the tech lead rules by change request (cut the read-back, or restate the budgets) before approval.
- T003 / DEC-F022-10: approved plan documents, `spec.md` and `tasks.md` say RS-20..RS-26; code and contracts use RS-38..RS-44. Undecided and held for the owner. T003 stays open. Fix: the owner rules and a change request records the numbers.

## Worth fixing
- `test-results/`: ruling 8 is not met. Seven tracked files are still deleted or modified in the working tree (`contrast-report*.json`, `debug-t016.txt`, `register-*.json`, `themed-performance.json`, `interaction-store-calls.json`). The notes say `git restore` is refused in the job. A person must run `git restore test-results` before committing, and the run output must not be committed.
- Browser specs I edited were not all re-run after the last edit: only `shell-frame.spec.ts` was re-run alone; the other six smoke files were not re-run (notes). The `shell-frame` edits change an earlier feature's expectations, but the change is explained (Positions page title, Issues built).
- The notes' "How to read this change" is now one section at the top, but it has dated round sections after it, including a superseded T085 table. A person reading it needs the current state only; fold or delete the superseded text.
- T085 is ticked, yet the notes list pictures not looked at (1024 set, some 390-dark and contrast sets). The "decision" items (shared `FormProblem`, `ModalCard`, `MaskedValue`, sidebar current item) belong to the tech lead.
- The `updatePositionVersion` answer-key entry for ML-202 says 200, but the approved rights refuse an Engager edit of a record they do not own (403). No test runs it against a door. Flagged by the author for the owner; it is the same class as the three ML-202/203 conflicts already ruled.
- The "author who is also approver" spec now asserts only that Approve is not offered. This weakens the test, and the gap is noted in the spec.
- T073/T074 rows are recorded as not run under WVR-E2E-01 (accepted by waiver). The security scan (gitleaks, Spectral) is CI only and was not run here, and the GTE-ARCH-03 Spectral check is unproven.
- `tests/security/web-direct-call-boundary.test.ts` (FeedCard cycle) is F-035's and is listed as such. It is not an F-022 finding.

## Checked and found sound
- `tests/support/f022-added-rows.ts` takes ids from the generator's own items and holds no earlier record, and it holds no credential-like value.
- Pack rows: `accountability-pack` passes the F-022 count and the 138 issues, 108 commitments and 65 risks checks; the only red checks are the ones above (Observed).
- No budget was raised and no reply shape changed; no screen code changed in the last round beyond the `record-titled` class and one CSS rule (changed files `IssuePage.tsx`, `PositionPage.tsx`, `library-pages.css`).
- Browser spec edits state the cause of each fault, force no click, and reuse the shared sign-in. The ML-101 fixture was not changed, as the ruling required.
- `tasks.md` changes are ticks and T086 only; human-owned files are untouched beyond the named contracts and CR-approved items.
- No live connector, real data, secret or non-Australian region seen in the changed files (inspection only).
- Not re-run by me: build, lint, type-check, browser specs, the smoke set and the full `npm test` (not run). I ran only the three test files named above.
