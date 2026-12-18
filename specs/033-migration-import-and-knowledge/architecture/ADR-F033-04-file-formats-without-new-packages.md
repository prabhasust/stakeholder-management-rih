# ADR-F033-04 — Read CSV and create the blank workbook without a new package

**Status**: Proposed (architect decides at G3). **Source**: FR-001, FR-033; SIM §5.8 (ARIA as CSV);
`governance/standards/technology-radar.yaml` 2.7.0 (anything not listed is hold; no CSV or xlsx library listed,
**Observed**); constitution P3, P15.

## Context
Two file formats are needed: reading the ARIA CSV files, and the bytes of an empty workbook that CON-07 uploads once
per list before writing tables through Graph (Graph's workbook calls need an existing `.xlsx` file [Confirm]).

## Options considered
1. **A CSV package and an xlsx package** — not on the radar: an ADR to add them, a G3 change request and a licence
   check (SC-22); two dependencies for two small jobs.
2. **A blank workbook file committed as a binary** — not readable or reviewable by the pair (P2); origin unclear.
3. **Small readable modules (chosen)**: `services/bff/src/migration/csv-reader.ts` (RFC 4180: quoted fields,
   doubled quotes, CRLF or LF, header row; never evaluates a formula; refuses a row wider than 60 columns) and
   `connectors/excel-workbooks/blank-workbook.ts` (writes the minimal Office Open XML parts — content types,
   relationships, workbook with sheets `List` and `About`, two empty sheets — into a stored ZIP using `node:zlib`
   `crc32`; about 80 lines; deterministic bytes).

## Decision
Option 3; no new package.

## Consequences
- Unit tests pin both: CSV cases (quotes, commas, newlines in fields, empty fields, a formula-like value kept as text);
  the blank workbook's bytes hash and its listed parts.
- [Confirm] that Excel for the web opens the blank workbook and accepts the table calls on it — a person checks in
  sandbox before the first sandbox export (OI-F033-03). If it does not, option 1 for xlsx is raised as an ADR then.

## Reversal
Swap either module for an approved package behind the same function.
