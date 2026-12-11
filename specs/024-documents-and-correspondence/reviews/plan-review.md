# Independent review: plan gate

Pass: 2

Blocking findings: 0

Read against the pass 1 review, `review/plan-feedback-1.md` and the working-tree diff of the plan files (`git diff HEAD`): `plan.md`, `research.md`, `data-model.md`, `threat-model.md`, `test-strategy.md`, `quickstart.md`, `checklists/open-items.md`, ADR-F024-07, `contracts/document-bff.openapi.yaml`, `document-screens-ui.md`, `document-settings.schema.json`, `document-answer-key.schema.json` and `docs/architecture/architecture.md` §20. I did not parse the OpenAPI or JSON schema files and did not run the G3 check. I relied on the pass 1 reading for the unchanged text. The spec is unchanged since pass 1 (SCH-01 to SCH-03 still stand for re-approval at this gate).

## Earlier findings: fixed or not
| # | Pass 1 / feedback item | State |
|---|---|---|
| 1 | `editAddress`: https and tenant SharePoint host else null; `format: uri` and pattern; `rel="noopener noreferrer"`; TS-20 bad-url case | Fixed. Contract has `format: uri`, the pattern and the rule. `document-screens-ui.md` requires `target="_blank"` with `rel`. TS-20 covers `http:`, `javascript:`, other host and non-URL. Threat T-35 and §20 added. |
| 2 | Deny-list of risky types; PDF-in-browser check | Fixed. Fixed list (`html`, `htm`, `xhtml`, `svg`, `js`, `mjs`, `xml`, `xsl`, `swf`, `hta`) appears in the plan, the contract, the settings schema (`not enum`), T-06, TS-11 and TS-12. TS-19 opens a synthetic PDF through the real web app and records the result. |
| 3 | Repeat uploads (different type, date, topics; removed match; second parent) | Fixed. `already_stored` outcome (M-26), `document_removed` 400 (M-27), second parent is a new upload. Stated in the plan, R-05, the contract, §20 and TS-10. FR-005 is unchanged, so no spec change is needed. |
| 4 | Settings read before list checks | Fixed in the contract, §20 S1 and TS-06. |
| 5 | TS-08 `labelled` | Fixed (`labelState: applied`). |
| 6 | Unknown settings key | Fixed. 400 `setting_invalid`, field `key`, no row read; in TS-12. |
| 7 | DEC-F024-07 recorded as decided; sandbox hand-off | Fixed. OI-F024-09 and TS-35 added. |

## Blocking
None.

## Worth fixing
- `docs/architecture/architecture.md` §20.4 S1, the success line "201 UploadResult {outcome stored | stored_label_not_applied, document}" omits `already_stored`, which the contract and the failure notes now include. Fix: add `already_stored` to that line.
- `contracts/document-bff.openapi.yaml` `uploadDocument`: the `already_stored` match and `document_removed` result need a F-006 decision as the contract says ("may open"). Make sure TS-10 asserts the one 404 body for a user who may not open the match; the text says it, but I did not see it in the TS-10 text I read. Fix: add that case to TS-10 if missing.
- Pass 1 items still open and unchanged: the pass 1 note that no reader has yet seen the contract parse (TS-01, first task), and the misplaced "18.7 Sources" heading (not caused by this run).

## Assumed defaults and proposals for the approver
Unchanged from pass 1, with two updates. DEC-F024-07 is now decided by the product owner as security lead, and DEC-F024-08 is accepted at feedback 1 with the `editAddress` checks. DEC-F024-06 now covers M-01 to M-27. The approver also approves the three proposals added by the revision: `already_stored` with M-26, `document_removed` on upload with M-27, and the fixed deny-list. None contradicts an approved source or adds scope beyond FR-005, FR-006 and FR-015. The metered label cost (USD 66.60 over three years, client-paid, capped by the F-008 setting) is noted for the cost owner at the code gate.

## Checked and found sound
- The seven requested fixes are in every file that must agree: plan, research, data model, contract, settings schema, answer key, UI text, threat model, test strategy and §20.
- Contract, data model and answer key agree on the new values: `already_stored` is in the outcome enum in both the contract and the answer key, and `document_removed` is a listed reason in the data model.
- The deny-list is held in code and cannot be lifted by the administrator, so no control is weakened. The new threat (T-35) has a control and a test with pass and fail criteria.
- No new dependency, service, scope or schema change beyond what the change requests already cover. No human-owned file changed by the run in the status list.
