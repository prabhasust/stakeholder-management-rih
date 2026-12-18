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
