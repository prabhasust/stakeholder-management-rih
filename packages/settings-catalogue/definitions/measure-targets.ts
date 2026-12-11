// F-034 data-model section 4 (FR-024): the targets the six success measures are judged against (FS section 11).
import type { SettingDefinition } from "../kinds";

export const MEASURE_TARGET_DEFINITIONS: SettingDefinition[] = [
  {
    key: "measure.target.captureRate", name: "Target: capture rate", description: "The share of captured items that must be confirmed. At least this much.",
    kind: "percentage", unit: "%", limits: { min: 1, max: 100 }, fsDefault: 80, change: "here", ownedBy: "F-034",
  },
  {
    key: "measure.target.sixWeekQuestion", name: "Target: six-week question",
    description: "What the six-week question must achieve. The words are replaced as a whole when they are changed.",
    kind: "fixed-text", unit: "", limits: { maxLength: 500 }, fsDefault: "Answered with sources; checked as accurate", change: "here", ownedBy: "F-034",
  },
  {
    key: "measure.target.briefingTime", name: "Target: briefing time", description: "How long a briefing may take to prepare. Under this many minutes.",
    kind: "minutes", unit: "minutes", limits: { min: 1, max: 60 }, fsDefault: 5, change: "here", ownedBy: "F-034",
  },
  {
    key: "measure.target.commitments", name: "Target: commitments with owner and due date",
    description: "The share of open commitments that must have both an owner and a due date.",
    kind: "percentage", unit: "%", limits: { min: 1, max: 100 }, fsDefault: 100, change: "here", ownedBy: "F-034",
  },
  {
    key: "measure.target.aiTrust", name: "Target: AI lines that carry a source", description: "The share of AI lines that must carry a source.",
    kind: "percentage", unit: "%", limits: { min: 1, max: 100 }, fsDefault: 100, change: "here", ownedBy: "F-034",
  },
  {
    // DEC-F034-09: every pilot user, until the product owner sets a lower number in writing.
    key: "measure.target.use", name: "Target: pilot users active each week", description: "The share of pilot users who must open the hub each week. It stays at 100.",
    kind: "percentage", unit: "%", limits: { min: 100, max: 100 }, fsDefault: 100, change: "here", ownedBy: "F-034",
  },
];
