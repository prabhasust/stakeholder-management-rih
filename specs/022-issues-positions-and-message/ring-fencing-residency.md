# Ring-fencing and residency assessment (D14): F-022

**Status**: Draft for the compliance owner. Read-only assessment; it decides nothing.

## 1. Surfaces where a record can be seen (FR-007)

| Surface | Records | Rule applied | Ring-fencing pack / probe entry (CR-F022-09) | Test |
|---|---|---|---|---|
| Issue list, issue search | issues | F-006 read as the user; filter values and role filters over visible links only | `issue-list`, `issue-search` | T-FENCE-01 |
| Issue page and its linked lists | issue, people, interactions, positions | each linked record read as the user; hidden = not listed, named or counted | `issue-page` | T-FENCE-01 |
| Prefill from interaction | interaction, people | as the user | `issue-prefill` | T-FENCE-01 |
| Library list and search | positions, versions | F-006 + RS-20 (audience) + search limit | `library`, `library-search` | T-FENCE-01, T-DRF-01 |
| Position page | position, versions, linked people | as above; open version only for the audience | `position-page` | T-DRF-02 |
| Eligible approvers | hub users | owner only; names of eligible users | `eligible-approvers` | T-APR-02 |
| Record pages: state of play (F-014) | issues | read as the user (scope, clearance, role); not masked | `register-person-page`, `register-organisation-page` (existing, extended) | T-REC-01 |
| Existing routes: generic doors, search, change feed, export, change history, Ask | issues, positions, versions | RS-20 + `draft_audience` + SCK-08 | existing entries; canary sweep tables already include the three tables (**Observed**) | T-DRF-04, T-ASK-01 |
| Issue–interaction rows (store reads, change feed) | relation | seen only with both ends; stricter level (RS-25) | `issue-page`; new table added to the canary sweep (CR-F022-09, -11) | T-REL-01 |
| Return reason records | return text | no signed-in read (RS-26) | new table added to the canary sweep as never returned | T-RET-01 |
| The blocked reply with `discardPossible` | no record content | S&E Lead with scope and clearance only | with `position-page` | T-DRF-07 |
| Wording to use (`wording-to-use.ts`) for later features | current approved version | as the user; current approved only | function, not a route | T-WORD-01 |

A canary phrase sits in a Retail-facing issue's state of play and a Retail-facing position's wording (FR-030 item 9),
and in a draft-only phrase (FR-030 item 5) for the draft sweep.

## 2. Kept replies and caches
No cache. Idempotency-Key replies (24 h, memory) are returned only after a fresh access decision (P7). Nothing kept in
the browser beyond the page in view.

## 3. Residency

| Component | Data classes | Where | In Australia? |
|---|---|---|---|
| Issue and library screens | general to sensitive | browser; hosted later by F-011 in an Australian region | Yes |
| F-022 doors (`services/bff`) | as above | loopback now; F-011 Australian region | Yes |
| CON-08 / records mock | as above; synthetic | loopback; SYS-006 Dataverse, Australia geography (NFR-ARC-02) | Yes |
| Access log | security | as F-006 / F-008 | Yes |
| Generator, answer key, scenario engine | synthetic only | repository, workstation | Yes |
| Build-time content writer (coding agent) | synthetic content only | outside the hub boundary | No; covered by WVR-002 (no hub data; manifest decision 4) |

No new region, service, SaaS product or AI model.

## 4. For the compliance owner
- Confirm the surfaces list is complete (**REG-001**).
- **REG-002 (location)**: every component above is in Australia except the build-time writer under WVR-002 and manifest
  decision 4, which sends no hub data (WVR-002 names F-003 and F-048 "once per feature"; manifest decision 4 covers the
  whole build, so F-022's new content is covered; plan gate feedback 3).
- **REG-006 (retention)**: the two new tables, `srih_issueinteraction` and `srih_positionreturn`, are kept as F-005 and
  F-008 keep records and audit (seven years for audit); the return reason record is never edited or deleted.
- REG-007 (approved positions as tamper-evident records) is To confirm; F-022 provides locking and the tamper test.
- **Refusal tests added for the two functions** (E13 W-04): `listEligibleApprovers` gives 403 to a non-owner, 404
  outside a never-approved position's audience, and nothing to a caller refused by scope or clearance (T-APR-02);
  `wording-to-use.ts` gives nothing to a caller refused by scope or clearance and the missing-position reply outside a
  never-approved position's audience (T-WORD-01).
- **Discarded values**: after a discard and a restart, the position row holds nothing of the discarded version (the
  store resets `title`, `positionType` and `issue` and sets `audience` [owner], T-DRF-08); earlier change-history entries
  (action, user, time, no values) remain as the accepted residual R-22-03.
