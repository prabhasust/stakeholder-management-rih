# ADR-F027-03: Excel, Word and PowerPoint files are written by the hub's own small Office-file writer

**Ready for review (G3).** **Status:** Proposed. **Owner:** architect. **Date:** 2026-12-09. **Source:** FR-017 to FR-020,
FR-049; P15 (no package outside the radar, **Observed** `technology-radar.yaml`: no Office-file library listed); A-08;
DEC-F027-12.

**Context.** Exports and the board pack must hold the same figures as the screen, carry a sensitivity marking and, in
simulated and sandbox mode, "SIMULATED DATA" in every footer. The reporting service's own export cannot serve simulated
mode, and does not give Excel or Word for standard reports **[Confirm]**. Office-file libraries are not on the radar, so
each would need an ADR and a G3 change request.

**Decision.** `services/bff/src/reports/ooxml/` writes the three Open XML formats from one content model
(`export-content.ts`, built from the same `DashboardView` the screen shows): `zip.ts` (stored and deflated entries with
`node:zlib` `crc32` and `deflateRawSync`), `xlsx.ts` (one sheet per area, inline strings only, never formulas), `docx.ts`
(one document with tables), `pptx.ts` (title slide and one slide per area). Each part writes only titles, tables of text
and numbers, headers and footers, and the document property `srih.sensitivity`. Text is XML-escaped; a cell value starting
with `=`, `+`, `-` or `@` is prefixed with `'`. Files are streamed to the caller and not kept.

**Consequences.** No new dependency; a small module the pair can read, tested by opening each file's parts and comparing
them with the view (T-EXP-01, T-EXP-05). No charts inside the files (tables only; the screen's table twins). No Microsoft
365 sensitivity label is applied; the marking is in the content and properties (OI-F027-02). F-033 may reuse the writer.

**Alternatives.** `exceljs`, `docx`, `pptxgenjs` (refused: three packages not on the radar); the service's export API
(refused: not in simulated mode, formats **[Confirm]**, and CON-10's `purpose` names no export); CSV only (refused: FR-017
names Excel, Word and PowerPoint).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
