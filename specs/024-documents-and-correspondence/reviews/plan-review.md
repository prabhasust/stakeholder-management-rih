# Independent review: plan gate

Pass: 1

Blocking findings: 0

Read against E02 (architecture plan) and E03 (security threat), and the plan list in `prompts/author-self-check.md`. Files read: `plan.md`, `data-model.md`, `threat-model.md`, `test-strategy.md`, `nfr-verification-plan.md`, `cost-model.md`, `connector-impact.md`, `checklists/open-items.md`, `checklists/spec-changes.md`, ADR-F024-07, the operation list and the upload, content and settings operations of `contracts/document-bff.openapi.yaml`, and `docs/architecture/architecture.md` §20. I did not open the other six ADRs, the six CR texts, `research.md`, `privacy-assessment.md`, `ring-fencing-residency.md` or `document-screens-ui.md` in full. I did not parse the OpenAPI or JSON schema files, because the parse command needed an approval I did not have. I did not run the G3 check. The G2 check reports STALE, as expected (see item 1). The baseline check passes.

## Spec changes since G2 (first item, expected, not a finding)
1. `spec.md` changed after the G2 approval (`45fc96181b30` to `db7bce26723d`). The changes are SCH-01 to SCH-03, all listed in `checklists/spec-changes.md`, and I checked them against `git diff`:
   - FR-009 first bullet now says a person is a parent kind but is linked after upload only with a role (FR-010).
   - Story 3 has a new scenario 8: a person in another scope or at another sensitivity level than the document is refused with the same message as a record of another access level.
   - FR-027 items 4 and 6 name the six further kinds and add a person at another level to the pack.
   - These are exactly the three "carried to the plan" items from the pass 2 spec review. They add no requirement and no scope. The person re-approves the spec by approving G3.

## Blocking
None.

## Worth fixing
- `contracts/document-bff.openapi.yaml` `DocumentView.editAddress` (about line 898), `threat-model.md` T-22, ADR-F024-07: `editAddress` is a free string (`maxLength` 2100) that the web app opens in a new tab. The contract fixes no scheme or host, and nothing says the link opens with `rel="noopener noreferrer"`. The address comes from the stored `url` column, and the threat model covers only who is offered the address, not what the address is. Fix: have the backend return the address only when it is `https` and on the SharePoint host of the configured tenant (else `null`), add `format: uri` and a pattern to the contract, require `noopener noreferrer` in `document-screens-ui.md`, and add a TS-20 case with a bad stored `url` that expects `editAddress: null`.
- `plan.md` "Summary" item 2, `research.md` R-05, `contracts/document-bff.openapi.yaml` `uploadDocument` step 5: the upload id is built from user, parent, title and content only (that is FR-005's sameness rule). The plan does not say what happens in two cases. (a) The same file is sent again with a different type, date or topics: the earlier record is returned as "this upload" and the new values are dropped without a word. (b) The earlier document was soft-deleted or archived: the removed document comes back as a successful upload, and the user cannot re-upload. Fix: say in the plan, the contract text and TS-10 which of these is intended (for example, "a removed document is not a match and the upload is refused with a plain message", and "a match with different type, date or topics returns the stored values and `outcome` says so"). If the answer changes FR-005, take it to the spec as a change, not here.
- `contracts/document-bff.openapi.yaml` `uploadDocument` description, step order, and `architecture.md` §20.4 S1: step (1) checks the type, topics and file extension against the settings lists, but the settings are read only after step (3), and `no_document_settings` is raised in step (4). With no settings rows, step (1) cannot run as written. Fix: read the settings first and put `no_document_settings` before the list checks, in the contract text, S1 and TS-06 (`SET-NONE`).
- `test-strategy.md` TS-08: the expected state after a label retry is "`labelled`". `data-model.md` §1 and the contract use `applied` | `not_applied`. A test written from this row would assert a value that does not exist. Fix: use `applied`.
- `contracts/document-bff.openapi.yaml` `changeDocumentSetting`: the path `key` is an enum, but there is no 404 or 400 response for a value outside it. Fix: say which problem an unknown key returns and add it to TS-12. The OpenAPI rules (RDC) may already require it, and TS-01 would catch that, but name it now.
- ADVISORY, `contracts/document-bff.openapi.yaml` `openDocumentContent`: `disposition=inline` together with `Content-Security-Policy: sandbox` stops most browsers' built-in PDF viewer. FR-015 "Open" may then show a blank frame for `.pdf`. Also, the administrator can add any extension (`^[a-z0-9]{1,10}$`), including `html` or `svg`, and the sandbox header is then the only control. Fix: have TS-11 or TS-19 open a synthetic PDF through the real web app and record what the browser does. Consider a deny-list of `html`, `htm`, `svg`, `js` in `setting_invalid`.
- `plan.md` P5 row and TS-01: the plan says plainly that the contract files were not parsed at this stage, and puts that check in the first task. That is honest and acceptable. The approver should know that no reader, including me, has yet seen the 15-operation contract parse. I counted the operations by reading them: 15, of which five are reads (list, get, history, content, settings) and ten are writes, matching the plan and §20. Each lists 401, 429 and 503, and 403 where it makes an access decision (`getDocumentSettings` is the only one that lists no 404). The object schemas I saw set `additionalProperties: false`; I did not check every one.
- `docs/architecture/architecture.md`: "### 18.7 Sources" sits after §19. Not caused by F-024 as far as I can tell, so it is not a finding for this run. Mentioned so the owner can move it.

## Assumed defaults and proposals for the approver
Q1 to Q5 were accepted at G2 and Q6 was decided by the product owner, so none is pending. The plan's own proposals are in the table below. Each is a labelled Proposal with an owner and none contradicts an approved source.

| Item | Default | Owner |
|---|---|---|
| DEC-F024-01 to -04, -09, -10 | Approve CR-F024-01 to CR-F024-06 (changes to F-005, F-006, F-007, F-014, F-016, F-018, F-021, F-023, F-050) | architect; product owner; security lead |
| DEC-F024-05 | Soft delete and archive are one store action; no restore door | product owner |
| DEC-F024-06 | Message wording M-01 to M-25 | product owner |
| DEC-F024-07, -08 | No malware scanning; Open and Download are reads; "Edit in Microsoft 365" is a navigation, not a direct call | security lead |
| DEC-F024-12, -13 | Pack minor version at rebase; cap 500, order, filters, at most 20 topics, synthetic allowed list | synthetic-data owner; product owner |
| DEC-F024-14 | Spec changes SCH-01 to SCH-03 | product owner |

The baseline text for IT-122 still says "queued". Q6 settles it for this build, so I did not raise it (OI-F024-08 records the baseline change request).

## Checked and found sound
- **E02-1, requirement map.** Every FR-001 to FR-030, NFR-001 to NFR-003 and SC-001 to SC-012 maps to a component and to TS rows. `test-strategy.md` "Coverage" agrees with the plan's map.
- **E02-2, Constitution Check.** All 21 principles are listed, each with its gate control. I did not verify that each `GTE-…` id exists in `gate-catalogue.yaml` (the check command did not run), so the approver should treat that as not checked. Open items (P5, P7 D14, P8) are marked Open and not passed. Waivers WVR-PERF-01, WVR-E2E-01 and WVR-001 are named.
- **E02-3 and E02-10, technology.** No new package, service or licence. Versions and commands are exact. The one new script is flagged as new, with its definition.
- **E02-4, cost, run and rollback.** The cost model states zeros with reasons. The metered label cost is USD 0.00185 × 1,000 × 36 = USD 66.60, which I recomputed. The cost owner is named. Rollback order is stated, with no data migration in simulated mode.
- **E02-5, size.** The Simplicity check ties each addition to a requirement and names the simpler option it rejected.
- **E02-6 and E02-11, architecture.** §20 has context, containers, trust boundaries B1 to B5, flows and six sequences, each with its failure path. They use the glossary terms and catalogue ids (`SYS-004`, `SYS-006`, `SYS-010`, `CON-05`, `CON-08`, `CON-12` match `integration-catalogue.yaml`).
- **E02-7 and E02-8, integration.** Every touchpoint names its connector, pattern and matrix row. There are no direct calls. The one navigation is listed with its reason and sent to the security lead. Both changed connectors have mocks changed by CR with contract and fault tests (TS-27). Business rules stay in Dataverse and SharePoint, and the backend keeps no copy of a file or record.
- **E02-9, residency.** Every component has a processing location in Australia, or local only.
- **E03-1 and E03-2, threat coverage.** Twenty-five STRIDE threats and five LINDDUN flows cover E1 to E10 and boundaries B1 to B5. Each control names a test, and TS rows give pass and fail criteria.
- **E03-3, E03-6, E03-7, E03-8, E03-10, identity and access.** No service identity is used and every CON-05, CON-08 and CON-12 call is as the user. Scope, sensitivity and responsible person never come from the request body on upload. Authorisation is by F-006 on every door, with refusal tests (TS-03, TS-07, TS-12, TS-13, TS-19, TS-21, TS-22). The browser holds no secret and no new Graph scope. Mocks are not proof and sandbox items are listed for a person.
- **E03-4, secrets, logging and location.** Content is never logged and nothing is queued or kept (T-12, Q6).
- **E03-5, AI.** No AI behaviour runs in the hub, and the plan says so (P8). Agent-written pack text is under WVR-002 (OI-F024-05).
- **Plan, data model and contracts.** Field names, reasons and states agree across the plan, `data-model.md` and the contract, with the one exception in TS-08 above. The seven new Document columns and two new tables match across the plan, the data model and §20.
- **Human-owned files.** `plan.md` says the agent-context update is skipped. I did not find a changed human-owned file in the status list.
