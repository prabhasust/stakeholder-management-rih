# CR-F025-06 — Design reference (`design/design-system.md`) and shared tones (F-050/F-051): two patterns, one mapping

**Status**: Proposed (G3); **to be decided before the tasks are approved** (OI-F025-04). **Owner**: product owner
(design reference); F-050 owner for `status-tones.ts`. **Needed by**: FR-012, FR-013, FR-024; `design-system.md` §13
("a new pattern is added to this file first", **Observed** lines 566-568); research R-16. Decision: DEC-F025-04.

## Part A — two new patterns in `design/design-system.md`

Proposed text (a new subsection under the components or charts section, placed where the owner chooses):

1. **Scatter map** (FS-PRI-03; design reference §1.6 without rings, Q4): a square plot inside a §8 `Card`; two axes
   with numbered steps and axis words; each point a round button sized in five steps (`space` tokens) with the
   category chart colour (`color.chart.category.1`), a status marker beside it (status pill style: icon and word);
   points sharing a place merge into one button that says how many; arrow keys move between points; "Show as a table"
   toggle with a sortable table; under 768 px the table shows first. Legend in words.
2. **Count grid** (heat map; the pattern F-023's risk matrix already follows): rows by a record, columns by a status;
   each cell a button with the count in words; filled with the column's status token when the count is at least 1,
   else the neutral card colour; arrow keys between cells; "Show as a table"; under 768 px the table shows first.

## Part B — one relationship status mapping

`apps/web/src/shared/components/status-tones.ts`: add `RELATIONSHIP_STATUS_TONES` (`strong` → `good`, `steady` →
`steady`, `cooling` → `cooling`, `at-risk` → `risk`) beside `PERSON_STATUS_TONES` (**Observed** line 8), so the pill,
chip, marker, heat cell, F-027 and F-030 use one mapping.

## Tests
TS-30 (no literal; screens render the shared parts; amber cells use `--color-status-cooling`), TS-29 (contrast).
