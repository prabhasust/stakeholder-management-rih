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
| `listLinkedRecords` (person) | ≤ F-014's person linked-list reads + one link read per 100 candidate records per table (Local pack: ≤ 12) | R-05 |
| `listLinkedRecords` (organisation) | as person, plus F-014's roll-up (≤ 3 pages of 100 people) (Local pack: ≤ 20) | R-05 |
| `getTimeline` with `lens` | F-016's post-filtered budget, unchanged | the lens joins the existing role post-filter |
| `listRemovedInteractions`, `listRecords` with lens | ≤ 50 link pages per chosen role + one page per 100 matching records (Local pack: ≤ 6) | R-06 |
| `listRoleSuggestions` | ≤ 8 | interaction, suggestions, links, people, roles, two field modes, switch |
| `updateInteraction` (draft, suggestions present) | F-016's + ≤ 5 | settings (3), suggestions (1), suggested people (1) |
| `confirmInteraction` | F-016's + ≤ 4; the hidden-links question stays one call | settings (3), suggestions (1) |

## Dependency down

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records store (CON-08) down, slow, throttled | nothing new is shown as loaded; the lens choice is kept | W-10 and "Try again" |
| AI settings unreadable | the form works without suggestion rows; save and confirm of a draft with suggestions answer 503, nothing changed | W-18; on save or confirm, F-016's busy message |
| Hidden-links question unavailable (sandbox, live before ADR-F016-09 conditions 3 and 4) | everything except confirming a draft | F-016's unavailable message |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
