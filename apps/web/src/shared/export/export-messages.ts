// The words of the Export to Excel and Refresh workbook blocks (F-033 data-model §8; UI-09, UI-10). The first three are the data
// model's, word for word; the rest are the block's own labels and are plain language, with no mention of scopes.
export const EXPORT_WORDS = {
  too_many_rows: "This list has more than 10,000 rows. Narrow it with a filter, then export.",
  export_left_out: "Some columns or rows weren't exported because the workbook can't hold that information.",
  refresh_overwrites: "Refreshing replaces the list in your workbook. Changes you made to the list are lost.",
  /** A refresh for a workbook that is not in the user's drive. The words never say whether anyone else has one. */
  workbook_missing: "That workbook isn't in your drive any more. Export it again.",
  export: "Export to Excel",
  refresh: "Refresh workbook",
  replace: "Replace the workbook",
  working: "Working…",
  openInExcel: "Open in Excel",
} as const;

/** The refusal codes of a 409 this block has words for. */
export type ExportRefusal = "too_many_rows" | "refresh_overwrites";

export const isExportRefusal = (code: string | undefined): code is ExportRefusal => code === "too_many_rows" || code === "refresh_overwrites";
