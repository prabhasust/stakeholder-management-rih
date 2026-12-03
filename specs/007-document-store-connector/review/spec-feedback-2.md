# spec gate feedback #2

Spec feedback 1 (product owner, under WVR-001). Not approved. The spec does not line up with F-008, which already built CON-12 labels (ADR-003, connectors/audit-labels in the F-008 worktree). Fix the following, then refresh the G2 pack.

Decisions:
D1 (label trigger). F-007 owns the trigger. When CON-05 stores or moves a document, the hub calls CON-12 applyLabels with the label the setting maps from the document's sensitivity, acting as the signed-in user. F-024 (upload screens) and F-018 (capture) use F-007's store operation and do not call labels themselves. State the 15-minute rule from FS-ACC-07 against this call.
D2 (label read). Drop CON-05's own label read from FR-007. CON-05 calls CON-12 readLabels and reports a label that does not match the folder's level. Narrow OI-01 so CON-05 needs no label permission of its own.
D3 (document identity). The document pointer is {driveId, itemId}. Say so in FR-001 and in the Document record (F-005 data-model holds only driveItemId; propose the added drive id as a data-model change for the plan). A move across scopes crosses libraries, so it is a copy then a removal of the old item under the service's folder set-up role, not a user delete: the hub keeps one Document record, updates its pointer, and the old link gives nothing. A move within one library keeps the item id.
D4 (seeds and pack). Use the pack version on the base branch when the plan starts (2.3.0 once F-008 merges) and raise the minor from there. One drive per scope in both sys-004 and sys-010, with the same document ids; F-007 changes F-008's sys-010 drive layout through the generator, not by hand. Ask at replanning to add F-007 to the depends_on of F-018 and F-024 (roadmap change, a person decides).
D5 (audit). State that "every access logged" for documents is met by CON-12's SharePoint audit read (F-008), not by CON-05.
Also apply the review's seven worth-fixing items.

PROPOSAL, include in scope (small):
P1 Audience preview: a connector read that returns which groups can see a folder, so a later screen can show "who will be able to see this file" before a store or move.
P2 Folder layout and label mapping as versioned settings, with folder set-up safe to re-run and drift reported (P-01, FR-008), so a new scope is added by setting, not rebuilding.
