# UAT scenarios: F-045 Policy and consultation watch (draft, D09)

**Needs input.** People run these on the showcase data in simulated mode first, then in sandbox. The agent has not run them. Labels: **Source** = story or FR id; **Proposal** = scenario wording.

| ID | Source | Proposal: steps | Expected | Mode |
|---|---|---|---|---|
| UAT-01 | US1, FR-003 | Sign in as a lead with a policy role; open Policy watch | One list of policy changes and open consultations, each with its closing date; nothing outside the user's ring-fence | simulated, then sandbox |
| UAT-02 | US1, FR-005 | Sign in as the Retail-facing user and the no-role user; open the same list and the item URLs | Refused; no title, count or hint of an item | simulated; **sandbox needed** (access rules) |
| UAT-03 | US2, FR-006, FR-007 | Open an item; accept one suggested link, reject another, unlink the first | Each decision shows at once and survives a reload; a repeat click does not double | simulated |
| UAT-04 | US3, FR-010 | As a Q4 role, record a receipt lodged by hand; reload | Status shows; receipt id shown to Q4 roles only; the hub never lodges a submission | simulated; **sandbox needed** (CON-16 identity, SIM Q7) |
| UAT-05 | US4, FR-012 | Make a source fail, then recover; run the watch job twice | Read health shows the failure with a request id; no item lost or doubled | simulated; sandbox for real source format |
| UAT-06 | SC-006, FR-017 | Play showcase step 14 (publish `PACK-ITEM-730003`, tick `policy-watch-read`) | The consultation appears Open with the step's closing date | simulated |
| UAT-07 | SC-008, H5 | Product owner walks the flow unaided | Completes UAT-01 to UAT-03 without help | simulated |
| UAT-08 | NFR-UX-04 | Keyboard only and a screen reader on W1 to W5 | Every action reachable; dialogs trap and return focus | simulated |

## Sources used
| Path | Version | Hash |
|---|---|---|
| specs/045-policy-and-consultation-watch/spec.md | as in branch | not computed |
| specs/045-policy-and-consultation-watch/tasks.md | as in branch | not computed |
