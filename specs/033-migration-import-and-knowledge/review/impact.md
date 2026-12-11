# Impact of spec feedback 1 on other artifacts — F-033

No plan, tasks or contracts exist yet for F-033, so nothing downstream is invalid.

- `governance/packs/033-migration-import-and-knowledge/G2-pack.md`: Q5 is now an interim, marker count is 0, hashes changed. Updated in this round.
- `checklists/requirements.md`: marker line and notes updated.
- Plan stage must: add a record `source` field on person and organisation (F-014 holds none; FR-013); build the export left-out note and the simulated-data note (FR-030, Story 4 sc. 11); hide export from SRIH Engager until F-027 saved views merge (FR-031).
- Human action outside this feature: `features.yml` F-033 `depends_on` needs F-007, F-018, F-019, F-020 (OI-02, human-owned, not edited).

# Impact of PR feedback 3 on other artifacts — F-033

- **F-010 (web app shell), approved contracts changed under CR-F033-04 part A:** `specs/010-web-app-shell/contracts/environment-profile.schema.json` and `shell-answer-key.schema.json` now allow 17 navigation items (two new keys, `migration` and `knowledge-sessions`); the eight profile fixtures in `tests/fixtures/environment-profiles/`, `data/synthetic/answer-key/shell-answer-key.json` (regenerated), `packages/navigation-catalogue/` and the F-010 tests `tests/unit/shell/navigation-catalogue.test.ts` and `allowed-items.test.ts` changed with them. A person re-approves F-010's contracts at G5.
- **F-048 (local data pack), approved contract changed under CR-F033-06 (row H):** `specs/048-local-data-pack-at/contracts/required-values.schema.json` accepts five more populations, sections 9.4 and 9.5 and the status "added-by-F-033". Additive only; `tests/contract/required-values.test.ts` passes with no value change.
- **F-014 (register):** `services/bff/src/register/duplicates.ts` takes an optional `DuplicateCache`; without it `likelyDuplicates` behaves as before (its tests pass).
- **Stale approvals at G5:** G3 for the plan documents T002 told the implementer to update (see Round 24), plus the two F-010 contracts and the F-048 contract above.
- **Not changed:** CR-F033-05 body limits and the narrower export rule (Part E) stay as built, as asked.
