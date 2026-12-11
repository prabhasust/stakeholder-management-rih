// F-033 T073 (ADR-F033-04): the empty `.xlsx` the export starts from. It is built with `node:zlib` and no spreadsheet package. The
// bytes are made in the connector, which is the only place that sends a file to the drive (the connector creates the file when it
// writes a list), so this file only gives the BFF the same function: a test can then show that the blank workbook is the one the
// connector sends, and the BFF has no second copy that could drift.
export { blankWorkbook } from "../../../../connectors/excel-workbooks/blank-workbook";
