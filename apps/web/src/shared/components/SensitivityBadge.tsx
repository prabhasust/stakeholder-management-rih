// The sensitivity badge of FS §9.5 (F-013 FR-018, FR-035): a lock icon and the level's name. The record page shows it
// in the header for Sensitive and Ministerial – restricted records; the level is always given in words, so it never
// depends on colour (NFR-UX-04). Its look is the shared `chip` class (primitives.css).
import { Icon } from "./Icon";
import "./primitives.css";

/** The sensitivity levels as the backend sends them (FS §5.4). */
export type SensitivityLevel = "general" | "sensitive" | "restricted";

const LEVEL_NAME: Record<SensitivityLevel, string> = {
  general: "General",
  sensitive: "Sensitive",
  restricted: "Ministerial – restricted",
};

/**
 * A lock icon and the level's name.
 * @param level the record's sensitivity level from the backend
 */
export function SensitivityBadge({ level }: { level: SensitivityLevel }) {
  return (
    <span className="chip">
      <Icon name="lock" />
      <span>{LEVEL_NAME[level]}</span>
    </span>
  );
}
