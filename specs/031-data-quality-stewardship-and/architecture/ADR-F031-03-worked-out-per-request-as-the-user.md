# ADR-F031-03 — Flags, lists, measures and the digest are worked out per request, as the user

**Status**: Proposed (architect; security lead consulted). **Date**: 2026-12-15. **Feature**: F-031.

## Context

FR-003, FR-008, FR-010, FR-019: every list, count, flag, measure and digest item covers only what the viewer may open;
a stale flag must not reveal a hidden interaction (A-05). FR-017: the digest is built when opened, as the user, and is
not stored. P20: custom components keep no copy of business records. FR-023: no record changes except by a person, the
directory sync or the review-date rule.

## Decision

- New backend modules `services/bff/src/data-quality/` and `services/bff/src/digest/` compute everything per request from
  records read with F-006's read sequence **as the signed-in user** (CON-08), and from settings read as the user
  (F-034's reader). Nothing derived is stored, cached across requests or written back.
- The pure rules (review state, stale reasons, the next review date, digest time, window and week) live in a new shared
  package **`packages/data-quality-rules`**, used by the backend, the background job and the generator's answer key
  inputs, so the rule has one definition (P3). F-025 may reuse its stale rule (it uses the same `stale.days`).
- Steward eligibility and candidates use F-009's membership record (in backend memory) and F-014's
  `accessOfNamedUser`/`mayOpen` (reused).
- Store-call budgets per door (Proposal): summary ≤ 40, list page ≤ 40, record flags ≤ 8, digest ≤ 30 at Local scale.

## Consequences

- No new store, cache or background computation; results always follow the current access settings (P7).
- Cost: more store reads per page than a stored flag would need; within the budgets and the existing API limits.
- Year-3 volumes may need paging the source reads; carried to F-036 (A-12).

## Alternatives rejected

A nightly job that stores flags and measures (needs a no-user read of business records, D19; a stale copy; one answer
for every viewer breaks A-05). A stored digest (FR-017 forbids it).
