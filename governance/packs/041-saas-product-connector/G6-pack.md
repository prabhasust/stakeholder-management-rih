# G6 pack — 041-saas-product-connector — prepared by agent for human review

**Blocked.** Not converged: eight tasks appended (T050 to T057), T045 is still open, and G5 is not approved.

Approvers: product owner and tech lead (one person under WVR-001). Date: 8 December 2026. The agent approves nothing.

## Gate state

- `check_gate.py --gate G4`, before the append: failed only on G3 being stale for four plan documents the approved
  tasks told the implementer to update (`data-model.md`, `saas-bff.openapi.yaml`, `saas-ports.md`,
  `saas-product.openapi.yaml`). Expected at this stage.
- After the append, G4 is also stale because `tasks.md` gained Phase 10. **A person re-approves G4 before T050 to T057
  are built.**
- **G5 is not approved and nothing is merged.** The skill asks for merged G5 pull requests first. This run went ahead,
  as earlier convergence runs did (F-009, F-051), and assessed the branch. Confirm that order, or reject this pack and
  converge again after G5.
- A snapshot commit (`1751f358`, 17:25) was made by something other than this run while it worked. The agent made no
  commit. Step 1 of the T045 stop note ("commit the F-041 work") looks done; check before merging the base.

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/041-saas-product-connector/tasks.md` (ticks and Phase 10) | `2a6236cb585b` |
| `specs/041-saas-product-connector/uat.md` (draft, not run) | `4578f83119c7` |

## 2. Summary

1. The connector, mock, entry point, routes and jobs are built and work in simulated mode.
2. **Nothing can be sent today**: no data class is approved, no hub record can be read for a send, live is refused.
3. One gap breaks a constitution rule: the send filter does not see a change to the ring-fenced scopes (T050). No data
   can leave because of it today, but it must be fixed before any class is approved.
4. One gap contradicts FR-013: every server error is retried, not only 502, 503 and 504 (T051).
5. The pack version is not raised (T045), so FR-022 and SC-012 are not met.

## 3. Convergence findings

Found by reading the code. No new test was written or run to reproduce them.

| Task | Gap | Severity | Source | Evidence |
|---|---|---|---|---|
| T050 | contradicts | **Critical** | Constitution P7; data-model §3 | `scripts/simulated-saas-services.ts:45` reads ring-fenced scopes from `data/synthetic/seeds/sys-006.json`, so a settings change in the running hub is not seen |
| T051 | contradicts | High | FR-013 | `connectors/shared/errors.ts` maps any status from 500 to `unavailable`, which is retried; `CON-23.md` was edited at T047 to say "any 5xx" |
| T052 | contradicts | Medium | data-model §7 | `connectors/saas-product/resilience.ts` counts `throttled`, including the hub's own limiter, as a product failure. A long wait for the limiter can also end as `timeout` and call afterwards (Inferred) |
| T053 | partial | Medium | FR-009 | webhook door address is `null` in `sim-local.json`; needs a decision (plan defect, already in the G5 pack) |
| T054 | partial | Medium | FR-015; data-model §7 | the started system uses fixed simulated settings; `saasSettingsFromVariables` is called only by tests, and nothing reads `SAAS_WEBHOOK_*` |
| T055 | partial | Low | FR-019 | `mocks/saas-product/server.ts` records body fields only; query values, over-size and non-object bodies are lost |
| T056 | partial | Low | data-model §1 | a repeated `productId` keeps the last copy in reply order, not the latest change |
| T057 | partial | Low | data-model §7 | retry jitter is "up to half the wait", not ratio 0.2 |
| T045 (open) | missing | High | FR-022, SYN-SEED-04, SC-012 | pack not raised; two review records are a person's. No new task added |

### Requirement coverage

All evidence is **simulated mode**. "Met" means a test of this feature passes against the mock.

| IDs | Status | Note |
|---|---|---|
| FR-001 | partial | T056 |
| FR-002 to FR-008 | met | |
| FR-009 | partial | T053 |
| FR-010 | partial | T050. Send half of IT-64 stays Partial (OI-01) |
| FR-011, FR-012 | met | |
| FR-013 | partial | T050, T051, T052, T057. Nothing survives a restart (accepted, DEC-F041-06) |
| FR-014 | met | A screen for it is F-047 |
| FR-015 | partial | T054. Live and sandbox are refused |
| FR-016 to FR-018 | met | CON-23.md changes again with T051 |
| FR-019 | partial | T055 |
| FR-020, FR-021, FR-023, FR-024 | met | |
| FR-022 | partial | T045 |
| NFR-001, NFR-003, NFR-004 | met | NFR-003 locally; CI is not run |
| NFR-002 | partial | headroom needs a named product (F-036) |
| SC-001, SC-002, SC-003, SC-004, SC-006 to SC-010 | met | SC-001 (a) and (b) in simulated mode |
| SC-005 | partial | T050; an outage of three job runs needs a person's send-back (accepted at G3) |
| SC-011 | met only with a plan file | a plain `npm run probe` says `not-run` (accepted in plan reviewer note B5) |
| SC-012 | missing | T045 |
| Story 1 s1 to s7, Story 2 s1 to s8, s10, s11 | met | |
| Story 2 s9 | partial | T053 |
| Story 3 s1 to s8 | s1, s7 partial (T050, T051); the rest met | |
| Story 4 s1 to s15, s17 | s3 partial (T055); the rest met | |
| Story 4 s16 | missing | T045 |
| Story 5 s1 to s5; Story 6 s1 to s11 | met | |
| Extra behaviour | none that needs a change request | the optional `jobCircuits` setting and the fail-closed defaults are recorded in `implementation-notes.md`, "Decisions taken by default" |

## 4. Review and check results

No independent review (E04, E08, E10, E13) was run by or for this pass. Accessibility does not apply: no screen.

**Observed** in this run, 8 December 2026:

| Check | Result |
|---|---|
| `npm run build`, `lint`, `type-check` | pass |
| `npm test -- saas- background held-aside served-contracts door-inventory foundation-scan --maxWorkers=3` | 60 files, 365 tests pass |
| `check_traceability.py --stage converge` (before and after the append) | pass |
| `check_residency.py` | pass, 12 unrecorded locations of other systems |
| `check_graph_scopes.py` | pass |

**Not run** in this run: the full suite, the browser set, gitleaks, Spectral, speed runs (WVR-PERF-01). The build's
last full run is recorded in `implementation-notes.md` as 852 files passing and 5 failing, put down to ports 3000 and
5173 being in use and to timing under load. That was not re-checked here, so the full suite is **not** shown green.

### A person must still run in sandbox (NFR-INT-11)

Nothing can run now: there is no vendor test system (SIM Q11). Once a product is named, `sandbox-handoff.md` lists:
interface parity, limits, signature scheme, idempotency, processing location, **access evidence** and errors. No access
rule is proved by this feature; the mock is early warning only. AI behaviour, report security and Microsoft platform
limits do not apply.

## 5. Assumptions and open points

| Item | Owner |
|---|---|
| T053: accept the plan-file address (amend FR-009) or change F-043's guard | Architect |
| T045: merge the base, raise the pack version, write the two directory seed review records | Repository owner |
| Re-approve the four stale plan documents, and G4 with Phase 10 | Product owner |
| Accept the edits to F-006's and F-012's contract files (G5 pack §1) | Product owner |
| DC-02 must name `customFields` | Compliance owner |
| Durable stores and a reader of hub records before any hosted run | Architect |
| gitleaks, Spectral, full suite; run `uat.md` | A person |

`test-results/debug-t016.txt` and `register-duplicate-timing.json` are untracked output of tests that are not F-041's.
Leave them out of commits. A temporary debug test, `tests/unit/zz-debug-t016.test.ts`, was committed by F-014 and
writes the first; its own header says it should have been deleted.

## 6. Changes since the last approval

First G6.

## 7. Agent self-check

- Wrote only: the Phase 10 section of `tasks.md`, `uat.md` and this pack. No code, plan or spec change.
- `check-prerequisites.sh` did not run (the command it was part of needed approval); the paths came from the feature
  folder directly.
- Hooks: `before_converge` names `speckit.govgates.check` (G4). Its check was run as `check_gate.py` (see Gate state)
  rather than through the skill, and read only after the assessment. No `after_converge` hook.
- No subagent. Synthetic data only. No injection suspect.

## 8. Recommendation (the agent's, not a decision)

**Do not approve G6.** Decide T053, re-approve G4, build T050 to T057 and T045, run the full suite, then converge
again. T050 and T051 matter most.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | G2 + conditions | `4a54f5d4722f` |
| `specs/041-saas-product-connector/plan.md` | G3 | `59acaee4a242` |
| `specs/041-saas-product-connector/data-model.md` | updated at implement | `a7b5abc49687` |
| `specs/041-saas-product-connector/contracts/saas-ports.md` | updated at implement | `1ac6078cb1cb` |
| `specs/041-saas-product-connector/test-strategy.md` | G3 + tasks feedback 1 | `f0294415f9fc` |
| `.specify/memory/constitution.md` | 1.4.0 | `78ee5719561f` |
| `governance/packs/041-saas-product-connector/G5-pack.md` | implement run | `2e439f0ccfea` |
