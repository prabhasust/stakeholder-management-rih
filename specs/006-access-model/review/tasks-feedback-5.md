# tasks gate feedback #5

Tasks feedback 4 (product owner, also tech lead and architect under WVR-001). Not approved: one blocking finding. It is the same pattern as feedback 3, so this round changes the design rather than chasing readers one at a time. The 8 plan documents (including record-store-access.openapi.yaml) are re-approved at this gate.

1. Decided: keep the six ids SEED-USER-001 to SEED-USER-006 as stable alias ids. The coordinator observed (grep) that 42 files read them, including scripts/start-local.ts:119, which calls createRun("SEED-USER-004"), and about 38 F-005 and F-008 test files. T031 does not remove them. It adds an alias table: each SEED-USER-00n resolves to one named seeded hub user from sys-001, chosen so that its role, scopes, clearance and column profile match what the old row gave, and findSeededUser looks up both hubUserId and the alias. Then start-local.ts and the existing tests keep working unchanged, and T031's "every other F-005 and F-008 test passes" holds. Add a test that every alias resolves to exactly one seeded user with the expected access, and one that an unknown id is still refused (run-manager's "Unknown synthetic persona").
2. UserAccessChanges (server.ts L53): keep a field named clearance that accepts a single level and applies it to every scope the user holds, alongside the new per-scope form. Then record-store-identity.test.ts:68 (changeUserAccess(…, "SEED-USER-002", { clearance: "general" })) keeps its grant and refusal cases unchanged. Test both forms.
3. Narrow T031 (e) and T046 to what the aliases no longer cover, and name each file they still change.
4. Before ticking T031, run a search for SEED-USER-00, personaId lookups in mocks/ and hasOpinionColumnProfile, and record the result in implementation-notes.md.

The decisions from feedback 1 to 3 stand.
