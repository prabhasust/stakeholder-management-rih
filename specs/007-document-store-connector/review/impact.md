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
