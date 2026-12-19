# ADR-F031-04 — The weekly notice job is a five-minute check with one item per user per digest week

**Status**: Proposed (architect). **Date**: 2026-12-15. **Feature**: F-031.

## Context

FR-016, FR-020, NFR-PERF-08: a notice at 7:00 am Canberra time (with daylight saving) on each user's own day, within 5
minutes, exactly one per week even after a re-run, a retry or an outage. F-012's scheduler runs a job at
`anchor + n × everyMinutes` (**Observed**: `services/background/src/domain/scheduler.ts`), with no time zone or weekday.

## Decision

- Job `weekly-digest-notices` in F-012's background service, `everyMinutes: 5`.
- Each run works out every holder's latest digest time and digest week (`packages/data-quality-rules`, Australia/Sydney
  through `Intl`) and makes one work item `weekly-digest-notices:<hubUserId>:<digestWeek>`. F-012's item idempotency
  (FR-006) gives at most one notice per user per week; only the latest week is considered, so an outage gives one.
- The item puts a `NoticeRequest` into a new background port `NoticeRequestOutbox` (in memory in simulated mode). F-032
  sends (OI-02). Contract: `contracts/digest-notice-job.md`.

## Consequences

- 288 short runs a day; each reads four setting rows, the choice rows and the hub groups' members (no business record).
- A user who changes their day after this week's notice gets the next one next week.
- Daylight-saving weekends need no special case.

## Alternatives rejected

Seven weekly anchors (drift by an hour at each change); a cron library (new dependency; F-012 ADR-004 chose none).
