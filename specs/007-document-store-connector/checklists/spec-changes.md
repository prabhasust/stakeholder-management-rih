# Changes made to `spec.md` after G2 approval (F-007)

**Ready for review.** The spec was approved at G2 on 2026-12-03 at `9c2cb59cfb5a` with a note "Carry into the plan" (`governance/approvals/007-document-store-connector/G2.yaml`). Rows 1 to 7 apply that note and nothing else; rows 8 to 10 apply plan feedback 1. The current spec hash is in the plan's and the G3 pack's Sources tables; the spec is re-approved at G3. `check_gate.py --gate G2` reports G2 as STALE after these changes; that is expected at this gate (the F-005 precedent, `specs/005-record-store-connector-and/reviews/plan-review.md`). No requirement was dropped or loosened.

| # | Where in `spec.md` | Change | G2 note item | Why it could not be settled in the plan alone |
|---|---|---|---|---|
| 1 | Header, Status; "Gate status" | "Draft, for review at G2" replaced by the G2 approval and a pointer to this file | — | The spec's own text contradicted the approval |
| 2 | Clarifications: new section "G2 approval note" | Records that Q1 and Q3 to Q8 are confirmed (a person's decision) and lists where items 1 to 4 are applied | 1 to 4 | The spec holds the decisions it applies |
| 3 | FR-006; Story 2 scenarios 4 and 7; Edge Cases (two bullets) | A move across scopes runs in the order copy, CON-12 `applyLabels` on the new item, removal of the old item. A failed label call or removal leaves the old item as the one place and the new item unreachable; the move is not complete. Scenario 4's "moved, label not applied" now applies to a move within one library only. **Tightened** | 2 | Before, a failed label call after a cross-scope move would have been "moved, label not applied" with the new item reachable; the note forbids that |
| 4 | FR-035; Story 1 scenario 11; SC-013 | "Label not applied" applies to a store and a move within one library; across scopes a failed label call is a move not complete. **Tightened** | 2 | Same as row 3; the three places must agree with FR-006 |
| 5 | FR-003 | The parent record's scope and sensitivity are read by the calling hub service through CON-08 on the server and passed to CON-05; nothing comes from the browser; CON-05 adds no call to CON-08. **Tightened** (states where the value comes from) | 3 | The spec named the parent but not where its values come from, which is a trust question (threat model S-03) |
| 6 | "Assumptions and proposals" | The separate Q8 row is removed; the combined row "Q1, Q3 to Q8" now reads "Default, confirmed at G2" and keeps Q8's statement | 4 | Asked for by the note |
| 7 | "Sources used" | Adds `review/spec-feedback-2.md`, `review/impact.md` and `G2.yaml`; the review row now names pass 3 (current) with its hash | 1 | Asked for by the note |

## Changes made after plan feedback 1 (2026-12-03)

Plan feedback 1 (`review/plan-feedback-1.md`) accepts rows 1 to 7 above and re-approves them, and decides option (a) for the move that fails after the old item is removed: ring-fencing first, a file may be in no reachable place for a short time, never in two. Rows 8 to 10 apply that decision. **Tightened** means a rule is stricter; none loosens an approved requirement, but row 8 **replaces** the approved wording "never in neither" with the decided held state.

| # | Where in `spec.md` | Change | Feedback item | Why it could not be settled in the plan alone |
|---|---|---|---|---|
| 8 | Story 2 scenario 5; Edge Cases (move fails part-way) | "In exactly one folder, never in both and never in neither" becomes: never reachable in both folders; in no reachable place only in the held state (promotion failed after the old item was removed), where the hub shows the record as "moving", the move is repeated automatically with back-off within 840,000 ms then raised as `IncompleteMove` (F-008 event, F-006 alert), and no route returns the held item | 1 | The approved text said "never in neither"; the decision accepts a short held state |
| 9 | Story 2 scenario 7; FR-006 | The retry is no longer left wholly to F-006: the connector repeats automatically within 840,000 ms and then raises; FR-006 adds that a repeat tells "removed by an earlier try" from "wrong reference" by the move's own journal entry, never by a 404 alone; the "exactly one folder at every point" sentence is replaced by "never reachable in both" | 1, 2 | Changes who owns the first retry (the connector, not F-006) |
| 10 | SC-004; OI-04 (c); new Clarifications section "Plan feedback 1" | SC-004 states: at no step reachable in both; in neither only in the held state with status "moving"; the automatic repeat completes the move. OI-04 (c): F-006 holds the `IncompleteMove` and the alert; the automatic repeat is the connector's | 1 | The measure and the open item must match rows 8 and 9 |

## Changes made after plan feedback 2 (2026-12-03)

Plan feedback 2 (`review/plan-feedback-2.md`) re-approves rows 1 to 10. One row is added.

| # | Where in `spec.md` | Change | Feedback item | Why it could not be settled in the plan alone |
|---|---|---|---|---|
| 11 | OI-05 | The label tests no longer fall back to a stub of `applyLabels` and `readLabels`, nor to the F-008 branch: F-008 merges first and F-007 is built against its merged contract and labels mock. **Tightened** (removes a fallback) | 3 | The spec's own open item described the stub the feedback removes |

Items 3 to 7 of plan feedback 1 change no line of the spec: the delete guard (3) is in ADR-003, the port contract and T-MOV-11; contract lint (4) is in the plan's Constitution Check and the pack; the F-008 order (5), CR-F007-01 contract versions (6) and the confirmed defaults (7) are in `plan.md`.

**Not changed, on purpose**: the words "(assumed - pending review)" stay against each default in the body, with the Clarifications note saying they are confirmed. Rewriting every occurrence would be a larger edit than the note asks for.

Related files changed in this feature's directory, not the spec: every plan-stage file listed in `plan.md` "Project Structure", and `docs/architecture/architecture.md` (F-007 section).

## Changes made after tasks feedback 1 and 2 (2026-12-03)

Tasks feedback 1 and 2 (`review/tasks-feedback-1.md`, `review/tasks-feedback-2.md`, same text; product owner, also security lead and architect, under WVR-001) decide C1 by the order of authority (the baseline wins; no baseline change request), decide the audit mechanism for documents, and ask for Story 4 scenario 20 to be reworded. Rows 12 to 22 apply them and are re-approved at G4. **Changed** means an approved rule is replaced by the decided one; **Tightened** means a rule is stricter.

| # | Where in `spec.md` | Change | Feedback item | Why it could not be settled in the plan alone |
|---|---|---|---|---|
| 12 | Clarifications D3; new Clarifications section "Tasks feedback 1 and 2" | D3's "removal under the service's folder set-up role, not a user delete" is replaced: the removal is made as the signed-in user, never as the service. The new section records the C1, audit and scenario 20 decisions. **Changed** | 1, 2, 6 | D3 was a spec-level decision; only the spec can record that it was replaced |
| 13 | Story 1 scenario 8 | The only calls made as the service are folder set-up; the cross-scope removal is made as the signed-in user. **Tightened** | 1 | The scenario named the removal as a service call |
| 14 | Story 2 scenario 6 | A requester who may open both folders but may not remove files from the old folder gets "not permitted" (`forbidden`, reason `remove_not_permitted`) before anything is copied or moved. **Tightened** (new refusal) | 1 | A new acceptance outcome a test observes (T-MOV-13) |
| 15 | Story 2 scenario 7 | The removal is made as the signed-in user, after the `hubDocumentId` prefix check (second guard); the remove check runs before the copy and a refused requester gets no copy. **Changed** | 1 | The scenario stated the service removal |
| 16 | Story 3 introduction and scenario 3; Story 7 scenario 7 | Folder set-up is the only service operation; the written specification states the service permission for folder set-up only. **Tightened** | 1 | Both named the removal as a second service use |
| 17 | Edge cases ("A delete is asked for"; new bullet for a user who may not remove) | Removal made as the signed-in user inside the move; a user who may not remove is refused before any copy. **Changed** / **Tightened** | 1 | The edge case named the service |
| 18 | FR-001, FR-002, FR-006, FR-008, FR-011, FR-022 | FR-001 and FR-008: the service is used for folder set-up only. FR-002: the one removal is made as the requester. FR-006: removal as the signed-in user, prefix check kept as a second guard, remove check before the copy (or before a within-library move) with "not permitted" and no copy. FR-011 now matches (closes analysis H1). FR-022: the mock's rule list holds the remove check. **Changed** / **Tightened** | 1 | These requirements stated the service removal |
| 19 | FR-034; scope coverage FS-ACC-08 row | In simulated mode the documents mock records an audit event in the SYS-010 mock's per-run store, through the shared mock run, for every read, download, store, move step and label change, with the request id, in F-008's event shape, read through CON-12. **Tightened** (states the mechanism; closes analysis H2) | 2 | FR-034 said only that CON-12 meets FS-ACC-08; the simulated proof needed a source of events |
| 20 | Story 4 scenario 20; FR-020; scope coverage SIM-M365-03 row | The mock sends no change notifications because the connector subscribes to none (DEC-F007-09); it copies the delta read; the description says subscriptions are not copied and why. **Changed** (removes the conditional wording; closes analysis M4) | 6 | The scenario's conditional wording allowed two readings |
| 21 | Scope coverage rows CON-05 §3.2, SIM-CON-06, NFR-SEC-A11, MS-06/MS-08; actors row "Hub service identity"; touchpoints SYS-004 row; NFR table NFR-SEC-A11; "Assumptions and proposals" D3 row; OI-02 | Service identity: folder set-up only; the cross-scope removal uses the signed-in user's delegated permission (OI-01). OI-02 no longer covers a removal. **Tightened** | 1 | The tables repeated the service removal |
| 22 | Header Status; Gate status; Sources used | Records the tasks-stage change and adds the two feedback files with their hashes | — | Keeps the spec's own record true |

**Plan documents changed by the same feedback (re-approved at this gate, G4)**: `plan.md` (Constitution Check P5: contract lint deadline moved to G5; P6: user token for the removal, service for folder set-up only; DEC-F007-05: held-move field names follow F-006's approved plan, DEC-F006-21, `srih_incompletemove`), ADR-003 (service identity for folder set-up only; option C chosen for the removal), `contracts/document-store-port.md` (remove check, removal as the user, delete guard before the user's `deleteItem`), `contracts/document-store-graph.openapi.yaml` (`deleteItem` security: delegated user, not the service), `data-model.md` (DS-06 rewritten, DS-10 added), `mock-specification.md` (audit events into the SYS-010 per-run store; `readOnlyPersonas` setting; no change notifications), `connector-specification.md` (permissions), `threat-model.md` (S-01, T-03, E8 and a new elevation threat), `test-strategy.md` (T-MOV-13, T-ID-04, T-AUDIT-01, T-ID-03), and `docs/architecture/architecture.md` (Sequence 4: the removal as the user).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/approvals/007-document-store-connector/G2.yaml` | 2026-12-03 | `0120f0e3a905` |
| `specs/007-document-store-connector/spec.md` as approved | G2 | `9c2cb59cfb5a` |
| `specs/007-document-store-connector/review/plan-feedback-1.md` | 1 | see pack |
