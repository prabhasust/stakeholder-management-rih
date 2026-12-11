# ADR-F035-01 — Activity doors over F-006, worked out per request as the user

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** FR-001 to FR-008, FR-012 to FR-020, FR-026; NFR-001; FS 6.20 ("no new access path")
- **Context:** the feed gathers changes from many records into one place; one hidden record or field shown there once
  fails the feature (Story 6). F-013's generic record doors cannot merge sources, check two records per item, or keep the
  party-only tables private (research R-04, R-08).
- **Options considered:**
  1. **One contract, `activity-bff.openapi.yaml`, 10 operations (5 read, 5 write) in the backend-for-frontend**, each
     running F-006's read or change sequence as the signed-in user; every item worked out per request over rows the
     user may open. Pros: one access path, reused conventions (RDC-01 to RDC-13), nothing kept. Cons: several store
     calls per page (budget in `nfr-verification-plan.md`).
  2. A stored, pre-built feed per user (fan-out on write). Pros: fast reads. Cons: a copy of records per user that goes
     stale when access changes (FR-008, FR-013, FR-018 need access at the time shown); a new store or job; P7, P20.
  3. F-013 generic doors over the new tables plus client-side merging. Cons: the browser would receive rows the user may
     not see in a merged view, and marks of other users (Q5).
- **Decision:** option 1. Generic doors refuse the four new tables (CR-F035-02 part D).
- **Consequences:** security — one decision per request, a repeat decided again before a kept reply (P7); data — nothing
  copied; cost — none; run — store calls bounded by caps (500 followed, 500 owned records; `whereIn` 100 per call);
  lock-in — none.
- **Reversal:** remove the routes and the web feature folder; the tables stay readable by nobody but the store's own
  history. Cost: low.
- **Sources:** spec F-035 (G2, `eb18ffd30520`); F-013 `record-door-conventions.md` (`40440ee1ef3a`); F-025 ADR-F025-01
  (the same pattern).
