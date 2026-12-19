# ADR-F031-05 — A user's digest choice is a row of its own table, owned by that user

**Status**: Proposed (architect; security lead consulted). **Date**: 2026-12-15. **Feature**: F-031. **Resolves**: the
store part of spec OI-04.

## Context

FR-021: each user chooses channel (email or Teams) and weekday; no other user may change it. FS §5.2 lists "Digest
Preference" as a (Release 2) table. P20: hub records live in Dataverse. F-018 already has an owner-only table pattern:
`x-owner-column` with mock rule RS-21 (**Observed**: `mocks/record-store/capture-owner-rule.ts`, used by
`srih_calendaroptin`).

## Decision

- New table `srih_digestchoice` (canonical `digest-choice.schema.json`): `user` (owner column), `channel`
  (`teams` | `email`), `day` (weekday), common columns; `scope: hub-wide`, `sensitivity: general`; one active row per user.
- Written and read by its user through `getDigestChoice` and `changeDigestChoice` (no user id in the request).
- `changeDigestChoice` is last-write-wins: no `If-Match`, no 412, no `version` in `DigestChoiceView`. Why: only the
  owner writes the row, the two fields (channel, day) carry no cross-user race, and the user's latest save is what they
  meant (DEC-F031-19, **Proposal**).
- RS-21 applies by naming `x-owner-column: user`; no new user-facing mock rule.
- Read with no user only by the no-user settings read (CR-F031-01 option B; columns `user`, `channel`, `day`).

## Consequences

- One schema addition (CR-F031-02 part C); the real store needs the owner-only row rule (a person, with F-018's).
- F-032 may later absorb it into general notification preferences by its own ADR.

## Alternatives rejected

A column on the internal person (only the directory sync may write it); a setting row per user (settings are the
administrator's); the browser (not durable, and the job could not read it).
