# Impact of PR feedback 1 (pr gate) on other artifacts

Applied from `review/pr-feedback-1.md`. The agent changed code, tests, the documents mock, the F-008 `sys-010` mock (one hook), the F-043 probe runner, `implementation-notes.md`, `tasks.md` (ticks only) and the G6 pack. Every item is listed in implementation notes §9.

- **This feature's plan documents are now behind the code** (not edited; a person updates them or accepts the notes at the code gate):
  - `mock-specification.md`: does not list the new `lateReply` run setting, or that `slow` now still applies a write after the caller leaves. `mocks/document-store/SPEC.md` says both.
  - `test-strategy.md`: T-FLT-02 now means "the write landed once, and the repeat answers `stored`"; the T-MCK-09 note does not mention the late-reply cases.
  - `connector-specification.md` §5: does not say what happens when both the list item fields update and the label call fail (the fields failure is returned; implementation notes §9, Reviewer note), or that kept extra fields are now checked against `ListItemFields` (name pattern, value type and length, at most 20).
  - `connector-specification.md` move section: does not say that a 404 after this call's own DELETE means "removed", or that a timed-out copy is repeated only after looking for the staged copy.
- **Security lead / tech lead (H-items):** Spectral lint of the OpenAPI contract moves to G7 (tech lead); OQ-F007-LOWER: SYS-010 refuses to lower a label without a justification, so a move from a higher to a lower sensitivity cannot apply its label as built. A decision is needed (options in implementation notes §8).
- **F-008** (merged): its `sys-010` mock gains `registerRunCreatedDocument`, so a file the documents mock creates in a linked run can be labelled. Additive; F-008's tests pass in the full run (**Observed**).
- **F-043** (ring-fence probe): `npm run probe` now also runs the four document doors and writes a separate `<id>.document-doors.json` report; the main `ProbeReport` (28 attempts, `additionalProperties: false`) is unchanged. A failing document door makes the run fail.
- **F-006**: the documents gateway now sends the security event and raises the alert independently, and logs a failure of either; a failed alert no longer hides the held move's journal. No interface change.
- **F-018, F-024**: an extra field whose name or value is not plain is now dropped and named, as before for data classes; their plans must expect this.

# Impact of convergence feedback 1 and 2 (convergence gate) on other artifacts

Applied from `review/convergence-feedback-2.md`, which repeats `review/convergence-feedback-1.md` word for word (applied once; an earlier run had started item 2 in the mock and contract, and this run finished it).

- **F-008** (merged): `contracts/pack-additions.schema.json` `documentLabelItems.driveId` and `itemIdInDrive` widened (CR-F007-02, additive: the old forms still pass). F-008's generated `sys-010` seed, pack additions and connector answer key now carry `drive-{scope}` and `sim-{itemId}`. F-008's own tests pass (**Observed** in the full run). F-008's G3 is re-approved at this feature's code gate.
- **F-048**: `contracts/local-pack.schema.json` `documentLabel.driveId` and `itemIdInDrive` widened the same way (additive). **Reviewer note:** the feedback names `itemIdInDrive` only; `driveId` had to widen too, or the regenerated pack would fail F-048's contract (implementation notes §3). F-048's contract file is re-approved at this feature's code gate.
- **F-010** (not merged): holds `GEN-005`. This branch's regenerated directory generation is also numbered `GEN-005` (review `pending`) until the coordinator merges the base after F-010 and regenerates (`GEN-006`). No review record was written by the agent.
- **This feature's plan documents changed** (re-approved at this gate): `contracts/document-store-graph.openapi.yaml` (1.1.0, `updateListItemFields`), `mock-specification.md`, `connector-specification.md` (§3, §5), `test-strategy.md` (T-MCK-09 note), `docs/architecture/architecture.md` (sequence 1, container view).
- **Permission register**: updating list item fields may need a delegated permission other than `Files.ReadWrite.All`. [Confirm] for the security lead before the first sandbox run (DEC-F007-03). No scope was added; `check_graph_scopes.py` passes.
- **F-018, F-024**: a store request's kept extra fields now reach SharePoint as list item fields; their plans may rely on that, and must expect a value that is not plain to be dropped and named.

# Impact of tasks feedback 1 and 2 (tasks gate) on other artifacts

Applied from `review/tasks-feedback-2.md`, which repeats `review/tasks-feedback-1.md` word for word (both applied once). Edited in this feature's folder: `spec.md` (spec-changes rows 12 onward), `clarifications-pending.md` (Q8 option B), `checklists/spec-changes.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/document-store-port.md`, `contracts/document-store-graph.openapi.yaml`, ADR-003, ADR-004, `connector-specification.md`, `mock-specification.md`, `threat-model.md`, `test-strategy.md`, `ring-fencing-residency.md`, `quickstart.md`, `tasks.md`, `analysis.md`; outside it: `docs/architecture/architecture.md` (F-007 section), the G4 pack and `governance/packs/007-document-store-connector/analysis-report.md`. Each plan-stage file is re-approved at G4 (feedback preamble); the G4 pack lists them with hashes.

- **G2 and G3 staleness**: `spec.md` and `plan.md` changed again, so `check_gate.py` reports G2 and G3 STALE. That is expected at this gate: the feedback says the plan documents and spec lines that change are re-approved here.
- **C1 (service removal) is gone, not waived**: no waiver, no baseline change request, no G1 interpretation. The service identity is used for folder set-up only. The permission register asks change shape: DEC-F007-03 (delegated, OI-01) now also covers the user's removal of the old item; DEC-F007-04 (`Sites.Selected`, OI-02) covers folder set-up only. Both are still the security lead's.
- **New behaviour a user sees**: a requester who may open both folders but may not remove from the old folder gets "not permitted" (`forbidden`, `remove_not_permitted`) before any copy. F-006's cascade (OI-06) must expect this answer for a person without remove rights; recorded for F-006's plan.
- **F-008's mock is extended, not forked** (T094): an additive `appendAuditEvent` and a per-run lookup on `AuditLabelsState`, and the label-assign route calls the same recorder. No change to F-008's contract file. F-008's mock tests must still pass. **Reviewer note**: F-008's `AuditLogRecord` has no request-id field (`auditData` refuses undeclared properties, **Observed**), so the request id travels in the event `id` (`DOC-{client-request-id}-{nn}`). If the reviewer prefers a proper field (`auditData.CorrelationId`), that is a change to F-008's contract and port (a replanning item for F-008), and T093, T071 and T-AUDIT-01 change to read it. Real Microsoft 365 operations such as `FileMoved`, `FileDeleted` and `SensitivityLabelApplied` are not in F-008's operation list, so the mock maps them to `FileModified`; widening the list is F-008's.
- **F-006**: item 9 says the held-move field names follow F-006's approved plan (DEC-F006-21, `srih_incompletemove`). **Reviewer note**: F-006's plan is not in this checkout (`git grep` on `sdd/F-006` finds neither name; that branch holds no F-006 commit, **Observed**), so the names could not be copied at this gate. T002 reads them from the base branch and T009 uses them; until then data-model §1 keeps F-007's names.
- **F-018, F-024**: SC-013's "zero label calls by F-018 or F-024 code" is now a hand-off check in T089; each of their plans carries the test.
- **Contract lint**: Spectral deadline moved to G5 (plan P5, T088, G4 pack).

# Impact of plan feedback 1 (plan gate) on other artifacts

Applied from `review/plan-feedback-1.md`. Edited here: `spec.md` (Story 2 scenarios 5 and 7, FR-006, SC-004, edge case, OI-04 (c), new Clarifications section), `checklists/spec-changes.md` (rows 8 to 10), `plan.md`, `research.md`, `data-model.md`, `contracts/document-store-port.md`, ADR-003, ADR-004, `connector-specification.md`, `mock-specification.md`, `threat-model.md`, `test-strategy.md`, `quickstart.md`, `nfr-verification-plan.md`, `ring-fencing-residency.md`, `docs/architecture/architecture.md` (Sequence 4), and the G3 pack.

- **Spec re-approval**: the spec changed again; the G3 pack lists the new hash. The earlier G2 staleness stays expected.
- **F-006 (not merged)**: its plan must hold the `IncompleteMove` (with `holdState` and `journal`), show the hub status "moving" for `held_unreachable`, and send the request again with the journal. The first repeat inside the 840,000 ms limit is the connector's, not F-006's. The alert is F-006's. (`review/replanning-items.md` already asks for the cascade; this narrows the retry part.)
- **F-008 (merges first)**: `SecurityEventType` `flow.failed` is used for the one event on a raised move (DEC-F007-17); T001 re-reads it after the merge. If F-008 changes that type, DEC-F007-17 is reopened. F-008 also bumps F-005's record-store contract to 1.1.0; F-007 bumps it to 1.2.0 (CR-F007-01).
- **F-005**: its contract file is edited twice in place, in that order (F-008, then F-007).
- **Tasks (not yet written)**: must put T-MOV-05, T-MOV-09 to T-MOV-12 failing tests before the move code; cite CR-F007-01 "F-005 contract 1.1.0 → 1.2.0"; T001 re-reads the base (pack `2.4.0` expected); no task creates a stub of CON-12's port.
- **Pack version**: F-007 now takes `2.4.0` (DEC-F007-02 decided).

## Spec feedback 2 (applied in the second round)
`review/spec-feedback-2.md` repeats feedback 1 word for word (same decisions D1 to D5, proposals P1, P2). Checked point by point: each is already in `spec.md` (D1: FR-035; D2: FR-007; D3: FR-001, FR-006; D4: FR-027, FR-033; D5: FR-034; P1: FR-036; P2: FR-008, FR-037). Nothing was reversed. The six worth-fixing items of the independent review (pass 2) were applied:
1. FR-006, Story 2 scenario 7: the new item is unreachable by list, details, download and direct link until the old item's removal succeeds.
2. FR-006, Story 2 scenario 7, OI-04 (c): a failed cross-scope move gives a result F-006 can hold and resend; F-006's plan owns the retry and the 15-minute alert.
3. FR-006, Story 2 scenario 6, new Q8 and OI-06: a move acts as the person who asked; the check covers both folders; a cascade with no person present is F-006's to authorise.
4. OI-05: asks that F-007 depends on F-008, and says how label calls are tested before F-008 merges.
5. FR-027, Story 4 scenario 15, SC-014, D4 line: worked examples (base 2.2.0 gives 2.3.0; base 2.3.0 gives 2.4.0).
6. OI-01, Story 1 scenario 12: the audience preview's permission is part of the security lead's question.
Other features: F-006's plan carries the retry, the alert and the cascade authority (OI-04 (c), OI-06). Nothing else changes.

# Impact of spec feedback 1 on other artifacts

Written by the agent when applying `review/spec-feedback-1.md`. Nothing here has been changed except `spec.md`, `clarifications-pending.md`, `checklists/requirements.md` and the G2 pack.

## Artifacts in this feature
- No plan, data model, contracts, tasks or analysis exist yet (the feature is at the spec gate), so none is invalidated.
- G2 pack `governance/packs/007-document-store-connector/G2-pack.md`: refreshed (hashes, counts, question list, decisions).

## What the plan must carry (from the decisions)
- D1: CON-12 `applyLabels` call on store and move, as the signed-in user; F-008 is a dependency of F-007. The 15-minute budget covers the move and this call.
- D2: `readLabels` through CON-12; CON-05 needs no label permission (OI-01 narrowed).
- D3: pointer `{driveId, itemId}`; copy then removal for a move across scopes under the service's folder set-up role (OI-02 ADR must cover it); a data-model change to F-005's Document record (P-04: an ADR and a G3 change request).
- D4: base the pack version on the base branch when the plan starts (2.3.0 once F-008 merges), raise the minor; one drive per scope in `sys-004` and `sys-010`, same document ids; generator change, not hand edit, to F-008's `sys-010` layout; state how every seed's re-derivation is checked.
- D5: audit for documents is CON-12's; the connector specification says so.
- P1 and P2: audience preview operation; folder layout and label mapping as versioned settings; drift report.

## Other features (a person decides; the agent edits none of these)
- Roadmap `docs/roadmap.md`: add F-007 to `depends_on` of F-018 and F-024, and record F-008 as a dependency of F-007 (OI-05, at replanning).
- F-005 data model: gains a drive id (P-04).
- F-008 `sys-010` seed and generator: drive layout changes (D4); F-008's tests for its seed must be re-run.
- F-018 and F-024 plans: carry the end-to-end IT-122 test (OI-04) and call only F-007's store operation, never labels.
- Every other mock's seed is re-derived at the new pack version (FR-027).
