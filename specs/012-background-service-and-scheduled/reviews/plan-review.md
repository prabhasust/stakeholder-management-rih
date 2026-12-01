# Independent review: plan gate

Pass: 2

Blocking findings: 0

First item: `spec.md` changed since G2 (now `c5c7fc6d6cfa`; the G2 record covers `6f912603a308`). The G2 gate check reports STALE (Observed), which is expected here. The change is US2 scenario 8, FR-004 and SC-008 (fixed discard reason category in the run history; free text only in the audit log, DEC-F012-05), listed in `checklists/spec-changes.md`. The person re-approves the spec at this gate. The run did not change any human-owned file: `git diff HEAD --stat` on `governance/`, `prompts/`, `AGENTS.md` and `.github/` is empty (Observed). The only tracked change is `docs/architecture/architecture.md`, which the plan proposes.

## Earlier findings (pass 1)
- Blocking, caller check and trigger rule: **Fixed.** `plan.md` (source tree, Access design, DEC-F012-06, Simplicity check, map lines for FR-002 and SC-008), `research.md` R-07 and R-08, `quickstart.md`, `threat-model.md` T-01, T-02 and new T-21, and `test-strategy.md` TS-39 now agree. No profile means rule `client`. The mock-token verifier is in `tests/stand-ins/`. `main.ts` takes the verifier as a required argument and refuses a client profile with the mock verifier or the `simulation` rule. TS-39 has pass and fail criteria (Observed by reading).
- DEC-F012-05 changes the spec: **Fixed.** The spec change is stated and listed. The contract (`DiscardReasonCategory`), the audit schema, TS-14 and P-05 follow it.
- P5 and P20 marked Open: **Fixed.**
- `nextLink` same-origin rule: **Fixed** (T-20, CON-09 §3 and the `bad_data` row, TS-22).
- TS-09 fixture catalogue with and without `general`: **Fixed.**
- Where the last scheduled time is read: **Fixed** (`RunHistoryStore.latestScheduled`, in data-model, ADR-003, ADR-004, TS-15).
- Security scan command: **Fixed.** It stays as F-001 set it, and `npm test -- tests/security` is named as this feature's security tests.
- `/health/ready` threat row: **Fixed** (T-19, TS-40, marked ADVISORY).
- Allowed callers named in the 403 descriptions: **Fixed** in `job-control.openapi.yaml`, with TS-03 and TS-14 covering them.
- Alert sink dedupes on `alertId`: **Fixed** (plan, ADR-003, TS-09).
- Contract check as first task: **Recorded** in the plan. It has still not run (see below).

## Blocking
- None.

## Worth fixing
- `research.md` R-07 and R-08, `test-strategy.md` TS-39 and `plan.md` source tree (`main.ts`): the start-up refusal is keyed to "a client environment profile", but nothing says what happens with **no profile** plus the mock-token verifier. The rule defaults to `client`, but the refusal might not fire, so a mock token could still be accepted. Nothing says how `main.ts` recognises "the mock-token one" (for example a `kind` field on the `CallerVerifier` port). Fix: state that an unset profile is treated as a client environment for the refusal, and name how the verifier identifies itself. Add both as cases in TS-39. This is not blocking because the rule and the required argument already close the main path.
- Contract files still have not been linted or parsed (no tool run here). The plan makes this the first task, so check it when tasks are written.
- Open items stay with the approver, and they are correctly recorded: DEC-F012-02 (durable store), OI-01 (rebase before G4), OI-02 (confirm the copied Power Automate interface before sandbox mode, carried to F-036).
- The five discard reason categories are the agent's proposal (`checklists/spec-changes.md`). The product owner should confirm the list when re-approving the spec.

## Checked and found sound
- G3 pack hashes for `plan.md`, `research.md`, `data-model.md`, `threat-model.md`, `test-strategy.md`, the job-control contract, the job-events schema, `architecture.md`, `spec-changes.md` and `spec.md` match the current files (Observed).
- The requirement map covers FR-001 to FR-019, NFR-001 to NFR-004 and SC-001 to SC-008, each with a TS id. The Constitution Check covers all 20 principles, with the three Open rows not marked as passed.
- Every decision has an owner, a date and a status. Nothing is silently deferred.
- No new dependency or service. Processing locations are recorded. Cost is stated as zero with the reason, and rollback is stated.
- Threat model: T-20 and T-21 each have a control, a test and pass and fail criteria. No Graph scope is added.

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/plan.md` | plan gate | `474f7808b5a0` |
| `specs/012-background-service-and-scheduled/spec.md` | changed at plan gate | `c5c7fc6d6cfa` |
| `governance/prompts/reviews/E02-architecture-plan-review.prompt.md` | 2.7.0 | not recorded |
| `governance/prompts/reviews/E03-security-threat-review.prompt.md` | 2.7.0 | not recorded |
| `prompts/author-self-check.md` | Unversioned | not recorded |
