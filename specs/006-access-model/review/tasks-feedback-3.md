# tasks gate feedback #3

Tasks feedback 3 (product owner, also security lead and architect under WVR-001). Not approved: one blocking finding, an ordering defect. Everything else in pass 3 is decided below. This should be the last round. The 7 plan documents are re-approved at this gate.

1. Blocker: T031 and the two mock readers change in the same task. Move the changes to mocks/shared/persona.ts (lines 56-60) and to mocks/record-store/server.ts (line 162, the personaId lookup) from T046 into T031, so that type-check, generate and the F-005 and F-008 tests pass at the end of T031, as T035 states. T046 keeps only what genuinely depends on T035.
2. Scope-change event key: a scope change's permission.change event uses the logEntryId the bound action returns. State it in T077 and data-model section 9. Add to T068: two scope changes that send the same x-request-id give two events.
3. F-008 contracts (T116): name the change to pack-additions.schema.json and security-monitoring-mock.openapi.yaml in T002's "Planned change to F-008's merged data" and in the G4 pack. F-008's G3 for those two files is re-approved at F-006's code gate.
4. The connector writes the BFF's logEntryId as the entry's id (srih_accesslogentryid), so each event traces to its exact entry. State it in T012 and data-model section 8.
5. Confirmed: a staff account with no team-scope group keeps scope "none", the absence of a scope rather than a fifth value. N1 goes to replanning.
