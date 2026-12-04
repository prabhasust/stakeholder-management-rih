# ADR-F013-03 — Building blocks in plain React with F-010's tokens, no new package

- **Status**: Proposed (F-013 plan; a person accepts at G3). Closes spec OI-01.
- **Requirements**: FR-008 to FR-022, FR-035 to FR-038, FR-043, FR-044; constitution P3, P13, P15

## Context

The radar lists a table component package at `trial`; taking it needs an ADR and a G3 change request (spec OI-01).
F-010 built the shell with no router or UI package (ADR-F010-03, Observed).

## Options

1. React `19.3.1` components, a native `<table>` with `aria-sort`, native `<details>` for sections, F-010's design
   tokens and History-API routing.
2. The trial table package for the list.
3. A full component library.

## Decision

Option 1. Nothing the spec asks for (25 to 100 rows per page, one sort column, equality filters) needs
virtualisation, column resizing or a grid. The blocks live in `apps/web/src/shared/records/` and
`apps/web/src/shared/components/`, named for later features.

## Consequences

- No new dependency, licence or bundle-size review; accessibility is in code the pair can read and is tested with the
  existing `@axe-core/playwright` 4.14.1.
- A later feature that needs a data grid raises its own ADR.
