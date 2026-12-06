# Independent review: tasks gate

Pass: 2. Read the pass 1 review and `review/tasks-feedback-1.md`, then re-read `tasks.md`, `test-strategy.md`, `plan.md`, `analysis.md` and the G4 pack as they now stand. Relied on the G2 and G3 approval records for the chain.

**Observed**: `check_gate.py --gate G2 --no-chain` reports `spec.md` as STALE. `--gate G3 --no-chain` reports `plan.md`, `quickstart.md`, `research.md`, `threat-model.md` and the OpenAPI file as STALE. All of these are files that the tasks-gate feedback changed. The G4 pack lists them as re-approvals that go with this gate (AGENTS.md "stale approvals"). This is expected, and the person re-approves them when approving G4. I did not run the G4 check.

Blocking findings: 0

## Earlier findings
| Pass 1 finding | Status |
|---|---|
| Blocking: DEC-F005-05 and DEC-F005-15 left open | **Fixed.** T002 records both decisions. T081 and T086 build only the limiter, with a test-only limit. P-RATE-01 and Story 6 scenario 10 move to F-036 (`test-strategy.md` row P-RATE-01, `tasks.md` lines 37, 320, 372). No "if no value by G4" wording remains (**Observed** by grep). T085 lists the seven [Confirm] facts for the person who runs sandbox mode. |
| Blocking: T016 did not test SC-006 counts | **Fixed.** T016 now asserts that the per-table seed count equals the pack's count, fixtures excluded, in both directions. T-SEED-09 in `test-strategy.md` says the same. |
| Ordering of T043, T054, T046 and T055 | **Fixed.** T055 comes before T054, and T054 depends on it. T043 and T054 say the T-OPS-10 part passes after T066. Line 337 is consistent. |
| T028 had no failing test | **Fixed.** The T016 writing-audit assertion fails before T028 and passes after. |
| T057 hub-wide read | **Fixed.** T057 reads a `hub-wide` row as all six seeded users, including the support administrator. T095 records that writing reference rows belongs to F-006 and F-034. |
| T078 TLS 1.1 | **Fixed.** T078 adds a case where the connector refuses a server that offers only TLS 1.1. |
| T077 back-off wording | **Fixed.** T077 says "500 ms doubling with jitter" and cites §6. |
| Stale text in the plan, G3 pack and G4 pack | **Mostly fixed.** The statements in `plan.md` and `spec.md` OI-01 now say the base commits were taken in. `plan.md` line 3 states the new spec hash. One leftover remains, listed below. |
| T-TLS-01 and T-FLT-02 timing labelled early warning | **Fixed** (T085). |

## Blocking
- None.

## Worth fixing
- `governance/packs/005-record-store-connector-and/G3-pack.md` line 73 still says "this checkout has neither" (`bdacbb6`, `d08acd0`). It is the earlier gate's pack, and `plan.md` DEC-F005-14 and DEC-F005-09 record the commits as met. Fix: leave it as history, or add a note that the base branch was taken in later. It changes nothing that gets built.
- The feature folder, the approvals and the packs are still untracked in git (**Observed**, `git status`). Commit them before implement starts, so the G4 hashes match committed files.

## Assumed defaults for the approver
| Default | Where | Effect of approving |
|---|---|---|
| In simulated mode the request limit holds a simulation-only value, and in sandbox mode the factory refuses to start without a configured limit, which F-036 supplies | T086 PROPOSAL | Approving the tasks accepts it. It adds no product limit value and does not weaken a control. |
| Reads, lists and searches also return `throttled`, `timeout` or `unavailable` | T077 (R-07) | Confirmed by approving G3 and G4. |

## Checked and found sound
- **Test-first**: every build task has a test task with a lower number. T055 and T054 are numbered out of order on purpose and say so. The T028 gap is closed.
- **Coverage**: pass 1 found the test IDs in `test-strategy.md` and `tasks.md` identical (91 IDs). The coverage table has a row for each FR and NFR. P-RATE-01 is correctly marked as moved, never passed (T090).
- **E05 checks 3 to 5**: unhappy paths, grant and refusal pairs, the five fault types, the data class filter test (T079), the request id test (T080), and nothing lost on failure. All of these are unchanged and present.
- **E05 check 7**: T085 lists the person-run sandbox items, and T-PAR-01 is not run by an agent.
- **Human-owned files**: no task writes `.github/`, `governance/`, `prompts/`, `AGENTS.md` or `CLAUDE.md`. T003 installs nothing and changes no file.
- **Hashes**: `tasks.md` (`1b7dc64818c1`), `spec.md` (`14451bb4a028`), `plan.md` (`256ceaa829fa`), `test-strategy.md` (`544f625ca51a`) and `analysis.md` (`fa35f00f5a0c`, the same as the copy in the pack) match what the G4 pack and the Sources table state (**Observed**, `shasum`). The analysis reports `Critical Issues Count: 0` once.
