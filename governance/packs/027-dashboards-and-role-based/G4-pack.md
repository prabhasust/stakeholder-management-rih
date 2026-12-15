Ready for review

# G4 pack — 027-dashboards-and-role-based — prepared by agent for human review

For the tech lead (the G4 approver; held by the product owner under WVR-001, delegated to the coordinator under
DLG-001). The QA lead is consulted. First prepared 2026-12-10 by the analyze agent (role B07); updated the same day after tasks feedback 1.

**Recommendation in one line:** the five blocking findings and the worth-fixing items are fixed in `tasks.md`; approve G4 if you agree with the decisions below.

## 0. What needs your decision

Critical Issues Count: 0 (0 high, 0 medium; three low stay with a person). Detail: `specs/027-dashboards-and-role-based/analysis.md`, "Resolution after tasks feedback 1".

| Finding | Fixed how |
|---|---|
| H1 (T003 edits `spec.md`) | T003 removed. SCH-07 is an open item in `checklists/open-items.md`; a person applies it to `spec.md` at the code gate. The plan governs the build |
| H2 (T001 fails on a missing 503) | 503 added to `getDashboardsAccess`. **Plan-document update**: `contracts/reports-bff.openapi.yaml`, re-approved at the code gate |
| H3 (files and board pack not swept) | New T072 runs the four sweeps over xlsx, docx, pptx and the board pack; T027 checks `leftOut` against the key |
| H4 (pictures) | T045 moved to Phase 12 after T051, T057 and T061, with all 22 pictures |
| H5 (completion order) | Key before T013; T021 before T020; new T070 and T071 after the export routes; "passes once T0nn lands" elsewhere |

**Decisions for you (assumed defaults, pending review):** (1) OI-F027-07: commitments shown as counts by state only. (2) Spectral "not run" unless installed. (3) The second `T-FLT-07` is `T-FLT-09`. (4) T050 follows F-006's `Idempotency-Key` rule (a repeat returns the first reply) and keeps no file; the one **PROPOSAL** is that a repeat of a successful export returns the first status and request id without the file. (5) New test id `T-PV-05` for "This list is no longer available" (T053).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/027-dashboards-and-role-based/tasks.md` | `51ee6336b01bcb6a87da0b9e64f2e87c7c869a0be45e591d2c2db9fb16e38a64` |
| `specs/027-dashboards-and-role-based/analysis.md` | `45315f60de38b296b2216bb0a213ad84f646f0312ec411ace14cc1a19f792709` |
| `specs/027-dashboards-and-role-based/contracts/reports-bff.openapi.yaml` (changed: 503 on `getDashboardsAccess`) | `8a893a86ac3e2b88312c0c661dfc25e174a435031800cb91eb422b2a39836bc2` |
| `specs/027-dashboards-and-role-based/checklists/open-items.md` (SCH-07 row added) | `93843c2a9678d9aeb2f6257482ef1038fb2b9d30953586fc5a1c4e95fdbdb802` |

**Plan documents updated at this gate** (re-approve at the code gate): `contracts/reports-bff.openapi.yaml` (503 line), `checklists/open-items.md` (SCH-07). Not edited, with the reason: `spec.md` (G2 would go stale; SCH-07 waits), `plan.md`, `traceability.md`, `test-strategy.md`: see `review/impact.md`.

**Plan-stage files the tasks build from** (**Observed**; this replaces the stale hashes in the G3 pack, G3 carry-in 3):

| File (under `specs/027-dashboards-and-role-based/`) | SHA-256 (12) | Matches its approval? |
|---|---|---|
| `spec.md` (unchanged) | `ca88d6843ace` | Yes (G2) |
| `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `threat-model.md`, `cost-model.md` | `1072cebf59e4`, `f256ae58079e`, `c7ca9623313c`, `b30a27090166`, `30db1caa451f`, `04aa8fbabcf5` | Yes (G3) |
| `contracts/reports-bff.openapi.yaml`, `reports-powerbi.openapi.yaml`, `reports-port.md`, `reports-seed.schema.json`, `reports-answer-key.schema.json`, `dashboards-ui.md` | `8a893a86ac3e` (was `bd7f91d587b9`, 503 line added), `d14129ae9337`, `eb49e22cc1d2`, `5b5e584a869d`, `d3a6ac84fe4a`, `4eabd6eb9516` | The first differs from G3 by the one line above; the rest yes (G3) |
| `test-strategy.md`, `connector-specification.md`, `mock-specification.md`, `architecture/change-requests.md`, `ring-fencing-residency.md`, `privacy-assessment.md`, `nfr-verification-plan.md` | `20fcd74635c0`, `1cd41455d636`, `145163d393f7`, `8a40b4850fac`, `96a897d666d5`, `20681152df18`, `751b98899234` | Not listed in G3.yaml |
| `docs/architecture/architecture.md` (repository root) | `abd0dd94a330` | Not listed in G3.yaml |

## 2. Summary in five lines

1. 71 tasks in 12 phases (69 accepted as for F-025, not split; T003 removed, T070 to T072 added): contracts, seed, answer key, reports mock, connector, server, screens, export, personal views, faults, closing.
2. The order is mock before connector, and the access check before any screen. The first useful point is the end of Phase 8 (Stories 1, 2 and 3 together).
3. All 54 requirements have a task, and the traceability check passes (**Observed** after the changes).
4. No finding is open at high or medium. No design change was needed.
5. Simulated mode only: no tenant, no new package, no live connector.

## 3. Trace coverage

- FR-001 to FR-049 and NFR-001 to NFR-005: each has at least one task. IDs missing: none.
- SC-001 to SC-014: each maps to a test task; SC-001, SC-003 and SC-004 now also by T072 (files and board pack).
- G3 carry-ins: 1 is an open item for a person at the code gate (SCH-07; not a task), 2 is in T005, 3 is done in section 1.

## 4. Review results

- Analyze (re-run after feedback): 0 critical, 0 high, 0 medium; L5, L6, L7 with a person.
- Plan review: pass 3, 0 blocking (`reviews/plan-review.md`).
- Independent tasks review (E05) pass 1 (`reviews/tasks-review.md`): 5 blocking, all addressed here; a pass 2 is for the coordinator to arrange.

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| SCH-07: apply to `spec.md` and re-approve | Coordinator | Code gate (G5) |
| Re-approve the plan documents listed in section 1 | Coordinator | Code gate (G5) |
| OI-F027-07 concept 04 not in this checkout; `tasks.md` proposes going ahead without it | Coordinator | G4 |
| Spectral lint (DEC-F027-11); E09 of the pack text (OI-F027-05); sensitive rows to the reporting service (OI-F027-08) | Tech lead; coordinator; product owner as security lead | G5 |
| Power BI permission (OI-01), region (OI-02), vendor facts (DEC-F027-10) | Security lead; architect | Before the first sandbox run |
| Q1 option B or C (OI-09) | Product owner | Later, by change request |

## 6. Changes since last approval

`tasks.md` and `analysis.md` are new. One G3-approved file changed: `contracts/reports-bff.openapi.yaml` (503 line on `getDashboardsAccess`); `checklists/open-items.md` gained the SCH-07 row. No G2-approved file changed (`spec.md` is untouched, which is why G2 stays valid).

## 7. Agent self-check

- Followed A1, A4 and A6. This round edited `tasks.md`, `analysis.md`, `analysis-report.md`, this pack, `review/impact.md`, `checklists/open-items.md` and one line of `contracts/reports-bff.openapi.yaml`, as the feedback asked. `spec.md` and `plan.md` were not edited.
- **Observed** (this round): `check_traceability.py --feature 027 --stage tasks` PASSED; hashes in section 1; 71 task lines in `tasks.md`. `check_gate.py` was not re-run this round (applying feedback is not gated). Earlier, **Observed**: `check_gate.py --gate G3` and `--baseline` PASSED.
- **Not run**: `.specify/scripts/bash/check-prerequisites.sh` (permission denied; the feature came from `.specify/feature.json`). Build, test, lint, type check, scan, residency and graph scopes (no code at this stage).
- `.specify/extensions.yml` has no analyze hook. Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Approve G4. Carry the contract line, SCH-07 and the `plan.md`, `traceability.md` and `test-strategy.md` tidy items to the code gate.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/analysis.md` | updated after tasks feedback 1 | `45315f60de38` |
| `specs/027-dashboards-and-role-based/tasks.md` | after tasks feedback 1 | `51ee6336b01b` |
| `governance/approvals/027-dashboards-and-role-based/G2.yaml` | 2026-12-10 | `4a1eab019bd0` |
| `governance/approvals/027-dashboards-and-role-based/G3.yaml` | 2026-12-10 | `792a2e91d668` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not hashed |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
