<!-- id: D05 | version: 2.0.0 | owner: qa-lead | stage: plan,converge | status: draft -->
# NFR verification plan (D05): F-045

Every NFR has a measurable target and a verification method; "review" is used only where no test is possible and
names the reviewer. Simulated results are **early warning only** (P18; NFR-INT-11). Under WVR-001 the product owner
holds the architect, tech lead, security lead and compliance owner roles until 2027-03-31.

| NFR ID | Target | How verified | Environment | When | Evidence | Owner |
|---|---|---|---|---|---|---|
| NFR-001 (NFR-INT-02, -05, -07; SIM-ENV-04, -05) | Simulated only; live refused; no tenant; no deploy | T-MODE-01, T-START-01; the started system has no tenant setting | simulated | G5 | suite run | Tech lead |
| NFR-002 (NFR-INT-11; SIM-PRN-09) | Mock results labelled early warning; limits named | T-EVD-01 (review of the evidence file label and the "cannot prove" list in `test-strategy.md`) | — | G5 | G5 pack | Tech lead (review) |
| NFR-003 (NFR-ARC-02, NFR-INT-08) | Stored only in the hub store; only `public` values and the receipt id sent | T-DCF-01; `check_residency.py` | simulated | G3 (residency), G5 (T-DCF-01) | this plan; suite run | Compliance owner |
| NFR-INT-03 | No item lost or doubled; failures reported | T-READ-01, T-FLT-01, T-FLT-02, T-FLT-03 | simulated | G5 | suite run | Tech lead |
| NFR-INT-04, NFR-SEC-A11 | Approved list; read only; suggestions only; least-permission no-user identity | T-SRC-01, T-SRC-02, T-SVC-01, T-SVC-02, T-SVC-03; sandbox: a person checks the real Dataverse role of the watch identity after DEC-F005-02 | simulated; sandbox later | G5; before live | suite run | Security lead |
| NFR-INT-13 | Nothing lodged | T-OPS-01 | simulated | G5 | suite run | Security lead |
| NFR-AVL-11 | Failures alert UST support | T-FLT-03, T-FLT-01 (alert raised once per failed run) | simulated | G5 | suite run | Tech lead |
| NFR-RF-01, NFR-SEC-D03 | Ring fence on every surface | T-FENCE-01, T-PROBE-01; sandbox on real services by a person (GTE-INT-06) | simulated; sandbox | G5; before live | suite run | Security lead |
| NFR-SEC-D07 | Synthetic data only | T-PACK-05 | simulated | G5 | suite run | Tech lead |
| NFR-DAT-01 | Audit of every change | T-AUD-01, T-IDEM-01 | simulated | G5 | suite run | Security lead |
| NFR-UX-01, -04, -05, -09, -10 | WCAG 2.1 AA; never colour alone; keyboard; plain English; helpful errors | T-A11Y-01, T-KBD-01, T-UX-01; content review of UI-F045 messages by the product owner | simulated | G5 | suite run; review note | Product owner |
| NFR-PERF-02 (FE-31) | Standard pages ≤ 3 s for 95 % | T-SPEED-01: timed loads of W1 and W2 on the showcase data, under WVR-PERF-01 | simulated | G5 | suite run | Tech lead |
| NFR-PERF-01, -09 | Concurrency and repeated-load targets | **Deferred by WVR-PERF-01** to the end-to-end pass (F-036 G4 or 31 Mar 2027) | — | F-036 | — | Tech lead |
| NFR-PERF-10 (IA-11) | Within request limits with 50 % headroom | T-SPEED-02 (store-call budgets below) and T-SPEED-03 (portal calls ≤ 10 per list request whatever the rows; ≤ 20 per item page), T-SPEED-04 (showcase tries, own budget), T-SPEED-05 (store requests for a 50-row list are a measured 21 against 11 for one row, so the cost grows a little with rows and is bounded by the 50-row page cap; the gap of 10 cannot widen); public-source headroom is F-036's (A-05 of F-037) | simulated | G5 | suite run | Tech lead |
| SC-008 | Find and link a new consultation in under 2 minutes | Usability walk-through on the showcase data (Proposal; owner product owner) | simulated | G5 | walk-through note | Product owner |

## Store-call budgets per door (counted in the records mock request log, access-log writes included)

Ceilings set by the product owner on 19 Dec 2026, verbatim: "Raise to measured, both" (OI-F045-BUDGETS). Each is the count measured for that case alone, in `tests/integration/policy-watch/store-budgets.test.ts`; a later rise fails. A list of 50 rows is 21 (one row is 11); an item page with 50 people and 50 issues is 13. The "What they are" column is the original design breakdown, kept for the reader; the extra requests over it are the settings read, the access-log entry and the store's 30-value limit on a non-id `whereIn`.

| Door | Store requests, ceiling | What they are |
|---|---|---|
| `listWatchItems` | 14 | items page 1, read position 1, organisations 1, people 1, person links 1, issues 1, decisions 1, watch links 2 (issue and person), receipts of the page 1. No store write, no log write (never stores a status) |
| `getWatchItem`, read-only viewer | 12 | item 1, organisations 1, people 1, person links 1, issues 1, decisions 1, watch links 2, receipts 1. No write |
| `getWatchItem`, Q4 viewer | 12 | the 9 reads, plus, only when a status is stored (changed, or stored time at least 5 minutes old): receipt status store 1 (one change set for every receipt refreshed in the request), log 1 |
| `decideSuggestion` | 32 | the 9 reads of `getWatchItem` (receipts read from the store, no CON-16), link 1, decision 1, log 2 (accept; reject is 28, no link, 1 log; a lost race that archives the link just made is 22) |
| `linkWatchItem` | 23 | item 1, target 1, issue edit check 1, existing link 1, link 1, log 1 |
| `removeWatchLink` | 18 | item 1, link 1, archive 1, log 1 |
| `recordReceipt` | 5 | item 1, existing receipt 1, receipt 1, log 1, read back 1 |
| `listLinkedWatchItems` | 4 | issue or person 1, links 1, items 1 |
| Watch read (per run, per source) | 2 + items | read state 1, one upsert per item, position 1 |

CON-16 calls, **started system** (one credential, so one call per receipt): `getWatchItem` ≤ 20 (one per recorded receipt,
maxItems 20), `listWatchItems` ≤ 10 per request whatever the number of rows or receipts (the cap is on calls),
`decideSuggestion` 0, `recordReceipt` 1. **Showcase runs only** (an engine run is active; its own budget, T-SPEED-04):
at most 1 + k calls per receipt, k = active engine runs (showcase scenario: k = 1), so `getWatchItem` ≤ 20 × (1 + k) and
`recordReceipt` ≤ 1 + k; `listWatchItems` stays ≤ 10 because the cap counts every try.
CON-15 calls per run: one per policy-items page plus one open-consultations read (F-037 limits apply).

## Sources used

See `plan.md` "Sources used".
