# Independent review: pr gate

Pass: 1

Blocking findings: 1

Gate state first (Observed, `check_gate.py --gate G4`): G3 STALE for `plan.md`, `data-model.md`, `contracts/capture-bff.openapi.yaml` and `contracts/capture-screens-ui.md`. T002 and T003 told the implementer to update them, so this is expected. G4 STALE because `tasks.md` changed by more than ticks (Phase 15 and T087 appended). A person re-approves both at this gate.

## Blocking
- `tests/performance/bundle-size.test.ts:17` and `specs/018-capture/tasks.md` T087 (also T020, T084, T086): first-load JavaScript is 174,097 bytes gzip against the F-010 budget of 173,532 (565 over, NFR-PERF-02). I ran `npm test -- tests/performance/bundle-size.test.ts` and it failed with `expected 174097 to be less than or equal to 173532` (Observed). A requirement is broken and no one has decided the route: the budget is an approved threshold and the shell is another feature's code. The implement notes record that moving the Home card to on-demand loading did not help. The base-only size was never measured, so it is not known how many bytes belong to F-018. Because of this, T020, T084, T086 and T087 stay unticked and the whole-suite criterion is not met. Fix: a person decides first. Either measure a base-only build and slim F-018's first-load code (`capture-registrations.tsx`, `capture-sign-in.tsx`, the menu entry in `Shell.tsx`, `UserMenu.tsx`, `BottomBar.tsx`), or raise the budget by 565 bytes with an ADR and a G3 change request. Then re-run the suite with `--maxWorkers=3` and tick T020, T084, T086 and T087.

## Worth fixing
- `test-results/interaction-store-calls.json` (modified) and `test-results/capture-performance.json` and `test-results/register-duplicate-timing.json` (untracked) are test run output left in the tree. Do not commit them with the feature, or record why they are kept.
- `specs/018-capture/tasks.md` T087 was added in "Phase 15: Convergence". AGENTS.md says the implementer changes `tasks.md` only to tick boxes, and anything else goes in `implementation-notes.md`. G4 re-approval covers it. Name it in the approval.
- `governance/packs/018-capture/G6-pack.md` §3 calls T086's evidence "Inferred from notes". Re-run `start-command` fr_001, fr_002 and `tls-web-dev-server` on a quiet machine, as T086 says, so it becomes Observed.
- Per the waiver, the full `npm test` and the browser set are due once in the round that writes the G5 pack. The notes show one whole run (9,852 tests, 5 failed, then fixed on re-run). A clean final whole run is not recorded. This is the same fix as the blocking item.
- Gate packs and notes record DEC-F018-05, DEC-F018-13, DEC-F018-27 and OI-02 as open, with the interim restrictive builds (see below). The approver should read them as accepted limits, not as finished decisions.

## Assumed defaults for the approver
| Item | Default built |
|---|---|
| DEC-F018-27, opt-in row labels | Matching built and shipped off |
| DEC-F018-05, one-event read without opt-in | A save of a meeting that is not opted in is refused |
| DEC-F018-13, office.js | `saveToCaptureInbox` only; no add-in |
| OI-10, owner-only rule | Rule in F-006 and RS-21 in the mock, narrowing only |
| Pack version | 2.15.0, set by the coordinator under DLG-001 (the plan says 2.13.0) |

## Checked and found sound
- Build, type check and `npm test -- tests/unit/capture-pack.test.ts` (64 tests) pass (Observed). Lint, the security scan, the residency check and the graph-scope check were not re-run by me. The notes give lint, residency (0 problems) and graph scopes (0 problems) as passing, and gitleaks as run by the coordinator with no leaks. These are Inferred from the notes.
- `pack.json` reads 2.15.0 and the pack tests pass, so the "every seed records the new pack version" check is green.
- `CALENDAR_MATCHING_SWITCHED_ON` is `false` (`services/bff/src/capture/calendar-matching-switch.ts:6`), and no `readChosenEvent` or office.js code exists in the capture source. Only documentation text mentions the add-in.
- No file under `services/bff/src/capture/` names a role.
- No human-owned file differs between the base merge (`28e30c66`) and HEAD (checked for AGENTS.md, CLAUDE.md, `.github`, the baseline, standards, harness, semantics, `.claude`, `.specify/memory`, and the scanner configs).
- Spectral is recorded as 0 errors and gitleaks as no leaks, both run by the coordinator.
- Traceability passes after the release-notes carrier test. The six carried ids each have a named carrier.
- Contract replies are validated structurally with Ajv, and the plant test shows it fails on an undeclared property.
