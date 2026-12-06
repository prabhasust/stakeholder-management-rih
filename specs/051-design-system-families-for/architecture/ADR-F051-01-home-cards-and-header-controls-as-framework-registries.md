# ADR-F051-01: Home cards and header controls are front-end framework registries, not backend doors

**Status**: Proposed (G3) | **Date**: 2026-12-07 (revised 7 Dec 2026 after plan feedback 1) | **Deciders**: architect (G3); tech lead | **Feature**: F-051

## Context

FR-041 says a later feature fills a Home row "by registering a Home card through the F-013 framework, the same way it registers a quick-create action (F-013 FR-021)". The registered card must appear only for a user who may open its record. FR-036 says the Ask button and the capture inbox count show only when their feature exists (the count only once F-018 is merged and switched on), and F-010's rule (Q4) is that a header control whose feature is not built is not shown. No switch for Ask or the capture inbox exists in the web settings (`web-settings.ts`, observed). A-08 asks for an ADR and a change request if this changes the framework's public interface.

## Decision

1. **`apps/web/src/shared/records/home-card-registry.ts`** (new, beside `quick-create-registry.ts`, same shape): `registerHomeCard({ row, id, load })` returns its removal; `useHomeCards(row)` returns the registrations. The rows are `due-soon`, `recent-changes`, `to-confirm`, `needs-attention` and `open-risks`. `load()` is the registering feature's call to **its own existing door as the signed-in user**. Home draws only what `load()` returns, so access is decided by that door (F-006). Home never filters, counts or reads anything itself for these cards. (The two donut charts are not cards of the registry: they read the count door of ADR-F051-03.)
2. **One rule for a read's outcome** (plan feedback 1, section 7): a refused read (403 or 404) draws nothing for that card, with no error text that hints at the record, and the row shows its empty state if no card is left; an unavailable read (429, 503, network) shows F-013's general message for that row only, naming no record. This is the same rule in the contract, the data model, the threat model and TS-08.
3. **A card's trust facts come from the read's reply**: `HomeCardItem.trust` is the door's `TrustFacts` as returned (ADR-F050-02), never a value the registering feature writes itself. An item without it is dropped. TS-08 checks that the strip equals the reply.
4. **`apps/web/src/shared/shell/header-controls.ts`** (new): `registerHeaderControl({ place, render })`, where `place` is `"ask"` or `"capture-inbox"` only. The header draws a place only when something is registered there. The `notifications` place is not in the type. Adding it later is a change request by the notifications feature (F-032).
5. Both registries are module-level stores read with `useSyncExternalStore`, as `quick-create-registry.ts` is. They hold no data, only functions.
6. Both are additive exports of the framework. Nothing existing changes. Recorded in CR-F051-03 (F-013 building blocks) and CR-F051-02 (F-010 shell header).

## Consequences

- No new door for registrations, no HTTP contract change. A registration cannot widen access, because it can only show what its own door returned to this user.
- F-018 registers "To confirm" and the capture inbox count, F-021 registers "Due soon", "Needs attention" and "Recent changes" items, F-023 registers "Open risks", and F-028 registers Ask. Until then Home shows designed empty states and the header shows no Ask or count (A-06).
- Tests cover the grant case, the refusal case (nothing drawn, no text), the unavailable case (message in that row only) and the trust-strip-equals-reply case with a test registration (TS-08).

## Alternatives considered

A backend "home" door that gathers every feature's items (a new door, one door reading many stores); profile switches for Ask and the count (they would show a control with no feature behind it, against F-010 Q4); Home calling each feature's list door directly (Home would have to know every feature).

## Sources

FR-036, FR-041, A-04, A-08 (spec, revised); plan feedback 1 sections 6 and 7; F-013 FR-021 and `quick-create-registry.ts` (`841375264c1a`); F-010 spec Q4; `feature-pages.ts` (`a442be2672db`).
