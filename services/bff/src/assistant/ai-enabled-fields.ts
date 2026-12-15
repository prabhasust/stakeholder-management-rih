// F-019 T029: the AI-enabled field list (FR-019; data-model §4; DEC-F019-07, Assumption, most restrictive).
// A field mode is read or set only for a field on this list. In this build it is exactly A-06's capture fields
// (FS-AIC-01) on `capture-item`. Any other field, every hidden field included, is refused `400 bad_request` naming
// `column`. A later feature (F-020) adds a field by changing this list in its own reviewed change, never by a request.

export interface AiEnabledField {
  table: string;
  column: string;
}

export const AI_ENABLED_FIELDS: readonly AiEnabledField[] = [
  ...["summary", "sentiment", "topics", "people", "organisations", "roles", "deadlines"].map((column) => ({ table: "capture-item", column })),
  // F-030 CR-F030-02: the AI lines of a briefing pack. Its mode reads `suggest` until a person switches it off.
  { table: "briefing-pack", column: "body" },
];

export function isAiEnabledField(table: string, column: string): boolean {
  return AI_ENABLED_FIELDS.some((field) => field.table === table && field.column === column);
}

export type FieldModeWord = "off" | "suggest";

/**
 * The mode of a field that has no row. F-019 read `suggest` for every field; F-020 makes sentiment the one exception, `off`,
 * until a person has switched it on after the privacy review (SM-01, Q4). One function, so the route that reads a mode and
 * the door that asks the assistant cannot disagree about what "no row" means.
 */
export function defaultModeOf(table: string, column: string): FieldModeWord {
  return table === "capture-item" && column === "sentiment" ? "off" : "suggest";
}
