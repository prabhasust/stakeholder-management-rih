# plan gate feedback #1

F-045 plan gate: rejected by the coordinator under DLG-001 (most restrictive option at every crossroads). Fix the plan documents as ruled below and send them back. Do not edit any human-owned file, and do not change spec.md (it is approved at G2).

RULING 1 (blocking finding: the no-user job's third write): the no-user watch read writes no access-log entry and no other hub record.
- A source not on the approved list is refused before any call, and the refusal is logged only in the job's own operational log (CF-11: target, operation, outcome, reason `sourceNotApproved`; no payload), never in a hub table.
- The store's own change history for the job's watch-item writes is part of writing watch items. Say so in the set.
- Fix `contracts/policy-watch-ports.md` §1 step 1, `docs/architecture/architecture.md` §33.4 S1 failure paths, `test-strategy.md` T-SRC-01, `plan.md` P6 item (4) and `data-model.md` §7. T-SRC-01 asserts that the refusal appears in the operational log and that no hub table gains a row.
- Use this final text for OI-F045-SVC in `architecture/change-requests.md`. The product owner records it in the catalogue as written:
  "; a third service use with no user present: the policy watch read (F-045 FR-001), which reads CON-15, its own stored watch items (only to match items across reads) and its own read position, and writes only watch items (public data: publishing organisation, title, dates, status, source address) and its read position, with the change history the store keeps for those writes. A source not on the approved list is refused before any call and logged only in the job's operational log. It does not read or write receipts, receipt identifiers, people, issues, links or any other hub record, and does not call CON-16 (NFR-SEC-A11)"

RULING 2 (the review's worth-fixing items; fix all of them, taking these choices):
- Use one spelling, `receiptConsultationTitle`, in `data-model.md` §5, the contract and CR-F045-03.
- `data-model.md` §0: "five setting keys", not four.
- Receipt budget: the cap is on CON-16 calls, at most 10 per list request, whatever the number of rows. Make `WatchListRow.receipts`, DEC-F045-07, `nfr-verification-plan.md` and T-RCP-08 say the same. Receipts past the cap show their stored status with the time last checked.
- Store-call budgets: add the receipts read to `listWatchItems` and `decideSuggestion`, take the status store out of a read-only viewer's `getWatchItem` count, and re-count. T-SPEED-02 uses the new numbers.
- GET that stores (most restrictive): `listWatchItems` never stores a status. Only `getWatchItem`, for a Q4 viewer, stores a refreshed status. If the access-log write behind that store fails, nothing is stored, and the fresh status is shown with `statusStored: false` and a plain-English note. Say this in the contract, architecture S2 and S3, and add the threat row and test for replay or prefetch by a Q4 user.
- `decideSuggestion`: write the link first (idempotent by pair), then the decision row. A failure after the link leaves a link and no decision, which the next accept completes. Add the test.
- `portalCredentials()`: in the started system, one credential and one CON-16 call per receipt. The extra tries over engine runs apply to showcase runs only, and are counted in their own budget. Fix ADR-F045-04, `policy-watch-ports.md` §3 and the budgets.
- Threat model: add a D-row for the cost of the per-viewer suggestion rule (up to 50 people and 50 issue reads per item open), tied to the existing budgets, with a test.
- DEC-F045-09: confirmed by the coordinator as the restrictive choice. A target is suggested only when its scope equals the item's exactly. Mark it as decided, not Proposed.
- DEC-F045-16 (contract parse and Spectral lint not run): try the parse and lint in this run if the tools are present, and record the result. If they are not, keep it listed for a person, as now.

RULING 3 (items for people, unchanged): OI-F045-SVC, P-03 (the compliance owner's §6 answers) and DEC-F045-03 (the security lead confirms that CON-16 is called with its listed identity only after the viewing user's sight is decided, never with no user present) stay as "Needs input" in the G3 pack. The coordinator has raised them with the product owner. Do not decide them.

Keep everything the review listed as checked and sound.

Test values: no credential-like values anywhere in the plan, fixtures or tests. Use obvious fakes such as "test-token-not-a-secret".
