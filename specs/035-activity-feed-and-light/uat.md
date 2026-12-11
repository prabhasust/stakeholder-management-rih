<!-- id: D09 | version: 2.1.0 | owner: product-owner | stage: converge | status: draft -->
# User acceptance record — `specs/035-activity-feed-and-light/uat.md`

**Needs input.** The agent drafted these from the user stories of `spec.md`. People run them and record the results; only the business owner signs.

All data is from the synthetic pack (2.27.0 on this branch). A run in `simulated` mode is early warning only. Evidence for access rules, ring-fence and sensitivity behaviour comes only from the real record store in sandbox mode (NFR-INT-11), run by a person (`sandbox-handoff.md`, T075).

## Scenarios

| UAT ID | Story / IDs | Persona | Steps | Expected result | Test data | Can run now? |
|---|---|---|---|---|---|---|
| UAT-035-01 | US1, FR-003 | Relationship manager | Open Activity feed (`/feed`) as a seeded user who follows and owns records | Items are changes on followed or owned records only, newest first, each with a link to the record | Pack 2.24.0, activity answer key | Yes (simulated) |
| UAT-035-02 | US2, FR-005 | Relationship manager | Follow a stakeholder from its page, then open "Records you follow", then stop following | Follow appears, feed gains its changes, stop removes both | Pack 2.24.0 | Yes (simulated) |
| UAT-035-03 | US3, FR-008 | Relationship manager | Mention a colleague who can see the record; then one who cannot (picker shows "not sent") | First mention is recorded and shown; second is not sent and nothing about the record reaches that colleague | Pack 2.24.0 | Yes (simulated); access proof in sandbox only |
| UAT-035-04 | US4 | Author and reader | Reader marks an update "Noted"; author opens the feed; reader removes the mark | Author sees "Noted by" and the name goes when the mark is removed; marks are party-only | Pack 2.24.0 | Yes (simulated) |
| UAT-035-05 | US5 | Relationship manager | Open a record's Activity tab beside its timeline | Only that record's activity, same access rule as the timeline | Pack 2.24.0 | Yes (simulated) |
| UAT-035-06 | US6, FR-022, NFR-RF-01 | Security lead / compliance owner | Open the feed as users of different scope, clearance and column profile; run `tests/security` and the canary sweep | No hidden record, restricted field or canary appears; nothing leaves the hub | Access answer key, canaries | Simulated now; **sandbox run by a person required** |
| UAT-035-07 | US7, FR-030 | Test lead | Run `npm run generate` twice, then `npm run validate`; compare the activity answer key with the feed | Byte-identical output; every FR-029 case has its key entry | Activity answer key | Yes |
| UAT-035-08 | NFR-001, NFR-PERF-02, SC-008 | Test lead | Run `npm run test:perf:activity` | Feed, Activity tab and Following list load within 3 s | Volume user | **No**: deferred under WVR-PERF-01 (T076) |
| UAT-035-09 | NFR-002, NFR-UX-01 | Accessibility reviewer | Run axe and a keyboard walk on feed, following, picker at 1280, 1024 and 375 px | 0 violations; one column below 768 px | Screenshots in `evidence/` | Yes |

## Results (filled by the people who ran them)

| UAT ID | Run by | Date | Mode | Result | Notes |
|---|---|---|---|---|---|

## Sign-off

Business owner: ______ Date: ______
