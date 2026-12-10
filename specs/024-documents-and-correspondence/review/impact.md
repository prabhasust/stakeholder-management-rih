# Impact of spec feedback #1

Spec changes: Q6 added (decided, option A); "confirmed at F-007 G2" removed; FR-009/FR-010 person-link rule; route tests for issue and position; settings route before F-034; Word, Excel and PowerPoint in the synthetic allowed list; definition of "same upload"; compliance owner named in Q4.

Downstream artifacts that exist and may need a look:
- `governance/packs/024-documents-and-correspondence/G2-pack.md`: updated here (Q6, hashes, question count). `checklists/requirements.md` hash in the pack is unchanged because the file was not edited.
- `reviews/spec-review.md`: its findings on FR-005 and IT-122 are now answered by Q6.
- No plan, tasks or analysis exist yet. The plan must: name the settings route; carry the IT-122 refusal-path test (F-007 OI-04 (b)); test issue and position upload through BFF routes; add `.docx`, `.xlsx`, `.pptx` to the generator's allowed list.
- Product owner action outside this feature: raise the baseline change request for IT-122.

---

# Impact of plan feedback #1

Plan changes: DEC-F024-07 recorded as decided (no hub malware scanning; SharePoint detection confirmed by a person, OI-F024-09, TS-35); DEC-F024-08 accepted with the `editAddress` checks (T-35); fixed deny-list of risky file types in `documents.allowedFileTypes`; repeat-upload rules (`already_stored`, M-26; removed match refused, M-27; second parent is a new upload); upload step order (settings read first); TS-08 `applied`; unknown settings key → `setting_invalid` field `key`.

`spec.md` is **not** changed (FR-005's sameness rule is kept; the new outcome and messages are plan-level), so `checklists/spec-changes.md` needs no new row.

Downstream artifacts:
- `reviews/plan-review.md`: the pass-1 record; not edited. Its findings are answered here.
- `governance/packs/024-documents-and-correspondence/G3-pack.md`: needs its hashes, open-decision list (DEC-F024-07, -08 now decided or accepted) and sandbox hand-off line (TS-35, OI-F024-09) refreshed when the pack is rebuilt.
- Tasks (not yet written): the generator and answer key gain outcome `already_stored`; the BFF holds the deny-list in code; a test makes the bad-`url` copy for TS-20; the web app link carries `rel="noopener noreferrer"`.
- Other G2/G3-approved files: `contracts/document-bff.openapi.yaml`, `document-settings.schema.json`, `document-answer-key.schema.json`, `document-screens-ui.md`, `data-model.md`, ADR-F024-07 and `docs/architecture/architecture.md` §20 changed, so their G3 hashes are stale until re-approval.
- Open for the product owner at the code gate: the metered label cost (cost owner), noted in `plan.md`.
- Reviewer note on feedback point 2: the deny-list also covers `xhtml`, `mjs`, `xml`, `xsl`, `swf`, `hta` beyond the four the reviewer named ("and other script or markup types").
- Reviewer note on feedback point 1: "the SharePoint host of the configured tenant" is read from the documents connector's configuration (CON-05); the plan names no new setting.

# Impact of tasks feedback #1

Changed: `tasks.md` (T015, T018 key table, T019, T037, T040, T043, T060, T077, T083, T097, T099, T103, T105, new header row "Accepted at G3"), `plan.md` (glossary item renumbered OI-F024-12), `analysis.md` (re-checked by hand: 0 critical).

Downstream, for a person or the next plan edit (not changed here):
- `test-strategy.md` TS-20 (and TS-16) still say the bad-`url` rows are made in the test and that no seed case is added. Tasks now add pack cases `DOC-EDIT-BAD-URL-*` and `DOC-CAP-501`; FR-027 says "at least", so `spec.md` is unchanged. The TS-20 wording needs updating.
- `contracts/document-screens-ui.md` line 106 says 1280 × 800; T097 corrects it at implement time and T105 lists it as an updated plan document.
- `plan.md` "Decisions and waivers" still shows DEC-F024-14 as Open at G3; the G3 record accepted it. The tasks header states the accepted list.
- The G4 pack, if built, needs refreshed hashes.
