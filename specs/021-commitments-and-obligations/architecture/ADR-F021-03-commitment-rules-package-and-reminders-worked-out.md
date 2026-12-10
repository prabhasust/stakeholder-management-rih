# ADR-F021-03 — One package of commitment rules; reminders are worked out, never stored

**Status**: Proposed (G3). **Owner**: architect. **Source**: FR-012, FR-014, FR-019, FR-031; constitution P3 (one
definition); spec Key Entities ("whether it is stored is decided at plan"); research R-03, R-04.

## Context
These rules are needed in several places:
- overdue;
- due soon;
- the board column;
- the reminders due on a day.

The places that need them:
- the backend-for-frontend: lists, board, page, Home, timeline, and the person and organisation lists;
- the background service: the reminder check (CR-F021-06);
- later features: F-026 accountability, F-027 dashboards, F-030 briefing, F-031 digest and F-032 sending.

FR-012 says every overdue view uses this rule. A second copy would drift.

## Decision
A new shared package, `packages/commitment-rules/`. It is pure: no I/O, no clock and no store. Its modules:

| Module | What it holds |
|---|---|
| `canberra-date.ts` | `canberraDateOf(instant)`: the Canberra date ("Australia/Sydney") of an instant |
| `due-state.ts` | `isOpen`, `dueStateOf`, `pinnedGroupOf`, `isDueThisWeek` |
| `board-column.ts` | `boardColumnOf`, adopting F-050's board column rule |
| `reminder-schedule.ts` | `readReminderSchedule(text)`: a schedule, or `unreadable` |
| `due-reminders.ts` | `dueRemindersOn(day, source)` (`contracts/commitment-reminders.md`) |

Reminders are **never stored**. Each answer is worked out from the commitments, the schedule and the day asked, so
asking twice gives the same answer (FR-014).

A new field, `dueDateSetOn`, is set at create and on each due-date change (CR-F021-01 A). `due-reminders.ts` returns
nothing for a day before it, so a passed reminder date is never made up.

## Consequences
- There is nothing to migrate, purge or keep in step: no reminder table and no outbox.
- If F-032 needs to keep delivery state, it adds it by its own change request (OI-F021-07).
- Callers pass `today`:
  - the backend works it out from the request instant;
  - the background service works it out from its clock port.

## Alternatives
- **A reminder table written by a nightly job**: a second copy of the truth that goes stale when a due date or the
  schedule changes.
- **The rule inside the backend only**: the background service could not reuse it, which breaks P3.
