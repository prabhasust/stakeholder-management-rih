# Open items: checklist items that needed a person's decision

Source: `requirements-quality.md`. **Ready for review.** After plan feedback 1 (`review/plan-feedback-1.md`, product owner under WVR-001, 2026-12-03) **no item is open**: all 14 that were open are ticked, each with the decision it rests on. This file keeps the options and the decision for the record, as `prompts/author-self-check.md` asks. The blockers were CHK001, CHK002, CHK003, CHK024 and CHK025.

## Decided by name in plan feedback 1

| Item | Decision | Where applied |
|---|---|---|
| CHK001 (blocker): refusal of a user with no role cannot be logged | **Item 2.** The backend service identity writes every entry, refusals included, append-only create (no update, no delete). Logging never depends on the caller's rights. Receipt `role`; test that the `no_hub_group` account's refusal is logged | plan "Backend design" step 3; data-model §7 AM-13, §8, §10 RS-15; T-LOG-10, T-LOG-11 |
| CHK002 (blocker): "every entry" against the 100-id cap and the 10,000 export cap | **Item 4, option B.** A request over 100 ids is split into linked entries so every id is held. The export pages with a continuation token; 10,000 is the page size, not a cap | data-model §8; contract `exportAccessReport`; DEC-F006-07, -15; T-LOG-14, T-EXP-02 |
| CHK025 (blocker): nothing stops a change removing every administrator mapping | **Item 5, option A.** AM-08 refuses a change that leaves no group mapped to `hub_administrator`; spec line added to FR-012 | spec FR-012; `spec-changes.md`; T-SET-07 |
| CHK010: configuration reads expose the group mappings | **Item 6.** `GET /api/v1/access/settings` stays administrator-only; the browser never receives mapping rows; only the BFF reads them to decide | data-model §3; contract; T-SET-06 |
| CHK031: self-grant covers role, scope, clearance and profile only | **Item 7, option A.** A change to `access.hiddenFields` or `access.ringFencedScopes` that would widen the acting administrator's own access through another role they hold is refused under AM-09; a second administrator makes it | data-model AM-09; spec FR-031; T-SET-08 |
| CHK035: documents of a moved record | **Items 8 and 13.** A named residual risk, owner F-007, carried to the next replanning; and F-006 holds an `IncompleteMove` against each Document, shown as `moving` | threat-model §5; data-model §13; ADR-006; T-SCH-06 |
| CHK024 (blocker): repair when the role mapping is unreadable | **Item 3 with item 14.** Option A (DEC-F006-10 confirmed), narrowed: in repair mode only restore the last saved valid version, or map the repair group to `hub_administrator` (AM-16) | data-model AM-16; spec FR-031; T-FC-03, T-FC-04 |

## Decided by item 14 on the recommendation previously recorded

Item 14 reads: "DEC-F006-01 to -18 are confirmed as proposed, except where items 1 to 12 change them." The feedback gives no separate answer for the seven items below, so each rests on the option this file recommended. **Reviewer note:** the product owner should confirm that item 14 was meant to cover them; if any answer is different, change this table and the line in `requirements-quality.md`.

| Item | Option taken | Why |
|---|---|---|
| CHK003 (blocker): "the larger synthetic set" has no checkable number | A: keep 43 (what exists); record 39, 45 and 43 in `accountCounts`; mark accounts beyond SIM §6.2 `outsideSim62` | No document lists the 45 by role; adding two invented accounts would add data nothing asks for. The tech lead confirms against SYN §5.3 before G4 |
| CHK027: repair entries beyond 50 | A: drop the oldest; the change-history gap check still flags it | Refusing a repair would contradict D5. The same queue now also holds general-read entries (AM-14) and a full queue fails closed for those |
| CHK028: how long the hub may run with the log unwritable | A: no target in this release; alerts F-008; production monitoring F-011 | No approved source sets one |
| CHK029: log retention and size | Keep A-07 (at least seven years); size under LIC-003 with the Dataverse solution feature | The compliance owner decides retention before G7 |
| CHK030: token with too many groups (overage) | A: configure the app registration to emit only groups assigned to the app; no Graph call; a change request to F-004 for the architect at G3 | Fails closed today, which locks out users in many groups |
| CHK036: timing differences | A: record as a residual risk in threat-model §5 | The simulated suite cannot test timing |
| CHK037: nine FRs with no success criterion | A: a scenario plus the named test is the criterion | Adding SC-020 onward needs a spec re-approval for no extra evidence |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/review/plan-feedback-1.md` | 2026-12-03 | `54e980eac309` |
| `specs/006-access-model/checklists/requirements-quality.md` | After plan feedback 1 | Not hashed |
