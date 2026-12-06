# plan gate feedback #3

Decisions by the product owner, who also holds the tech lead and security lead roles under WVR-001.

Reason text never leaves the hub: remove reason from the list of detail keys in FR-010 and in data-model section 3. Add to TS-EVT-03 that a detail carrying reason= is refused by the event builder and by the monitoring mock.

Stored cursor refused by the tool: the assumption is confirmed as a decision. On a 400 for a stored cursor the hub clears that cursor and re-reads from the first page; duplicates are ignored by eventKey. State it in the data model and the connector specification, record it in the decisions table, and add a hub-side test.

Regenerate the G3 pack and the checklists so hashes and counts match the current files.
