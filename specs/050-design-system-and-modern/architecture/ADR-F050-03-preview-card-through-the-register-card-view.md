# ADR-F050-03: The hover preview card reads the register door's card view

**Status**: Proposed (G3) | **Date**: 2026-12-06 | **Deciders**: architect (G3) | **Feature**: F-050

## Context

FR-016: the preview card shows a person's avatar, name, position title, organisation, status, primary owner and trust
strip (an organisation's name, type, parent, status and trust strip), asks only for those fields (FS §9.8), and uses an
existing read door. F-013's generic `getRecord` with `fields` gives neither the organisation's name nor the primary
owner without two more calls; F-014's full record view returns linked lists and Roles seen the card does not show.

## Decision

Add an optional query `view` (`record` default, `card`) to F-014's existing `getPersonRecord` and
`getOrganisationRecord` (CR-F050-03 part A). With `view=card` the backend reads the record, the current owner
assignments and the nearest visible organisation as the user (3 store calls), and returns `StakeholderCardView`
(F-014's card fields plus organisation type, masked fields and `trust`). The web app asks after a 400 ms pointer rest or
on keyboard focus, once per opening, and keeps nothing after the card closes. For other tables, later features use
F-013 `getRecord` with `fields`.

## Consequences

- One access path: F-014's view code (nearest visible organisation, owners, masking) and F-006's read sequence; the
  access probe covers it as part of the existing door.
- A restricted record's card read writes one access-log entry, like any read (F-006); a card that cannot log fails
  closed (`log_unavailable`) and shows the error state.
- Hovering a long list makes at most one request per card opened; the backend's rate limit applies unchanged.

## Alternatives considered

A new card door (the spec forbids new doors); the full record view (asks for more than it shows; up to 8 store calls).

## Sources

FR-016, FR-027 (spec `4a1df4f60cc9`); FS §9.8, FS-ACC-03 to FS-ACC-05 (FS v1.5 `40af607252ed`); F-014
`register-bff.openapi.yaml` `122511091703`.
