# Independent review: pr gate

Pass: 4

Blocking findings: 6

Gate state: G3 STALE for the contract files (T002 and T021 told the implementer to change them; this round adds `x-srih-role-lens` markers) and G4 STALE for `tasks.md` are expected at this gate; a person re-approves them. I relied on the G0 record and the GEN-034 seed record. I did not run the G5 check. The round's changes are uncommitted in the working tree; I reviewed them there.

## Earlier findings (pass 3) and feedback 4

| Earlier finding / ruling | State |
|---|---|
| Pass 3 #1 accountability-pack and commitment-pack red | **Fixed (Observed).** Both pass alone. Placeholder versions are no longer changed; only `srih_positiontype` and `srih_status` of PACK-POS-001..006 are, through `withoutF022Changes`. |
| Pass 3 #2 document-answer-key-replay red | **Fixed (Observed).** 7 of 7 pass. |
| Pass 3 #3 store budgets (six doors) | **Not fixed, by ruling.** OI-F022-BUDGETS still waits for the tech lead. Still blocking (below). |
| Pass 3 #4 RS-20..26 vs RS-38..44 (DEC-F022-10) | **Not fixed.** Waits for the owner. Still blocking. |
| Feedback 4 ruling 1 (no change to earlier access) | **Partly met.** access-mock-parity, document-ring-fence, document-answer-key-replay and document-pack pass. Five of the files the ruling names still fail (below). |
| Ruling 2 (named list) | Met. Only the two columns of six rows are left out; the document-pack digest is recomputed. |
| Ruling 3 (relationship tests) | **Not done.** The notes say the rows were "not re-placed this round". |
| Ruling 4 (role lens) | **Half done.** Four doors now carry a marker. Four list doors are still red. |
| Ruling 5 (assistant 79 to 87) | Met (assistant-start and assistant-performance pass). |
| Ruling 6 (run each alone, then together) | Partly. The notes record per-file results; the run "together" is not recorded. |
| Ruling 7 (`test-results/` restored) | **Not met.** `test-results/interaction-store-calls.json` and `register-duplicate-timing.json` are modified in the working tree. |

## Blocking
- Earlier tests that pass on the base and fail on F-022, all Observed this pass: `tests/integration/record-scope-no-change.test.ts` ("refuses tightening a position's sensitivity and moving its scope"), `tests/integration/record-store-search-changes.test.ts` ("returns a hit of every kind the user may see and none they may not"), `tests/integration/f009-roles.test.ts` (TS-F009-ROLE-02), `tests/integration/access-log-entries.test.ts` (fr_015), `tests/system/record-cursor.test.ts` (fr_009, id 6103 answers 200 where 404 is expected). Ruling 1 requires all of these to pass with no change to an earlier key or test. The notes say F-022 now gives a new position an owner-only audience and that a missing audience fails closed. That is an F-022 behaviour change to earlier records' tests, and the notes themselves note the extra `edit` entry on archive (looks like `refreshAudience` saving a row, unconfirmed). Fix: the owner rules. Either F-022's create path leaves the earlier tests' flows intact, or each earlier test is changed by an approved change request. Do not leave them red and unlisted at G5. The record-cursor one is a visible-row skip, which is an access-adjacent defect.
- `tests/system/role-lens-coverage.test.ts` fr_005: red (Observed). `listIssues`, `searchIssues`, `listPositions` and `searchPositions` carry no lens marker, and F-015 FR-005 names them as lists that take the lens. Fix: the owner rules whether `stakeholderRole` and `clientRole` become `internalRole` and `externalRole`, or lists them as excluded with a reason.
- `tests/system/relationship-needs-attention.test.ts` and `relationship-budgets.test.ts` / `relationship-priority.test.ts` / `relationship-settings.test.ts`: red (Observed): listNeedsAttention over 62, holder adds over 3, priority fr_009 and fr_010 differ from the key, and fr_020 fails. F-022's new rows move earlier people's results, which ruling 3 forbids. Fix: place F-022's people and links so no earlier person's score, entry or setting moves, or the owner rules. Budgets must not be raised.
- `tests/system/f022-store-budgets.test.ts`: six budget tests red (notes: createPosition 12 against 4, createIssue 12 against 6, searchPositions 6 against 4, and others). NFR-001 / SC-010 are unmet and OI-F022-BUDGETS is undecided. Fix: the tech lead rules by change request (cut the read-back or restate the budgets).
- T003 / DEC-F022-10: approved plan documents, `spec.md` and `tasks.md` say RS-20..RS-26; code and contracts use RS-38..RS-44. Undecided and held for the owner. Fix: a ruling and a change request that records the numbers.
- `test-results/`: two tracked files are modified (`interaction-store-calls.json`, `register-duplicate-timing.json`), and ruling 7 says they are restored and never committed. Fix: `git restore test-results` before committing. I mark this blocking only because a committed run output would pollute the branch; it is a one-command fix.

## Worth fixing
- The notes' "How to read this change" must be one current section at the top. The new "Round 2026-12-17" sections sit at the end, and the superseded "Earlier records F-022 changes" text remains. Fold or delete it.
- `tests/unit/f022-pack-seed.test.ts` now asserts the placeholder positions have no audience and no approved version. That is right for ruling 1, but it means F-022's never-approved and audience cases rest only on F-022's own rows. Confirm that the spec's FR-028 and A-07 wording ("never-approved, owner as audience") is superseded by the ruling in the spec or the notes, so a reader is not told two things.
- `tests/security/access-mock-parity.test.ts` now carries about 35 added lines of F-022 audience and link logic. It treats a row with no audience as "not judged, user in audience", which is the permissive default in a test whose purpose is to catch widened access. Add a short test that a missing audience on an F-022 position row is refused.
- Four doors now have `x-srih-role-lens: not-a-list` or `no-six-type-records`. The reasons are declarations only and are fine, but the contract files stay STALE at G3 until re-approved.
- The `updatePositionVersion` answer-key entry for ML-202 (200 against an Engager 403), the weakened "author who is also approver" spec, T085 pictures not looked at, and the CI-only security scan: all as in pass 3, unchanged.
- The run "together" of the named files (ruling 6) is not recorded. I ran the 10 files for rulings 1, 2, 5 together: 9 pass, 1 fails (record-cursor).

## Checked and found sound
- `data/synthetic/hub-records.ts`: the six placeholder positions change only type and status (`position-statement`, `approved`); scope, sensitivity, owner and parent are untouched, and the versions are back to the earlier shape. This narrows F-022's footprint and matches ruling 1.
- `tests/support/f022-earlier-rows.ts` names two columns and no version column; the digest comment explains the recompute. No credential-like value.
- assistant-start and assistant-performance change only the count and the comment, as ruling 5 asked.
- Observed passing together (10 files, 84 of 85 tests): access-mock-parity, document-ring-fence, document-answer-key-replay, accountability-pack, commitment-pack, document-pack, assistant-start, assistant-performance, f022-pack-seed. Only record-cursor fr_009 failed.
- No live connector, real data, secret or non-Australian region in the changed files (inspection). No budget was raised and no reply shape changed.
- Not run by me: build, lint, type-check, the security scan, the browser specs, the smoke set and the full `npm test`. I ran the 19 test files named above only.
