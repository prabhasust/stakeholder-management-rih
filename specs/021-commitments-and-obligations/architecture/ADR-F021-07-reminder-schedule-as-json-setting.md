# ADR-F021-07 — The reminder schedule is a JSON value of the existing setting `commitment.reminders`

**Status**: Proposed (G3). **Owner**: architect; product owner (the default). **Source**: FR-013, FR-016; FS 5.4 ("7
days before, 1 day before, on the day, then weekly while overdue"), FS-ADM-01 @ Functional Specification v1.5;
constitution P16; research R-17.

## Context
The setting row `commitment.reminders` already exists in the records seed. It is hub-wide and general.
- Its value is free text: `"7 days before, 1 day before, on the day, then weekly while overdue"`.
- No code reads it.
- **Observed**: `data/synthetic/seeds/sys-006.json`; built at `data/synthetic/hub-records.ts:237`.

FR-013 needs two things:
- the schedule changes with no code release;
- only the hub administrator may change it.

## Decision
- **Value**: JSON text, checked against `contracts/reminder-schedule.schema.json`. The default is
  `{"offsetsDays":[-7,-1,0],"overdueEveryDays":7}`.
- **Who writes it**: the hub administrator only, through F-006's existing setting-change door
  (`services/bff/src/api/access-settings-routes.ts`). A validator for this key is added there, as CR-F016-02 E did for
  `interaction.types` (CR-F021-02 C). F-034 builds the screen.
- **When the value is unreadable**, no reminder is due. Unreadable means:
  - the row is missing;
  - the text is not JSON; or
  - the value breaks the schema.

  The answer then carries `scheduleReadable: false`. The background check raises a support alert through
  `SupportAlertSink.raise` (**Observed** `services/background/src/domain/ports/support-alert-sink.ts:24-26`). No user
  sees an error (FR-016).

## Consequences
- The pack reseeds the row with the JSON default, replacing the free text.
- The 4,000-character limit of `setting.value` is far above the largest valid value.

## Alternatives
- **Parse the free text**: fragile, and a change cannot be checked.
- **A settings table for schedules**: more than one setting needs.
- **Offsets in code**: breaks FR-013 and P16.
