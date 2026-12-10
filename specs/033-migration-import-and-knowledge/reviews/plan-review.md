# Independent review: plan gate

Pass: 1
Blocking findings: 1

Reviewed against E02 and E03, `prompts/author-self-check.md` (plan stage), and the approved baseline and standards: `plan.md` (sha 03a5fb34c638, matches the G3 pack), `data-model.md`, `contracts/migration-bff.openapi.yaml` and the other contracts, `threat-model.md`, `checklists/open-items.md`, `architecture/change-requests.md`, the G3 pack, and `docs/architecture/architecture.md` §21. I checked 14 of the pack's file hashes (contracts, threat model, test strategy, checklists, architecture document, plan, spec, data model) against the files, and they match. G0 to G2 are relied on as recorded; the G3 check was not run (the gate under review).

I did not run the contract parse. The shell refused `python3`, as it did for the author, so P5 stays unverified from my side too.

## First item: what changed in the spec
Nothing. `spec.md` still hashes to `92cc668ae574`, the G2-approved value, and `git status` shows it unmodified. The plan does disagree with one spec sentence: FR-013 says F-014 has no `source` or `verified` field today, and the plan treats that premise as out of date (`checklists/spec-changes.md`). See worth-fixing 3.

## Blocking
- `data-model.md` §1.2 (`rowNumber` "1 to 1,000") against `contracts/migration-bff.openapi.yaml` (`MigrationBatch.rowCount` and `MigrationRow.rowNumber` maximum 2000) and `research.md` R-13 ("Workbook table read (import) ≤ 2,000 rows"). The staging limit is stated three ways. The CSV door is capped at 1,000 rows (R-13, `startMigrationBatch`). The spreadsheet door is capped at 2,000, and the contract allows 2,000. The stored row model allows only 1,000. A 1,001 to 2,000 row S&E spreadsheet would pass the door and then break the row store. TS-05 and TS-06 would then be written to different limits depending on which file the implementer reads. This is a build parameter (DEC-F033-06, owner architect), so a person has to settle it, and the author self-check requires the plan, data model and contracts to agree. Fix: pick one limit per source (for example CSV 1,000, workbook 2,000), then set `rowNumber` and `rowCount` to the larger value in the data model and the contract. State it in R-13 and in TS-05 and TS-06.

## Worth fixing
1. **Contract and data-model drift beyond the row limit.**
   - `MatchResult.reason` in the contract has `same-organisation-name`. Data-model §1.2 lists only `same-work-email` and `same-name-and-organisation`.
   - `OneNoteImportResult.notImported.reason` in the contract is `bad_data` or `too_large`. Data-model §2.2 also lists `no-text-found`, and then says that case still creates the item. A reason in the `notImported` list contradicts "creates the item". Fix: make the lists identical, and keep `no-text-found` out of `notImported` (report it elsewhere, or not at all).
   - The contract has extra fields such as `targetName` and `recordName` that the data model does not name.
2. **P5 is Open.** The contracts were never machine-parsed (`plan.md` Constitution Check, G3 pack §4). The relative `$ref`s point at `specs/006`, `013` and `014` files that exist, but nobody has resolved them. TS-01 is the right first task. Before approving, a person with the right shell access should run the parse once. It is a cheap way to avoid a bad contract surfacing at G4.
3. **Plan against approved spec on FR-013.** The plan builds on F-014's existing `source` and `verified` fields while the approved spec says they do not exist. The pack says "Changes to spec.md: None". Say plainly in the pack that the approver is accepting a plan that departs from FR-013's stated premise, and that the departure is listed in `spec-changes.md` for the next spec edit. G2 stays valid, since the spec text is unchanged.
4. **Export rows go beyond the spec's wording.** Data-model §4.2 and the contract limit rows to `sensitivity: general` outside ring-fenced scopes. FR-030 and SC-007 speak of rows whose class is `general` or `general-personal`. The plan is stricter, so it is safe and not a control weakness. But SC-007's expected rows in the answer key (`exports[]`) must follow the plan's rule, not the spec's sentence. Say which one the answer key follows, and put the "not ring-fenced" rule into `spec-changes.md` or the Q5 note (OI-05).
5. **Scope breadth (ADVISORY).** Delegated `Files.ReadWrite` gives read and write on all of the signed-in user's files. "Own drive, export folder only" is enforced in connector code (T-15, TS-27), not by the scope. The plan says so in effect. The security lead should see this stated in the OI-01 entry, since it is the real residual (RR-01).
6. **Approver load.** 17 decisions (DEC-F033-01 to 17) and 9 open items all fall at G3, and several are security or data-handling choices not delegated under DLG-001. The pack lists the owners. Consider listing in the pack which ones hold up approval and which ones are only confirmed by approving.
7. **Contract completeness.** `getKnowledgeSession`, `listKnowledgeSessions` and `listExportableLists` declare no 403, and `getKnowledgeSession` declares no 400. A 404 for a hidden record is deliberate. Add the 403 where a role-level refusal can happen, for example `listKnowledgeSessions` for a role with no session rights.

## Assumed defaults for the approver (confirmed by approving)
| Default | Where | Note |
|---|---|---|
| Q1 to Q4, Q6, Q7 from the spec stand | spec, pack §5 | Already read at G2 |
| Q5 interim A (`general` and `general-personal` only) | OI-05, plan, contract | Restricts. The owner decides A or B. A switch to B changes FR-030, the export list, the catalogue and the answer key |
| Engager has no export until F-027 (CR-F033-02 E) | open-items DEC-F033-08 | Narrows an F-006 right. Matches FR-031 |
| AI proposals held (DEC-F033-01) and issue proposals held (DEC-F033-02) | open-items | Held, with `ai_unavailable` and `not_available_yet` |
| Spreadsheet read from the steward's own drive only (DEC-F033-04) | open-items | No `.All` scope |
| Comments and status colour not mapped (DEC-F033-05) | data-model §1.3 | Consistent with Q4 and my spec-gate note 2 |
| Staging rows kept after sign-off (DEC-F033-17) | open-items | Compliance owner. A retention choice |
| A session whose participant has left cannot close (OI-06) | open-items | Restrictive |

None contradicts an approved source, weakens a control or adds scope.

## Checked and found sound
- **E02-1 traceability:** the Requirement-to-design map covers FR-001 to FR-055, NFR-001 to NFR-005 and SC-001 to SC-013, and each has a TS id. I counted 41 TS rows in `test-strategy.md`. The held rows (FR-022, FR-023, FR-055, AI part of FR-025) are named as held, not marked passed.
- **E02-2, E02-11:** the Constitution Check lists P1 to P21, each with a GTE id or an explicit "no control" and a file as evidence. Open and conditional rows (P5, P6, P9, P12) are honest and match `open-items.md`. No waiver is claimed that does not exist.
- **E02-3, E02-10, E02-5:** the plan adds no package, service or Azure resource. ADR-F033-04 records the rejected xlsx and CSV libraries. All seven ADRs name options.
- **E02-4:** cost, run and rollback are stated (cost zero with the reason, four environment switches, a rollback test per switch, owner tech lead).
- **E02-6:** `docs/architecture/architecture.md` §21 has context, containers, data flows, sequences with failure paths, processing locations and rollback.
- **E02-7, E02-8:** every touchpoint names its connector, pattern and mock; the table lists no direct call (NFR-INT-06). CON-06 and CON-07 match the catalogue entries (`acts_as: signed-in user`, classes, `SIM 5.16` mocks). Business records stay in Dataverse and SharePoint (P20, TS-27).
- **E02-9:** processing locations are listed. The two placeholders for SYS-005 and SYS-022 are the catalogue's own, held as OI-03 with simulated mode only.
- **E03:** the threat model has 28 STRIDE and 8 LINDDUN rows, each with a control and a test id. It covers the browser, the BFF, both connectors, the mocks and the seeds. It has no inbound webhook, since the feature has none. The browser holds no secret. Every call acts as the signed-in user (T-18), no service identity is added, and the existing writer is named. A server-side refusal test exists per rule (TS-04, TS-24). Spreadsheet formula injection (T-04), a tampered `SRIHAbout` (T-17), mock-token isolation (T-26) and live-mode refusal (T-21) are all covered.
- **Scopes:** no scope string is written in code. The register has only `.All` entries, and the plan proposes delegated `Notes.Read` and `Files.ReadWrite` through OI-01 instead of using the `.All` entries.
- **Human-owned files:** `git status` shows changes only under the feature folder, its G3 pack and `docs/architecture/architecture.md`. The run did not touch `governance/**`, `AGENTS.md` or `.github/**`. The agent context update was skipped, as AGENTS.md requires.
