# NFR verification plan (D05) — F-013 Record screens framework

**Ready for review.** How each non-functional requirement the spec references is verified, in which mode, and what
counts as evidence. Simulated-mode results are labelled early warning where the NFR needs real services (NFR-INT-11).

| NFR | Target (restated) | Method | Mode | Test | Evidence label |
|---|---|---|---|---|---|
| NFR-PERF-02 | List and record pages load within 3 s for 95% of requests | Playwright timing through the started system, Local pack, 200 loads per page type | simulated | TS-29 | Observed in simulated mode; at 200 users and year-3 volumes: F-036 |
| NFR-PERF-03 | Search returns within 5 s for 95% of queries | as above, 200 searches over the planned terms | simulated | TS-29 | as above |
| NFR-PERF-11 (Proposed) | Main content 2.5 s, input response 200 ms | LCP and INP measured and reported, not a pass/fail (P12) | simulated | TS-29 | reported only |
| NFR-PERF-10 | Ask only for the fields shown; within platform request limits | `fields` is exactly the columns; request counts per page reported | simulated | TS-10, TS-29 | Observed; usage report F-036 |
| NFR-UX-01, -04, -05, -06 | WCAG 2.1 AA; colour not the only signal; announcements; zoom and 320 px | axe, keyboard walk, colour-removed render, zoom | simulated | TS-27, TS-28 | Observed; independent audit F-010 OI-01 |
| NFR-UX-02 | Edge, Chrome, Teams desktop and mobile | Chrome and Edge in Playwright | simulated | TS-28 | in part; Teams and device matrix F-010, F-036 |
| NFR-UX-07 | Theme tokens | components read only token variables; second-brand render (F-010's script) | simulated | TS-27 | Observed |
| NFR-UX-09, -10 | Plain words; errors say what and next | message table per problem type and context | simulated | TS-23, TS-25 | Observed |
| NFR-AVL-10 | Tell users when AI is unavailable | "AI unavailable" state | simulated | TS-27 | Observed |
| NFR-AVL-12, NFR-INT-03 | Nothing lost; same change once | form keeps input; one call per action; same key on retry | simulated, through the test-only door | TS-25, TS-26 | Observed with GAP-F013-01 (repeated by F-014) |
| NFR-INT-02, -10 | No live; mocks hold no real data | live refused; synthetic seeds only | simulated | TS-03, TS-32 | Observed |
| NFR-INT-09 | One start, no tenant, under 5 min | start test offline | simulated | TS-01 | Observed (machine recorded on the line) |
| NFR-INT-11 | Evidence for access rules from real services | read doors in sandbox by a person | sandbox (person) | F-006 T107 hand-off extended with F-013's doors | not run by the agent |
| NFR-RF-01, -04 | Every new surface in the ring-fencing test pack | probe registration of the three doors | simulated | TS-07 | early warning only |
| NFR-SEC-D06 | No generic write door | door inventory | simulated | TS-05 | Observed |
| NFR-SEC-D07 | Synthetic test data | pack checks; answer key never loaded | simulated | TS-32 to TS-34 | Observed |
| NFR-SEC-D08 | Text shown as text | markup-looking record | simulated | TS-27 | Observed; CSP F-004, F-011 |

## Sources used

As `plan.md` "Sources used" (path, version and SHA-256 of every source this artifact cites).
