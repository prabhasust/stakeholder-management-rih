# Mock specification (D15) — portal mock (SYS-023)

**Folder**: `mocks/sys-023-consultation-portal/` (test code only; never deployed). **Mock version**: 1.0.0. **Copies**: SIM v1.5 §5.5 portal row, because no real portal is approved (SIM Q7); reviewed when one is. **Contract**: `contracts/consultation-portal-mock.openapi.yaml`. **Mounted**: mock-control router prefix `/gov` (ADR-F037-01). **Status**: Proposal for G3.

Files: `index.ts` (`mountConsultationPortalMock`), `routes.ts`, `state.ts`, `portal-engine-intake.ts`, `description.ts`.

## State per run

Built from seed `sys-023`: the seeded submissions with receipts, statuses and re-based `lodgedAt`. Also holds the consultation ids and titles it accepts lodgings against, taken from the `consultation` pack items named by the seed's submissions and by the pack's consultations (read from the generated seed at build time, not from SYS-013 at run time). Lodgings made during the run are added. Reset returns to the seed.

## Business rules it applies

| Rule | Behaviour | Source |
|---|---|---|
| PP-01 | `getSubmissionReceipt` only for `MOCK-PORTAL-SERVICE-PERSONA`; any other persona 403; a foreign token 401 | FR-023 |
| PP-02 | `lodgeSubmission` only for a seeded hub user's token of this run; any fixed persona, the CON-16 identity included, gets 403 `hub_identity_lodging_refused`, written to the request log as a refusal | FR-006, FR-020, IT-127 |
| PP-03 | A lodging gets `receiptId` `RCPT-` + 8 characters from the run's seeded random source, `lodgedAt` = simulated now, `status` `received`; it keeps the lodger's scope, General, the lodger as responsible person, and `MOCK-PORTAL-SERVICE-PERSONA` as its only viewer | FR-025, Q2 |
| PP-04 | Lodging at a closed consultation is recorded as `received` | edge case |
| PP-05 | A lodging for an unknown consultation → 404 | contract |
| PP-06 | The same `x-request-id` lodged twice keeps one receipt and answers with it | duplicate mode, DEC-F037-07 |
| PP-07 | `setSubmissionStatus` only with a `MOCK-TEST-PERSONA` token; forward moves only (`received` → `under_review` → `closed`), else 409 | P-07 |
| PP-08 | Text must carry "SIMULATED DATA – NOT A REAL COMMUNICATION"; otherwise 400 | SIM-DAT-09 |

## Fault modes

As the feeds mock, on `lodgeSubmission` and `getSubmissionReceipt`; `bad_data` sends the `FAULT-SYS-023-MALFORMED` payload; `duplicate` delivers the lodging twice (PP-06). Never on `setSubmissionStatus`.

## Scenario engine intake

`user.action` with action `lodge-submission` for `SYS-023`: lodges the step's item (a `submission` pack item's `realInterfaceForm`) as the step's `user`, who must be a seeded hub user; otherwise 422 `event_refused`. The receipt is in the run state, so CON-16 can read it (US3-6).

## What it leaves out

Drafts and review comments (content type 13, OI-05), attachments, a consultations interface (Decision Q1), withdrawal.

## Status view and request log

As the feeds mock. The request log separates writes by origin (`seeded_user`, `scenario_engine`, `refused`), so a full run can show no write from the hub (T-LDG-03, SC-003).

## Sources used

See `plan.md` "Sources used".
