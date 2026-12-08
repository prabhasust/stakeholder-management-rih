# G6 pack — 041-saas-product-connector — prepared by agent for human review

**Needs input.** No task is open: T045 and the Phase 10 tasks (T050 to T057) are built. G5 is not approved, and the two decisions in section 5 are yours.

Approvers: product owner and tech lead (one person under WVR-001). Date: 8 December 2026. The agent approves nothing.

## Gate state

- `check_gate.py --gate G4`: fails only on G3 being stale for four plan documents the approved tasks told the implementer to update (`data-model.md`, `saas-bff.openapi.yaml`, `saas-ports.md`, `saas-product.openapi.yaml`) and on `tasks.md` (Phase 10 and ticks). Expected; a person re-approves.
- **G5 is not approved and nothing is merged.** The skill asks for merged G5 pull requests before convergence. This pack assesses the branch. Confirm that order, or approve G5 first (`G5-pack.md`).
- **No new converge pass was run in this round** (it applied feedback). Section 3 closes the findings of the earlier pass by their tests.

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/041-saas-product-connector/tasks.md` (all 57 ticked) | `59f4d01f66af` |
| `specs/041-saas-product-connector/uat.md` (draft, not run) | `583a82fe7a12` |

## 2. Summary

1. The connector, mock, entry point, routes and jobs are built and work in simulated mode.
2. **Nothing can be sent today**: no data class is approved, no hub record can be read for a send, live is refused.
3. The earlier constitution gap is closed: the send filter reads the ring-fenced scopes from the running hub (T050).
4. Only 502, 503 and 504 are tried again, as FR-013 says (T051).
5. The pack is at `2.14.0` and every seed carries it (T045).

## 3. Convergence findings, now

| Task | Earlier gap | Now | Shown by |
|---|---|---|---|
| T045 | pack not raised (High) | closed | T-SEED-06; seed review records GEN-020, GEN-009-R10 |
| T050 | ring-fence change not seen (Critical) | closed | T-SEND-05 |
| T051 | every 5xx retried (High) | closed | T-FLT-08 |
| T052 | own limit counted as product failure | closed | T-FLT-09 |
| T053 | webhook address not in simulation settings | **decided**: stays in the probe's plan file | product owner, convergence feedback 1 |
| T054 | settings variables not read | closed | T-SET-01 |
| T055 | mock lost query values and unread bodies | closed | T-MCK-05 |
| T056 | older copy of a record kept | closed | T-READ-05 |
| T057 | retry spread wrong | closed | T-FLT-10 |

### Requirement coverage

All evidence is **simulated mode**. "Met" means a test of this feature passes against the mock.

| IDs | Status | Note |
|---|---|---|
| FR-001 to FR-008 | met | |
| FR-009 | met, with the T053 decision | the approved text still says the address is in the simulation settings |
| FR-010 to FR-013 | met | Send half of IT-64 stays Partial (OI-01). Nothing survives a restart (accepted, DEC-F041-06) |
| FR-014 | met | A screen for it is F-047 |
| FR-015 to FR-024 | met | Live and sandbox are refused |
| NFR-001, NFR-003, NFR-004 | met | NFR-003 locally; CI is not run |
| NFR-002 | partial | headroom needs a named product (F-036) |
| SC-001 to SC-004, SC-006 to SC-010, SC-012 | met | SC-001 (a) and (b) in simulated mode |
| SC-005 | met | an outage of three job runs needs a person's send-back (accepted at G3) |
| SC-011 | met only with a plan file | a plain `npm run probe` says `not-run` (accepted in plan reviewer note B5) |
| Stories 1 to 6 | met | Story 2 s9 as FR-009 |
| Extra behaviour | none that needs a change request | the optional `jobCircuits` setting and the fail-closed defaults are in `implementation-notes.md`, "Decisions taken by default" |

## 4. Review and check results

No independent review (E04, E08, E10, E13) was run by or for this build. Accessibility does not apply: no screen.

**Observed**, 8 December 2026: build, lint, type check, generate, validate, reconcile, traceability, residency and Graph scopes pass. Full suite: 976 files pass and 4 fail on time limits. Browser smoke set: 1 fails on a time limit. All five files passed when run again, **two of them only on the second re-run**; the table is in `G5-pack.md` section 4.

**Not run**: gitleaks, Spectral, speed runs (WVR-PERF-01), `uat.md`.

### A person must still run in sandbox (NFR-INT-11)

Nothing can run now: there is no vendor test system (SIM Q11). Once a product is named, `sandbox-handoff.md` lists: interface parity, limits, signature scheme, idempotency, processing location, **access evidence** and errors. No access rule is proved by this feature; the mock is early warning only. AI behaviour, report security and Microsoft platform limits do not apply.

## 5. Decisions and open points

| Item | Owner |
|---|---|
| **Decide**: do the second re-runs count under DEC-TEST-LOAD-01? | Product owner |
| **Decide**: feedback 2 says support can send a stopped send back; it cannot (`409`). Accept "ask for a new send", or raise a change request | Product owner |
| Re-approve the four stale plan documents and `tasks.md`; approve G5 | Product owner |
| Amend FR-009's wording for the T053 decision; `quickstart.md` pack version | Architect |
| Accept the edits to F-006's, F-009's and F-012's contract files (`G5-pack.md` section 1) | Product owner |
| DC-02 must name `customFields` | Compliance owner |
| Durable stores, a reader of hub records and a way to act for the requesting user at delivery, before any hosted run | Architect |
| gitleaks, Spectral; run `uat.md` | A person |

## 6. Changes since the last approval

First G6. Since the earlier draft of this pack: T045 and T050 to T057 built.

## 7. Agent self-check

- This round changed one test file, `tasks.md` (one tick), the run book, `uat.md`, the implementation notes, the impact note and the two packs. No product code, plan or spec change.
- No subagent. Synthetic data only. No injection suspect.

## 8. Recommendation (the agent's, not a decision)

**Approve G5, then G6**, if you accept both points in section 5. Have the Phase 10 code reviewed independently first.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | G2 + conditions | `4a54f5d4722f` |
| `specs/041-saas-product-connector/plan.md` | G3 | `59acaee4a242` |
| `specs/041-saas-product-connector/data-model.md` | updated at implement | `52c930ef898d` |
| `specs/041-saas-product-connector/contracts/saas-ports.md` | updated at implement | `a2656b202198` |
| `specs/041-saas-product-connector/test-strategy.md` | tasks and convergence feedback 1 | `b695ce57fe19` |
| `.specify/memory/constitution.md` | 1.4.0 | `78ee5719561f` |
