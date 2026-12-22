# ADR-F030-03 — Word through F-027's writer; PDF through a small writer of the hub's own

- **Status:** proposed (architect at G3; the product owner decides DEC-F030-13 on PDF tagging)
- **Requirements driving it:** FR-020, FR-035, SC-008; FS-BRF-06; NFR-SEC-D03; SIM-PRN-08; constitution P3, P15
- **Context:**
  - A Reviewed pack is exported to Word and to PDF, with labels, sources, status, filters, the sensitivity level in words on every page and "SIMULATED DATA" on every page.
  - F-027 built `services/bff/src/reports/ooxml/docx.ts` (`docxOf(ExportContent)`) and the marking header and footer (ADR-F027-03).
  - No PDF writer or PDF package exists (**Observed** root `package.json`), and the radar lists none, so anything unlisted is "hold" until an ADR approves it.
- **Options considered:**
  1. **Reuse `docxOf`, and write `pdfOf(ExportContent)` (chosen)**:
     - the PDF writer is about 300 lines: PDF 1.7, the standard 14 Helvetica fonts (no embedding), WinAnsi encoding, one content stream per page, a header and footer per page, and line wrapping by the font's width table;
     - Pros: no dependency; the same content model for both formats; readable code.
     - Cons: the PDF is untagged (screen readers get less structure); characters outside WinAnsi are written as `?`, counted in a diagnostic and listed for review (synthetic names are Latin).
  2. **`pdfkit` or `pdf-lib`**:
     - Pros: mature, can tag and embed fonts.
     - Cons: a new dependency with an ADR, a G3 change request, a licence and supply-chain review, and its own release cycle.
  3. **A headless browser printing the Preview:**
     - Pros: high fidelity.
     - Cons: a very large dependency, and it runs a browser in the BFF.
  4. **Convert through Microsoft Graph:** it puts the file in SharePoint, and "the hub keeps no copy" (FR-020) forbids that.
- **Decision:** option 1.
  - CR-F030-06 extends F-027's `Marking` with `restricted` ("Sensitivity: Ministerial – restricted"), because a pack can draw on restricted records.
  - A briefing gets its own `briefingExportContentOf(pack)` mapping in `services/bff/src/briefings/export/`: each section becomes one table (Label | Line | Sources), and Open commitments its own columns.
  - The file name is `briefing-<yyyy-mm-dd>.<ext>`, with no subject name.
  - Text is XML-escaped (docx) or PDF-string-escaped (pdf). A value starting with `=`, `+`, `-` or `@` is not a risk in Word or PDF, but the F-027 escaping is reused unchanged.
- **Consequences:**
  - **Accessibility:** the Word file is the accessible format. DEC-F030-13 asks the product owner whether an untagged PDF is acceptable for the MVP; if not, option 2 is reopened before G4.
  - **Security:** neither writer runs scripts or embeds links other than source links. PDF links are written as URI actions only for `link` values the BFF built itself.
  - **Cost:** none.
  - **Lock-in:** none.
- **Reversal:** remove `pdf/` and the `pdf` format value. Word stays. No data.
- **Sources:** F-027 `research.md` R-08 and ADR-F027-03 (merged); `services/bff/src/reports/export-content.ts:13,121` (**Observed**); technology radar 2.7.0; ISO 32000-1 (PDF 1.7) public specification.
