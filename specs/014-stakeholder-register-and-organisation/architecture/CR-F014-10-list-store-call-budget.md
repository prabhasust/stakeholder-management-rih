# CR-F014-10: list door store-call budget 6 → 24

**Status:** accepted by the coordinator under DLG-001 (pr feedback 2, item 1, option 2); a person re-approves at G5.

- **Requirement (Source):** NFR-001 — at least 95% of list and record page loads in 3 s or less, at least 95% of searches in 5 s or less. The store-call counts are this feature's own plan proxy (`nfr-verification-plan.md`), not a baseline number.
- **Change:** the list door budget goes from at most 6 to **at most 24** store calls: measured 22 (Observed, round 1) plus a margin of 2. Person page stays at 8; organisation page stays at 16.
- **Why:** CON-08 `listUnder` takes one organisation id, so the list makes one call per organisation card for last contact (A-06). Batching (kept from round 1, `rollUpsOf` one `whereIn` read) took the list from 34 to 22. Going lower needs a contract change on F-005.
- **Files:** `test-strategy.md` TS-39, `nfr-verification-plan.md` NFR-001 budget row, `plan.md` NFR-PERF-02 row, `tests/performance/register-pages.perf.ts` (`BUDGET.storeCalls.list`).
- **Rejected:** option 3 (drop last contact from list cards) changes FR-002 and A-06.
- **Proposal, not built:** option 1, a multi-id `listUnderMany` on CON-08, goes to the F-005 owner (`review/replanning-items.md`, `sandbox-handoff.md`).
- **Condition (Observed met):** `npm run test:perf:register` passes in full, timing assertions included (5 of 5).
