# Impact of spec gate feedback 1 on other artefacts

**Needs input** (OI-01, a G3 entry condition; A-09 to confirm at G2). Written 2026-12-04 when applying `spec-feedback-1.md`, and updated 2026-12-05 for `spec-feedback-2.md`. Lists what the changes to `spec.md` and `clarifications-pending.md` touch beyond this feature's spec.

## This feature

| Artefact | State | What it must do |
|---|---|---|
| `plan.md`, `data-model.md`, contracts, plan checklists, `tasks.md` | Not yet written | Build from the revised spec. Nothing to repair |
| `checklists/requirements.md` | Updated | 16 of 16 items pass; no marker left; OI-01 recorded |
| `governance/packs/039-dynamics-365-power-apps/G2-pack.md` | Updated | Hashes, marker count and question list match the files as left |

## Changes that later stages must carry

| Change | Where in the spec | What it means for plan and tasks |
|---|---|---|
| CON-20 replies leave out `restricted` and `opinion` content even where the web app would show it | FR-006, Story 2 sc. 1 and 4, FR-032, Q8 | An extra filter on the CON-20 reply path, after the web app's access rules. Answer-key entries for the 20 calls and the canary test record it |
| A placeholder or unrecorded processing location refuses enabling | FR-013, Story 5 sc. 4, edge cases | While OI-01 is open, CON-19 and CON-21 are expected to be refused at enable in every mode. Tests assert the refusal as a fail-closed check |
| Closing OI-01 is a G3 entry condition (A-09, Q9; feedback 2, review pass 2) | FR-013, SC-001, "Expected results and OI-01" notes in Stories 1, 2, 3 and 5, scope rows IT-69, IT-116, IT-117, NFR-INT-07 | The plan does not start until OI-01 is entered. The plan and tasks test the data-flowing scenarios as the expected results, plus the fail-closed check. If OI-01 closes with no class approved, the spec returns to G2 first |
| Catalogue taken as it stands: every field held back | FR-013, FR-032, SC-001, A-08 | The answer key records expected results per catalogue version. When OI-01 is entered, it is rebuilt |
| Data-class filter test direction and fixtures inside the test | FR-025, FR-034, SC-006, Story 5 sc. 4 | CON-19, CON-21: assert on what the connector passes to the hub; CON-20: assert on the reply. No new pack items |
| "Handed on" = returned to the caller of the read operation | FR-008, FR-018, Story 3 | Only handed-on identifiers are stored |
| Service identity listed in the connector inventory (D19) | FR-007, Actors table | Hand-off to the catalogue owner at plan; no new identity |
| Privacy assessment for REG-003 | Governance flags | Drafted before G3 with the privacy-impact skill; compliance owner decides |

## Other features and files (changed by their owners, not here)

| Where | Change needed | Owner | Due |
|---|---|---|---|
| `governance/semantics/integration-catalogue.yaml` SYS-015, SYS-024, SYS-019 | `data_classes` (OI-01 a; recommended option B) | Architect, compliance owner; catalogue owner enters it | Before G3 |
| `governance/semantics/integration-catalogue.yaml` SYS-015, SYS-019 | `residency`: record the actual processing location in place of the placeholder (OI-01 b) | Catalogue owner | Before G3 |
| Connector inventory (D19) | Entry for the CON-21 service identity with its reason | Catalogue owner | Before G3 |
| F-036 (Pilot pack) | Pilot volumes for CON-19, CON-20, CON-21 (Q2) | F-036 | With F-036 |

## Spec gate feedback 2

`spec-feedback-2.md` repeats feedback 1 word for word, and its items stay applied as above. Its "anything else, most restrictive" rule settles the review pass 2 blocking finding as assumption A-09 (Q9). The product owner confirms it at G2. The data-classes row and the location row below are now G3 entry conditions as well as due before G3.

## Plan gate feedback 1

Applied 2026-12-18 from `plan-feedback-1.md`. `spec.md` is unchanged (G2 stays valid); `tasks.md` does not exist yet.

| Change | Files | What later stages must carry |
|---|---|---|
| Caller rule fails closed (DEC-F039-13): web and Dynamics routes accept only `web-app`; `power-app` and `unknown` get 403 `caller_not_allowed_on_route`; an empty or mistyped list refuses | `plan.md`, `research.md` R-10, ADR-F039-03, `threat-model.md`, BFF contract, `ring-fencing-residency.md`, `checklists/open-items.md`, `docs/architecture/architecture.md` §34, G3 pack | Tasks: failing tests T-CALLER-05 to 07 before the token-step change; the identity mock needs a way to mint an `unknown` `azp` and a second listed client (CR-F039-02 field `clientApp` is not enough: add an explicit test `azp` argument). F-004's identity-mock contract change is wider by one field |
| New tests T-CALLER-06 and 07; T-CALLER-05 widened | `test-strategy.md`, `CON-20.md` | Test values are obvious fakes (`test-azp-not-listed`); no credential-like values |
| T-TOV-01 / DEC-F039-03 wording | `test-strategy.md`, `plan.md`, `threat-model.md` | The catalogue entry is a code argument only; `NODE_ENV=test` is a second guard |
| P3 status, pack §3 wording, contract `AppActionReply` note, `DynamicsForbidden` 403 | `plan.md`, G3 pack, BFF contract | None |

**Reviewer note (open point, not a disagreement):** a mistyped web client id now refuses the web app on every route (an outage, not a leak). The plan accepts this as the fail-closed cost; a startup check that the web client id is non-empty is a task for the tasks stage.

## Tasks gate feedback 1

Applied 2026-12-18 from `tasks-feedback-1.md`. Edited: `tasks.md`, `analysis.md`, and the G4 pack and analysis report under `governance/packs/039-dynamics-365-power-apps/`. `spec.md`, `plan.md`, `test-strategy.md` and `data-model.md` are unchanged, so their approved hashes still hold.

| Change | What later stages must carry |
|---|---|
| T001 lists the F-039 contracts (BFF served, two vendor slices excluded), adds 501 stubs and a not-built list; T003 records the base after it | Implement changes `served-contracts.ts`, `door-inventory.test.ts` and `tests/support/f039-doors.ts`, and lists them under "Plan documents updated". The Dynamics 503 allowance in the door inventory is a PROPOSAL for the reviewer |
| New run-time cases (T021, T023, T032, T035) and a zero-visibility user in the answer key (T018) | Answer key only; no spec change |
| `bad_request` is the HTTP form of `bad_data` (T044, T047) | One sentence in CON-20's specification at T052 if missing; `test-strategy.md` T-FLT-11 is left as it is |
| The 64-task size | Product owner decision held by the coordinator; nothing split, no story dropped; `tasks.md` lists each story's tasks |

**Reviewer note:** feedback point 1 says to list the "other two" F-039 OpenAPI files in `SERVED_CONTRACTS`. They are the Dynamics 365 and Power Pages vendor interfaces, which the hub calls and never serves. Listing them as served would make the door inventory call a server that does not exist. T001 lists them in `EXCLUDED_CONTRACTS`, as T003 did before. The guard accepts either list, and `npm test` is green. The coordinator can overrule.

## Not applied, with the reason

None. Every item in feedback 1 and feedback 2 is applied, and every item of plan feedback 1 and tasks feedback 1 (see the reviewer note above for one wording difference).
