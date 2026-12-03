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

# Impact of convergence feedback 1 (G6)

`spec.md`, `plan.md` and `data-model.md` are not edited. Items for the next plan change and for other features:

| Change | Downstream effect |
|---|---|
| F-004 `contracts/identity-answer-key.schema.json` 1.1.0 (G02, T109) | F-004 G3 approval for the file is stale; the product owner re-approves it at F-010's code gate. F-004 `data-model.md` "IdentityAnswerKeyEntry" (expectedOutcome "from the account-kind table") and its account-kind table do not yet say that an active hub account with no sign-in role is `not_allowed`, nor list `F010-no-hub-role` among the test identifiers: for F-004's owner at its next change. F-004 tests changed to the decided rule: `identity-answer-key.test.ts`, `f004-contracts.test.ts`, `all-hub-users-sign-in.test.ts` |
| FR-012 at opening: F-004's message accepted (T108) | `plan.md` "Performance and reliability" still says the hub-unavailable message shows when the backend is down at opening. Reword at the next plan change; the architecture F-010 failure path already says F-004's message |
| Status strip "unknown" accepted (T111) | `data-model.md` 1.4 and `contracts/shell-ui.md` should name the rule at the next plan change |
| `frame-ancestors` kept on the dev server (T112) | `plan.md` DG-15 and T092 name the preview server only; add the dev server at the next plan change. H6 hand-off updated |
| E2e on the reviewed seed (T042) | `pipeline/proposed/ci-f010-additions.yml` now runs every `shell-` spec and T107 in the other modes; the H5 installer takes the new file |
| `/stakeholders/ABC` in T046 | Reviewer note in implementation-notes: checked with a Compliance Reviewer, since an Engager gets "not found" |

# Impact of convergence feedback 2 (G6)

`spec.md`, `plan.md` and `data-model.md` are not edited. No product code changed.

| Change | Downstream effect |
|---|---|
| T064 and T107 text: non-simulated web modes fail closed against the mocks, so they check only the pages reachable without sign-in (feedback item 1(b)) | `tasks.md` changed beyond ticks by instruction of the feedback, so G4 is re-approved at the code gate. `test-strategy.md` rows FR-010 (line 38) and SC-003 (line 74) say the marker is checked on every page kind in all four modes; reword at the next plan change to "signed-in page kinds in simulated mode; sign-in page and sign-in message in the other three; hub-unavailable page in the other three by component test". `uat.md` UAT-11 expected result updated |
| npm scripts `test:e2e:mode-sandbox`, `:mode-missing`, `:mode-unrecognised`, `test:e2e:second-brand` and `scripts/run-e2e-with-profile.ts` (item 2) | `package.json` gains four scripts, no dependency. `pipeline/proposed/ci-f010-additions.yml`, `F-010-handoff.md` and `runbook.md` now use them; the H5 installer takes the new file |
| The hub-unavailable page needs a signed-in session | Its marker in the three other modes is a component test (`HubUnavailable.test.tsx`), not end to end. Reviewer note R2 |
| F-004 `msal-client.ts` uses OpenID Connect only in simulated mode (F-004 T060) | No change. F-004's documents already state it; the fail-closed outcome is now also tested end to end by F-010 |
