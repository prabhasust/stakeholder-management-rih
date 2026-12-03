# plan gate feedback #2

Plan feedback 2 (product owner, also architect under WVR-001). Not approved: one blocking finding, found by the coordinator (Observed). Everything else in pass 2 is accepted, and the spec changes in checklists/spec-changes.md rows 1 to 10 are re-approved here.

1. Blocker: contracts/document-store-graph.openapi.yaml does not parse. At line 177 the description "Removed (sent to the site recycle bin [Confirm])" sits unquoted inside a flow mapping. Quote every description that holds brackets, colons or #. Parse the OpenAPI file and the two JSON schemas, and record the result in the G3 pack. Turn the "[Confirm]" into a named open item: the recycle-bin behaviour of a service delete is confirmed in sandbox mode.
2. ADR-004 Context and Option A Pros: reword to "never in both; in neither only in the held state".
3. spec.md OI-05: F-008 merges first, with no stub and no fallback. Add the row to checklists/spec-changes.md.
4. Sources: update the architecture.md hash to its current value in plan.md and threat-model.md.
5. T-MOV-05 (4): in the held case the error carries IncompleteMove, as the port contract says.
6. The "moving" status: F-006 stores the held IncompleteMove and shows "moving" (OI-06). Until F-006 lands, the status shows only in F-007's own tests. Say so in DEC-F007-05.
