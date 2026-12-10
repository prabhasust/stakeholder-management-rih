# NFR verification plan (D05): Role lens (F-015)

| NFR | Target | How it is met | How it is verified | When |
|---|---|---|---|---|
| NFR-001 (NFR-PERF-02) | a list or record page with a role chosen or cleared loads within 3 s for 95% of requests | lens worked out in the backend over bounded reads; store-call budgets below; lens component not in the first load | budgets: TS-24 (every run). 3 s at the 95th percentile: the single end-to-end pass before F-036 (**WVR-PERF-01**, owner standing rule 7 Dec 2026; record on the base) | budgets at G5; timing before F-036 |
| NFR-PERF-01, NFR-PERF-09 | 200 users, year-3 volumes | not in scope | F-036 | F-036 |
| NFR-002 (NFR-UX-01, 04, 05, 06, 09) | WCAG 2.1 AA; keyboard; announced; not colour alone; FS 9.7; Year 8 | `contracts/role-lens-ui.md` §7; words §3 | TS-20 (axe, keyboard, screen-reader names), TS-21 pictures at 390 and 1440 | G5 |
| NFR-UX-10 | plain busy message, no change lost | W-10, W-18; lens choice kept; one change set | TS-17, TS-26 | G5 |
| NFR-003 (NFR-SEC-D07, NFR-INT-09, 10, 11) | synthetic only; offline; mock not proof | pack by script; simulated mode; evidence labels | TS-22, TS-25; G5 pack labels | G5 |
| NFR-RF-01 | ring fence holds on every lens surface | links read as the user; RS-21 | TS-16, TS-18 | G5 (mock); sandbox by a person |
| NFR-DAT-01 | who acted on a suggestion and when | `user`, `time` on the entry; access log | TS-10 | G5 |
| NFR-AI-06 | AI output labelled | `AiSuggestedMark` | TS-13, TS-20, TS-21 | G5 |

## Store-call budgets (checked by TS-24 on the Local pack)

| Door | Budget (calls to CON-08 per request) | Basis |
|---|---|---|
| `getRoleLensChoices` | ≤ 1 + one per retired role (Local pack: ≤ 2) | role list, one `pageSize: 1` link read per retired role |
| `listLinkedRecords` (person) | F-014's person linked-list reads + `ceil(C / 30)` link reads + one for each further page of 100 links, where `C` is the candidate records; TS-24 works `C` out from the pack and asserts the sum | R-05: links are read by `artefact` 30 ids a call |
| `listLinkedRecords` (organisation) | as person, plus F-014's roll-up (≤ 3 pages of 100 people) | R-05 |
| `getTimeline` with `lens` | F-016's post-filtered budget, unchanged | the lens joins the existing role post-filter |
| `listRemovedInteractions`, `listRecords`, `searchRecords` with lens | ≤ 50 link pages per chosen role (`maxPages` 50) + ≤ 50 pages of the list itself, matched on ids and decision facts first (W2); then **one** read of the asked fields for the shown page only, logged as one read. On the Local pack one page for every started 100 rows of each | R-06; G3 note W2 |
| `listRoleSuggestions` | ≤ 8, and a draft with no pending suggestion makes no settings read (≤ 3: interaction, links, suggestions); the two field modes and the switch are read only when a pending suggestion exists (W3) | interaction, suggestions, links, people, roles, two field modes, switch; G3 note W3 |
| `updateInteraction` (draft, suggestions present) | F-016's + ≤ 5; none for settings when no suggestion is pending (W3) | settings (3), suggestions (1), suggested people (1) |
| `confirmInteraction` | F-016's + ≤ 4; the hidden-links question stays one call; settings (3) only when a pending suggestion exists (W3) | settings (3), suggestions (1) |

## Dependency down

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records store (CON-08) down, slow, throttled | nothing new is shown as loaded; the lens choice is kept | W-10 and "Try again" |
| AI settings unreadable, or the suggestions cannot be loaded | reading the draft works; its edit form keeps what was typed but offers no Save until "Try again" succeeds; a save or confirm of a draft answers 503, nothing changed | W-18; on save or confirm, F-016's busy message |
| Hidden-links question unavailable (sandbox, live before ADR-F016-09 conditions 3 and 4) | everything except confirming a draft | F-016's unavailable message |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
