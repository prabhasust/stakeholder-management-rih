# pr gate feedback #2

F-042 pr gate, round 2: rejected by claude-coordinator under DLG-001 (the most restrictive option at every crossroads), to clear the stop in governance/stops/2026-12-18-F-042-g3-contracts-stale.md. THIS IS THE WRITTEN DECISION THAT RESTARTS THE BUILD (G10). Restart at T019.

RULINGS:
1. Contract edits: option A, a named change request.
   - Write CR-F042-04 in the change-request table. It covers exactly the three edits already made:
     - data-warehouse.openapi.yaml: `interactionType` changed from an enum to a pattern; the commitment `status` enum (open, in-progress, done, cancelled); risk `escalatedOn` made nullable;
     - reporting-tool.openapi.yaml: the commitment `status` and `escalatedOn`.
     The reason: the contracts now match the canonical values that the mapping and contract tests rely on.
   - This decision names both files as plan documents the implementer was told to update. List them under "Plan documents updated", note CR-F042-04, and carry on: G3 STALE for these two files is expected.
   - The product owner re-approves G3 at the code gate.
   - Make no other contract change.
2. Open question A (engager export right, T019): fail closed.
   - The F-006 role table does not change: the engager keeps `own-saved-view`, which exports nothing. No access rule changes.
   - F-042's expectations follow the role table: `own-G` gets no export, and the count is the hub's 126.
   - Turn the named skips in T-EXP-02 and the own-G count in T-RP-09 into real tests of the fail-closed result. Then tick T019 with the Observed results.
   - Record OI-F042-EXPORT for the product owner: if engagers should export their own commitments, that is a change to F-006's role table, made by its owner.
3. Open question B (`escalatedTo`): do not decide it.
   - Keep the plan's mapping and its data class (general-personal, the stricter class), and keep the mapping test's KNOWN_DRIFT entry.
   - Record OI-F042-ESCALATEDTO for the product owner. The plan maps a uuid with class general-personal, but the canonical field holds elt or board (class general).
   - It does not block T038.
4. T038, the closing task: do not run the full npm test (WVR-E2E-01). The coordinator runs the gate suite at the next pr gate. Record the full suite as "not run (coordinator gate suite at G5)". Spectral and gitleaks are a person's: record them as not run. Tick T038 when every other check it lists passes.
5. Commit one task per commit. Commit nothing under test-results/. Update the G5 pack with:
   - CR-F042-04;
   - the two open items OI-F042-EXPORT and OI-F042-ESCALATEDTO;
   - the A6 status block, with each check Observed or `not run`.
6. Pack numbering: F-042 holds packVersion 2.32.0, GEN-035 and GEN-009-R25. F-031 may merge first. Do not renumber; the coordinator renumbers at merge-step.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
