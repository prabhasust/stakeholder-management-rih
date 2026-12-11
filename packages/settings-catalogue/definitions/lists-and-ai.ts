// F-034 data-model section 4: list sizes, the suggested questions, and the settings this area only shows.
import type { SettingDefinition } from "../kinds";

export const LISTS_AND_AI_DEFINITIONS: SettingDefinition[] = [
  {
    key: "records.listPageSize", name: "Rows per list page", description: "How many rows a record list shows on a page.",
    kind: "whole-number", unit: "rows", limits: { min: 1, max: 100 }, fsDefault: 25, change: "here", ownedBy: "F-013",
  },
  {
    // F-028 allows 2,000 characters a question; 300 here so the whole list fits one setting value (data-model section 4).
    key: "assistant.suggestedQuestions", name: "Suggested questions in Ask", description: "The questions the Ask pane offers. One to five questions.",
    kind: "list", unit: "", limits: { minItems: 1, maxItems: 5, itemKind: "text", itemMin: 1, itemMax: 300 },
    fsDefault: ["What does the hub hold on this organisation?"], change: "here", ownedBy: "F-028",
  },
  {
    key: "ai.enabled", name: "AI features on", description: "Whether the hub's AI features are switched on for everyone.",
    kind: "on-off", unit: "", limits: {}, fsDefault: true, change: "read-only", readOnlyReason: "Changed only through the AI controls (F-019)", ownedBy: "F-019",
  },
  {
    key: "sensitivity.levels", name: "Sensitivity levels", description: "The names of the sensitivity levels.",
    kind: "fixed-text", unit: "", limits: { maxLength: 500 }, fsDefault: "General, Sensitive, Ministerial – restricted", change: "read-only",
    readOnlyReason: "Changed only with the access settings", ownedBy: "F-005",
  },
  {
    key: "statusRating.scale", name: "Status rating scale", description: "The names of the status rating values, before the scale moved to Reference lists.",
    kind: "fixed-text", unit: "", limits: { maxLength: 500 }, fsDefault: "Strong, Steady, Cooling, At risk", change: "read-only", readOnlyReason: "Changed in Reference lists", ownedBy: "F-005",
  },
  {
    key: "sentiment.scale", name: "Sentiment scale", description: "The names of the sentiment values, before the scale moved to Reference lists.",
    kind: "fixed-text", unit: "", limits: { maxLength: 500 }, fsDefault: "Positive, Neutral, Negative", change: "read-only", readOnlyReason: "Changed in Reference lists", ownedBy: "F-005",
  },
];
