# F-033 sandbox handoff — what a person runs and decides (T104)

**Needs input.** Everything F-033 built was tested in simulated mode only, against the notes mock (SYS-005) and the workbooks mock (SYS-022), the records mock and the documents mock, with no tenant (AGENTS.md). This note lists what a person must run in sandbox mode or decide, and that agent evidence cannot prove. It writes no human-owned file. No connector is set to `live`; live mode exists only in a client environment (NFR-INT-12).

## 1. Sandbox runs (a person, in the UST simulation tenant)

| Run | What | Pass when | Source |
|---|---|---|---|
| Parity suite | `tests/contract/notes-workbooks-parity.test.ts` with `CON06_MODE=sandbox` and `CON07_MODE=sandbox`, `CON06_SANDBOX_URL` and `CON07_SANDBOX_URL` set to the tenant's Graph address. The sandbox block is `describe.skip` in this build; a person removes the skip for the run. The contract tests of T034, T056 and T067 are the same checks | Every check passes unchanged | T091, FR-043, SIM-M365-06, NFR-INT-11 |
| Access rules | A notebook shared with the user (not owned) is listed by no door; a workbook path in another user's drive is `not_found`; a refresh writes only into the user's own drive | The real service refuses what the mock refuses | NFR-INT-11 (a mock is early warning, never proof), threat model T-09, T-15 |
| Residency | Confirm where SYS-005 and SYS-022 process data | Australia | OI-03, NFR-INT-12 |
| Throttling | Read the real request limits of both services and set `CON06_REQUEST_LIMIT_PER_SECOND` and `CON07_REQUEST_LIMIT_PER_SECOND`; the limiter uses half | Headroom recorded (F-036's) | SIM-CON-09, NFR-PERF-10 |

## 2. Before the first sandbox run

| ID | Item | Owner | By |
|---|---|---|---|
| OI-01, DEC-F033-03, DEC-F033-04 | The permission register has no OneNote or own-drive workbook entry. The proposed delegated entries are `Notes.Read` and `Files.ReadWrite` (own account, no `.All`). The register is human-owned; the security lead approves the entries with their consent records. No scope string is in code (checked by `check_graph_scopes.py`) | Security lead | G3 |
| OI-03 | SYS-005 and SYS-022 have no recorded tenant location; `check_residency.py` warns. The catalogue owner records it (must be Australia) | Compliance owner | Before sandbox use |
| OI-F017-03 | No on-behalf-of exchange exists in this repository, so neither connector can get a delegated Graph token in sandbox. Options: add it at replanning, or a person supplies a test token by hand | Architect | Before sandbox use |
| Credentials | The sandbox credentials are fetched through a managed identity from the vault; none is written in code, settings or this note | Tech lead | Before sandbox use |
| OI-F033-03 | [Confirm] research R-12: the blank workbook the hub sends opens in Excel for the web; `clearRange` removes a table before `addTable` (the order the export relies on) | Tech lead | Before G6 |
| OI-F033-05 | The columns of CR-F033-01 (the four new tables) exist in the Dataverse sandbox | Tech lead | Before G6 |
| NFR-INT-11, NFR-INT-12 | Evidence for access rules, AI behaviour and report security comes from real services, not mocks | Tech lead | G6 |

## 3. Decisions for named people before G5

| Item | Decision needed | Owner | By |
|---|---|---|---|
| Contract lint | Spectral is not installed and `.spectral.yaml` is human-owned, so contract lint was not run; the contracts parse in the contract tests. Options: install and lint, or accept the gap | Architect | G5 |
| Dependency rule | Whether a dependency-cruiser rule should forbid product code from importing either mock (a boundary test covers it today: `tests/security/notes-workbooks-mock-boundary.test.ts`). `.dependency-cruiser.cjs` is human-owned | Tech lead | G5 |
| Navigation items | `migration` and `knowledge-sessions` are not in the navigation catalogue, a human-owned shared fixture, so the migration and knowledge screens are built but not routed (T047, T053, T055, T087). Adding them changes F-010 schema and fixtures | Product owner and tech lead | G5 |
| Participant search | The contract has no door that looks a hub user up by name, so the "Plan a session" dialog cannot find a participant on its own; it takes a search function from the page | Architect | G5 |
| OI-06 | Closing a session whose participant has left: the session cannot close; a steward reassigns | Product owner | G3 |
| Word "scope" | data-model §8 words `spreadsheet_first` with "scope", while T047 says "scope" appears nowhere (a conflict between two approved texts) | Product owner | G5 |

## 4. Held until F-020 (not a sandbox item)

The AI part of FR-025, FR-022, FR-023, FR-055 and SC-013 (TS-40) are held with DEC-F033-01 and DEC-F033-02. The proposal seam answers `ai_unavailable` until F-020 merges. NFR-AI-11 and NFR-AI-12 (AI evidence from a real service) are then a person's run.
