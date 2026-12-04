# Independent review: tasks gate

Pass: 2

Reviewed: `tasks.md` (60 tasks, `481c47686643`) and `analysis.md` as revised for `review/tasks-feedback-1.md`
(`a33de75376df`), against `spec.md` (`78b6708d75b2`), `plan.md` (`46a531946b71`), `data-model.md` (`f2210ab560e6`),
`contracts/directory-access-port.md`, `contracts/access-change-answer-key.schema.json`, the CON-01 and identity mock
deltas, and the current F-004 code the seam changes (`services/bff/src/auth/auth-decision.ts`,
`services/bff/src/server.ts`, `services/bff/src/auth/token-verifier.ts`). Review prompt: E05.

Gate checks before this gate (Observed, this session): `check_gate.py --feature 009 --gate G3` PASSED (WVR-001
note); `check_gate.py --baseline` PASSED; `check_traceability.py --feature 009 --stage tasks` PASSED (no requirement
without a task, no task without a trace id, no id outside the spec). The source hashes in `tasks.md` "Sources used"
match the files (Observed). I relied on the G2 and G3 approval records.

Blocking findings: 0

## Earlier findings (pass 1)

| # | Finding | Status |
|---|---|---|
| B1 | T016: no fault cases for `getUserAccount` | **Fixed**. T016 runs `down`, `slow`, `throttled` (within and beyond `retryLimit`), `bad_data` and `duplicate` for both reads, plus 404 → `not_found` after 1 request. T018 states the matching rules. Consistent with CON-01 delta §3 and §7 |
| B2 | T046/T048/T052: elevation run reports not checked; never-approved scenario unnamed | **Fixed**. T046 runs `every-change-kind.yaml` and every `elevation-*.yaml`, asserts 100% actual = expected per run report and fails on a missing file. T048 names four files, one per `elevationKind` (matches data-model lines 255–256). T052 ELV-01 uses `elevation-never-approved.yaml` / `change: elevation_never_approved` (in the answer-key schema enum). `[P]` dropped from T052 |
| B3 | T025/T029/T030: refusal logging not asserted | **Fixed**. T025 (`account_disabled`, `token_predates_change`) and T029 (`membership_unconfirmed`, 503 tested directly) assert exactly one F-004 FR-011 entry with reason and request id and no name, address or token |
| W1 | Request identifier test for new reads | Fixed (T015, T018) |
| W2 | Delta rows never copied into F-004 files | Fixed (T056); both target files exist (Observed) |
| W3 | T016 `throttled` accepts either outcome | Fixed (split into two cases) |
| W4 | GEN-03 `seededBackends` SYS-001 / SYS-012 | Fixed (T007) |
| W5 | Where to record the first failing run (P10) | Fixed (task-format note) |
| W6 | ROLE-01 source | Fixed (T028 names the `acting_role_*` records and entries, as feedback item 8 decided) |
| W7 | T001 preconditions | Fixed |
| W8 | T052 `[P]` | Fixed (task line, Dependencies, Parallel examples) |
| W9 | Coverage row FR-019 | Fixed (T046 and T052 added) |
| W10 | T005 vague host rule | Fixed (cites the schema pattern) |
| W11 | SC-007 / FR-025 "exactly one" | Decided by the product owner; recorded as SC-1 in `checklists/spec-changes.md` (Observed) |

## Blocking
None.

## Worth fixing
- `tasks.md` T031 (file list), introduced by the B3 fix: T029 and T031 now prescribe that `AuthOutcome` gains
  `status: 503` (`{kind: "refused", reason: "membership_unconfirmed", status: 503}`). The current
  `services/bff/src/server.ts` line 67 maps every `refused` outcome with a status other than 401 to `not_allowed`
  (403), and the log reason type comes from `RefusalReason` in `services/bff/src/auth/token-verifier.ts`, which has
  none of the three new reasons. T031's file list names neither file. The 401 `token_predates_change` reply also
  needs a `WWW-Authenticate` header (T030), which `server.ts`'s `refuse` does not set today. T029 and T030 would fail
  until these files change, so the wrong thing will not be built, but the implementer is told the wrong files.
  Fix: add `services/bff/src/server.ts` and `services/bff/src/auth/token-verifier.ts` to T031's files, and say the
  server maps `status: 503` to `identity_unavailable` and sets the `WWW-Authenticate` header for
  `token_predates_change`. (Alternative the approver may prefer: keep F-004's existing `{kind: "unavailable"}` path
  for the 503 and carry the reason on it; either way, name the files.)
- `tasks.md` T028, from the feedback item 8 decision: ROLE-01 and ROLE-02 now use the same `acting_role_*` records
  and entries, so ROLE-01 adds little beyond ROLE-02. This is what the product owner decided; noted only so the
  approver knows FR-006's lasting role-group change has no separate pack case.

## Assumed defaults for the approver

| Item | Default in the work | Status |
|---|---|---|
| Q6 (FR-025, SC-011) | `flow.failed` after 30 minutes of no successful read, setting below one hour | Still marked "(assumed - pending review)" in `spec.md`; decided in G2.yaml; mark-clearing recorded as SC-2. Consistent with T005, T021, T043 |
| Q7 (FR-027) | CON-01 never reads support-group membership; PAM to identity mock is mock to mock only | As above; tested by T017 and T050 |

Neither contradicts an approved source or weakens a control.

## Checked and found sound
- The fixes broke nothing found: still 60 tasks; traceability passes; every `TS-F009-*` id referenced in pass 1 is
  still present; no task writes a human-owned file (T056 writes `specs/004-…` files, which are not human-owned, and
  the deltas say a task copies them).
- `analysis.md` "Re-check after tasks feedback 1" is accurate: C1, C2, C3, C4, D1, U1, U2, U3, I2, I3 resolved as
  stated; X1 (F-006/F-007 not merged) still holds and is handled by T001's stop; I4 and I5 LOW and open, correctly
  reported. One critical count (0) in one place.
- Dependencies section correctly records that T046 passes only after T048 and T053, and that T052 starts after T048.
- G3 carry-ins 1 to 4 remain in T002 and T003, as feedback 1 required.
- Pass-1 "Checked and found sound" items (test-first order, grant and refusal pairs, synthetic data, sandbox
  hand-off, no weakened tests) re-read against the changed text: still hold.
