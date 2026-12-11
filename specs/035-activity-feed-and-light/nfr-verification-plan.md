# NFR verification plan (D05) — F-035

**Ready for review.** Each NFR the spec references, how it is met and how it is verified. Speed checks follow waiver
WVR-PERF-01 (approved 9 Dec 2026): quick checks inside the feature; the 95% measure over many loads in the end-to-end
performance pass before F-036. The measured case is the FR-029 item 9 user (G2 note 5).

| NFR | Target | How met | Verified by | Evidence kind |
|---|---|---|---|---|
| NFR-PERF-02 (NFR-001) | feed page, "Activity" tab, Following list ≤ 3 s for 95% | store-call budgets below; only needed fields; caps; keyset reads stop at the window start | TS-27 quick loads + planted delay; 95% at the end-to-end pass (WVR-PERF-01) | simulated, quick |
| NFR-PERF-08 (NFR-001) | mention in the colleague's feed within 5 minutes | synchronous: the mention row is written before `sendMention` answers; the colleague's next feed read lists it | TS-11 | simulated |
| NFR-PERF-01 | 200 concurrent users | not measured here | F-036 | carried |
| NFR-PERF-10 / IA-11 | request limits with headroom | calls counted per door | TS-27 (system part) | simulated |
| NFR-UX-01, 05, 06 (NFR-002) | WCAG 2.1 AA; keyboard; responsive | shared parts; combobox and toggle patterns (CR-F035-06) | TS-23 | automated + review |
| NFR-UX-03, 04 | contrast; colour never alone | badge with lock and word; "System" word; toggles with icon and word | TS-23, TS-22 | automated |
| NFR-UX-07 | theme from tokens | no literal | TS-26 | lint |
| NFR-UX-09, 10 | plain English; busy/unavailable told; nothing shown as saved | UI-07; F-013 messages | TS-17, TS-20 | automated |
| NFR-PRV-04 | opinion fields never shown | names filtered at write and read; no values stored | TS-07 | simulated (sandbox: a person) |
| NFR-PRV-06 | notice says what is captured | UI-08 paragraph (CR-F035-05 C) | TS-31 | e2e |
| NFR-RF-01 | ring fence on every new surface | read as the user; `ACTIVITY_SURFACES`; probe | TS-03, TS-04 | simulated |
| NFR-INT-13 | nothing leaves on its own | no sender; scan | TS-16, TS-25 | integration |
| NFR-SEC-D07, D08 | synthetic data; text as text | pack only; React text | TS-28, TS-22 | integration, e2e |
| NFR-INT-09, 10, 11 | mocks with no tenant; evidence from real services | offline config; sandbox file for a person | TS-30, TS-21 | simulated |

## Store-call budgets per door (Local pack; upper bounds; counted in the system suite)

A "store call" is one CON-08 request (one page of a list, or one change set). Access-log writes are F-006's and not
counted.

| Door | Budget | Breakdown |
|---|---|---|
| `listFeed` | ≤ 45 | follows ≤ 5; owned: assignments ≤ 3, issues ≤ 2, commitments ≤ 2; records read as the user (`whereIn`) ≤ 10; activity ≤ 10; commitment history ≤ 5; mentions to and from the caller 2; related records ≤ 3; marks 2; hub-user names 1 |
| `listRecordActivity` | ≤ 10 | record 1; activity ≤ 2; commitment history 1; related ≤ 3; marks 2; names 1 |
| `listFollowing` | ≤ 7 | follows ≤ 3 pages; records ≤ 4 (`whereIn` per kind) |
| `getRecordSocial` | ≤ 2 | record 1; follow row 1 |
| `listColleagues` | ≤ 2 | internal people ≤ 2 pages |
| `followRecord` | ≤ 4 | record 1; create 1 (+ read-back 1, + update 1 when it existed) |
| `stopFollowing` | ≤ 3 | record 1; follow row 1; update 1 |
| `sendMention` | ≤ 4 | record 1; colleagues `whereIn` 1; one change set of sent rows 1; read-back on a repeat 1 |
| `markNoted` | ≤ 6 | item 1; record and related ≤ 2; create 1 (+ read-back 1, + update 1) |
| `removeNotedMark` | ≤ 5 | item 1; record and related ≤ 2; mark 1; update 1 |
| CR-F035-03 writers | + 0 calls | the entry is one more write inside the existing change set (+ 1 or 2 more change sets, each of 2 to 60 writes, only for an interaction whose writes plus entries pass 60: R-03) |
