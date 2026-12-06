// F-019 T029: the AI-enabled field list (FR-019; data-model §4; DEC-F019-07, Assumption, most restrictive).
// A field mode is read or set only for a field on this list. In this build it is exactly A-06's capture fields
// (FS-AIC-01) on `capture-item`. Any other field, every hidden field included, is refused `400 bad_request` naming
// `column`. A later feature (F-020) adds a field by changing this list in its own reviewed change, never by a request.

export interface AiEnabledField {
  table: string;
  column: string;
}

export const AI_ENABLED_FIELDS: readonly AiEnabledField[] = ["summary", "sentiment", "topics", "people", "organisations", "roles", "deadlines"]
  .map((column) => ({ table: "capture-item", column }));

export function isAiEnabledField(table: string, column: string): boolean {
  return AI_ENABLED_FIELDS.some((field) => field.table === table && field.column === column);
}
