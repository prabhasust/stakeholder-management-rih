# ADR-004 (F-012): In-process interval scheduler with an injected clock

**Status**: Proposed (G3) | **Date**: 2026-12-01 | **Owner**: tech lead

## Context
Every job has a schedule and a manual trigger (FR-002, SIM-RT-04). When scheduled times pass while the service is stopped, the job runs once, late, with the first missed time and the count (D-Q4). Schedules are settings (A-04, BE-06).

## Decision
A schedule is `{ anchor, everyMinutes }`. The last scheduled time is read as the `startTime` of the newest `startedBy: schedule` entry from `RunHistoryStore.latestScheduled(jobId)`; with none, the anchor is the first due time. For a real restart this depends on the durable store (DEC-F012-02). The scheduler computes due times between that time and now from an injected `Clock`, starts at most one run per job, and marks it late with `firstMissedTime` and `missedCount` when more than one time was due. No cron library.

## Consequences
Exact missed counts; tests move time without waiting. An interval anchored in UTC shifts by an hour of local time across a daylight-saving change in `Australia/Sydney`; a later job needing a fixed local time asks for a calendar rule by a change to this plan.

## Alternatives
A cron library (new dependency). One timer per job with no catch-up (breaks D-Q4).

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/spec.md` (D-Q4, A-04) | G2-approved | `c5c7fc6d6cfa` |
| `governance/baseline/integration-simulation-spec.md` (SIM-RT-04) | v1.5 | `8c40d051c99b` |
