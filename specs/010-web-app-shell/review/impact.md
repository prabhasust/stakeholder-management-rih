# Impact of spec feedback 1 on other artifacts

No plan, tasks or analysis exist yet for F-010, so nothing downstream is stale. At plan, take these in:

| Change | Downstream effect |
|---|---|
| Nine roles, exact FS §2.2 names (D1) | Plan data model and the answer-key schema use the nine names; no "Board report reader" role row. The identity seed needs an account in the "SIM Board report reader" group (FR-026). |
| Role names read from the F-006 group-to-role mapping (D2) | Plan decides whether `/api/me` carries role names. If yes: public API change, ADR and G3 change request. F-010 plan depends on F-006's mapping setting. |
| `SignedInHome` replaced by the shell (D2) | F-004 tests that read the user principal name and raw group ids need updating in tasks. |
| Fail-safe marker (D3) | `web-settings.ts` and the `/api/me` flag change from "simulated only" to "not live"; F-004 tests of the marker change. |
| Teams tab (D4, FR-028) | Plan adds a Teams-host test setup and theme tokens; Teams package and SSO stay with F-018. OI-02 now points there. |
| Home only for Compliance Reviewer (D5) | No navigation item for audit pages until F-034. |
| Command palette, refused-page message, status strip (P1 to P3) | New requirements FR-029 to FR-031, Story 9; plan, contracts and tasks must cover them. |
| Token names (FS §9.2) | `design-tokens.css` migration; every CSS reference changes. |
| Possible routing library | ADR and G3 change request at plan (OI-05). |
| G2 pack | Refreshed: opening line now Needs input, hashes and counts updated. |

# Impact of plan feedback 1 (G3)

`spec.md` is not edited. Two spec texts are read differently and are listed for the product owner (plan DG-14).

| Change | Downstream effect |
|---|---|
| Token overrides: `#RRGGBB` for every colour, strict patterns for the rest (item 1) | `contracts/environment-profile.schema.json` `$defs/tokenOverrides`; threat T-08; test `environment-profile-tokens.test.ts`; data-model 2.3. Tasks: write the schema test first. |
| `/api/me` at sign-in, on focus at most once a minute, after 401/403, never on a page move (item 2) | plan "Opening" and failure table; data-model 3.2; `bff-me.openapi.yaml` description; architecture sequence; threat T-21; test-strategy FR-012. **Spec**: FR-012 "when the backend does not answer" and the edge case "the next page move shows Story 6 scenario 1" now show the message at the next call, not at a page move (DG-14). Tasks for `useShellSession` and `shell-faults.spec.ts` follow the new pattern. |
| Cost model rollback (item 3) | `cost-model.md` now says one revert, no regeneration, no new review. |
| Help link and framing (item 4) | threat T-19, T-20; test-strategy; shell-ui.md footer row; plan `vite.config.ts` row; DG-15. **Spec** FR-022 says Help is shown from a setting: unchanged. Tasks: `shell-headers.spec.ts`, `Footer.test.tsx`. |
| Role identifiers (item 5) | `HubRoleId` replaces `HubRoleName` in the profile schema, `/api/me`, answer-key schema (`roleIds`, `roleLabels`), data-model 1.1, 2.1, 2.2, 3.1, 5.1; navigation rows and `hubGroupRoles` hold identifiers; one `HUB_ROLE_LABELS` table holds the FS names. **Spec** FR-004/FR-006 name the FS names for display: still met by the labels. Pack generator and seed tasks use identifiers; F-004 contract tests move to 1.1.0 as before. |
| Item 6 | Notes P3, P11, P17 and processing location left unchanged. |

# Impact of tasks feedback 1 (G4)

`tasks.md` was edited in place; `spec.md` and `plan.md` were not. Task numbers did not change (T045 and T046 now follow T061; T107 is new, after T092). Plan documents that now differ from the tasks, to be taken in at the next plan change (G3 change request):

| Change | Downstream effect |
|---|---|
| Catalogue moved to `packages/navigation-catalogue/` (item 6) | `plan.md` "Project structure" and "Backend design", `data-model.md` 1.2 and `contracts/shell-ui.md` may still name `apps/web/src/shared/shell/navigation-catalogue.ts` and `allowed-items.ts`. Update the paths. No new npm dependency |
| Rollback and generation id (item 4, Q1) | `plan.md` step 6 of "Seed and answer-key generation" and "Rollback" still say GEN-004 and pack 2.2.0; F-008's seed (pack 2.3.0) is the target |
| Escape on the privacy notice (item 5) | `data-model.md` section 4 has no "Read the notice to continue." message; `spec.md` Story 7 and FR-022 do not say what Escape does. Add both at the next change |
| Phase order (item 1) | `test-strategy.md` section 3 may list T045, T046, T064 and T068 for SC-001 to SC-004; add T107 for SC-003 and SC-004 |
