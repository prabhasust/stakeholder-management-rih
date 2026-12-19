# Impact of spec feedback 1 on other artifacts

Only the spec stage exists for F-045: there is no `plan.md`, `tasks.md`, checklist set or analysis to invalidate.

For the plan stage (carry forward, not decided here):

- The suggestion design is per viewer at open time. The plan must not add a job that reads people or issues with no user present (FR-006, NFR-SEC-A11).
- OI-F045-SVC (Catalogue owner and security lead) must be closed before the plan gate passes.
- The privacy-impact run (P-03) is a plan-gate item. REG-004 stays "to confirm".
- The receipt identifier input rule and the two-mocks source list need contract entries (input limits, refusal responses).
- Pack generator and answer key: the new FR-022 cases (rejection hides for everyone, later-added person or issue, wrong-form identifiers, administrator adding a real source).
- OI-02 stays open with its owners.
- `checklists/requirements.md`: still holds; no new `[NEEDS CLARIFICATION]` marker.

## Impact of spec feedback 2

Still only the spec stage exists; nothing to invalidate. For the plan stage:

- Receipt status is read through CON-16 only for a viewing user, at open time (FR-010, US3-4, US3-7). The plan must give no job, schedule or `tick` path a CON-16 call, and must keep receipt identifiers out of the no-user job's store access.
- The no-user watch read's exact set (reads CON-15, own watch items, own read position; writes watch items and read position) goes into the OI-F045-SVC request to the Catalogue owner and into the service identity's permissions.
- Receipt "last checked" time and failure message are new fields and states for the data model and contract.
- Concurrent accept/reject (US2-11) needs a one-decision-wins rule in the contract (error body for "already decided").
- Audit records (FR-014): refusal log, accepted link, rejected suggestion, receipt record need queryable shapes in the data model.
- Answer key and pack generator: new FR-022 cases (status change between openings, concurrent decision, portal fault modes on open).
- P-01 now lists the rejection-across-the-pair effect and US2-11 for the approver.

## Impact of plan feedback 1

`spec.md` is unchanged (approved at G2). Plan documents changed: `plan.md`, `data-model.md`, `research.md`, `cost-model.md`, `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `contracts/policy-watch-bff.openapi.yaml`, `contracts/policy-watch-ports.md`, `contracts/policy-watch-ui.md`, ADR-F045-03 and ADR-F045-04, `architecture/change-requests.md`, and `docs/architecture/architecture.md` section 32. Downstream:

- `tasks.md` and `analysis.md` do not exist yet. When written they must carry: failing tests T-SRC-01 (operational log, no hub row), T-RCP-08 to T-RCP-11, T-SUG-07 (lost race), T-SUG-10 and T-SPEED-02 to T-SPEED-05; the `statusNote` property and UI-F045-12; the store-call numbers 10 / 9 / 11 / 13.
- The spelling `receiptConsultationTitle` was already right in the contract and CR-F045-03; `data-model.md` section 5 now matches.
- The G3 pack's hashes, decisions and "Needs input" list are updated to the files as left.
- Open for people, not decided here: OI-F045-SVC (final Catalogue text in `change-requests.md`), P-03 and DEC-F045-03.

## Impact of tasks feedback 1

Edited: `tasks.md` (now 113 tasks, T112 and T113 added), `test-strategy.md` (rows T-HIST-01, T-SCHED-01, T-LIST-07 and the nine rows T-CTR-02, T-CALL-01, T-SET-01, T-PROB-01, T-HARNESS-01, T-NAV-01, T-SLOT-01, T-RCP-UNIT-01, T-KBD-01; T-SRC-01, T-SVC-01 and T-SPEED-02 reworded), `architecture/change-requests.md` (CR-F045-13 added; OI-F045-SVC marked done), `analysis.md` (re-checked, counts updated). The base is merged (19ea4778f, at 7c91569d4a): the Catalogue lists the watch read and DEC-F045-P03-CON16 exists.

Plan documents that now differ from their G3 approval, for re-approval at the code gate: `test-strategy.md`, `architecture/change-requests.md`. T112 will also change `privacy-assessment.md` and `plan.md`, and T113 `contracts/policy-watch-bff.openapi.yaml`, when built.

### SCR-F045-01: spec change request, for the G4 pack (spec re-approval)

`spec.md` is not edited here. DEC-F045-07 and DEC-F045-08 (plan, G3) narrow two spec statements, and the spec outranks the plan (A4 rule 1):

- FR-010 and US3-1 say a receipt status is refreshed each time a user opens it, or the list row that shows it. Under DEC-F045-07 a list request makes at most 10 CON-16 calls; receipts past the cap show their stored status and stored time as `not_checked`.
- FR-010 and US3-1 show the receipt identifier. Under DEC-F045-08 it is shown to Q4 roles only.

Both only restrict, so this is the restrictive choice. The approver re-approves the spec text, or confirms the plan wording stands, at G4 (human action H8 in `tasks.md`).

## Impact of PR feedback 1

Plan documents changed: `plan.md` (store-call budget row), `nfr-verification-plan.md` (budget table), `test-strategy.md` (T-SPEED-02, T-SPEED-05) and `contracts/policy-watch-bff.openapi.yaml` (shared fields written out per view, `additionalProperties: false`, `sort` description). The contract change keeps every property name and type; only the way the views are closed changes. A person re-approves them at the code gate. Other contracts: record-store 1.9.0 (version pins in two tests, one line in each SPEC). `spec.md`, `tasks.md` (ticks only) and F-013's and F-034's contracts are unchanged. The G5 and G6 packs now state the new ceilings.
