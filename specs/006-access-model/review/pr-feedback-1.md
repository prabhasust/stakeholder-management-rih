# pr gate feedback #1

PR feedback 1 (product owner, also tech lead, security lead, architect and compliance owner under WVR-001; also the F-004, F-005, F-007, F-010 and F-048 owner under WVR-001). Not approved: 48 of 124 tasks are open and the checks fail.

The coordinator merged the base branch (F-010, then F-007) into sdd/F-006 as commit b8c547b. How the conflicts were resolved: F-010's services/bff/src/auth/hub-roles.ts is kept as the base; the auth outcome carries F-010's roles and F-006's objectId (also on no_hub_role); the directory generator combines F-010's account list with F-006's team placements and passes both to failedDirectoryChecks(items, config, accounts, groupIdsByKey); deriveMockSeed takes recordsContext then documentsContext; the profile type accepts 1.1.0 and 1.2.0. The generated files are the base's (GEN-006). Check each resolution and correct it where it is wrong.

What the merge leaves for this round (Observed by the coordinator):
A. npm run generate fails "directory-check-failed shell-coverage". F-006's placements add role groups (alsoInGroups) to accounts, and F-010's shell coverage needs a single-role account for each of the nine roles. Decided: F-010's account list and shell answer key carry every group an account really holds, placements included (the coordinator's merge does this), and the configuration keeps at least one single-role account per role, for example by placing extra role groups only on accounts that are not the shell's single-role accounts. Do not weaken the shell-coverage check.
B. Type errors: SEEDED_USERS is no longer exported from data/synthetic/seeded-users (F-007's documents-answer-key.ts and two tests use it); mocks/document-store/access-rules.ts line 32 expects a clearance string where F-006 now gives a per-scope record; canSeeRecord is not exported (T046); access-user-access.test.ts passes AccessSettings hubGroupRoles to F-010's rolesHeldBy. Fix by adapting F-006's side; F-007's and F-010's tests must pass unchanged.
C. Profile versions: F-010 made the environment profile 1.1.0 (its shell settings), F-006 made it 1.2.0 (repair group) against F-004's 1.0.0 schema. Decided: 1.2.0 is 1.1.0 plus identity.repairAdministratorGroupId. Update both profile schemas additively and the fixtures to match, under the existing DEC-F006-10.
D. After A to C, run npm run generate: the pack becomes the next generation with review pending. The five tests that need its review record (records-seed-version, records-offline, local-start-simulation x2, local-start-f008) and npm run start:local fail until the coordinator writes that record after this round. Those five are the only failures allowed; say so in the G6 pack.

Build in this run, test first, in the foreground (never a background subagent):
1. Every open task, T035 and T046 first. T035 checks the pack version this round generates.
2. Zero failing tests across the whole suite apart from the five in D, including every F-004, F-005, F-007, F-008, F-010 and F-048 test. Type-check clean.

Fix, each with a failing test first (pr-review.md):
3. Search writes the log entry (T118): kept hits pass through loggedReadOf and the entry is written before the reply (FR-016, FR-017, FR-008).
4. The repair log entry uses action=repair_restore or action=repair_map_group, never repair= (data-model section 8, AM-16, restart decision rule 2). Fix the tests that pin repair=, and add a test that every log entry's detail keys belong to the section 8 list.
5. A settings change that fails to save writes a failed entry, never only an allowed one, as withChangeLogged does for records (SC-006). Test: a stale If-Match gives 409 and a failed entry.
6. T114: write the "How to read this change" note, with the reading order and the decisions worth a second look (AM-16 restore, RS-14 id, door value, adapter reuse of BFF modules, the hub-roles take-over and the merge resolutions above).

Decided:
7. Contracts of other features (C6, T122): raise CR-F006-03 in implementation-notes.md with before and after for F-005 records-seed.schema.json (permittedViewers, responsiblePersonId) and F-048 local-pack.schema.json and plants.schema.json. I accept it as their owner at this gate, on two conditions: every seed is regenerated through the generator (no hand edits), and every F-005 and F-048 test passes unchanged. If either condition fails, revert those schema edits instead.
8. Security scan (C7, T123, T106): there is no scan command; it is carried to G7 with the product CI, as for F-007 and F-010. Map the threats S-01..S-36 and L-01..L-09 to the tests that cover them in T106 without the scan, and list the scan as not run.
9. Open questions in the review: a partial export logs the rows returned and names the refusal of the rest with refusal= (fail closed); a create writes a log entry naming the new record's id once it exists, and a failed create names none.

No commits (the coordinator commits). Run build, test, lint, type-check, check_residency.py, check_graph_scopes.py and check_traceability.py for 006, and refresh the G6 and G5 packs.
