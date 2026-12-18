// F-027 T042 (FR-005; FS section 9.5): an area with nothing to count: one sentence, and one action when filters caused it.
import { EmptyState } from "../../shared/shell/EmptyState";
import { GhostButton } from "../../shared/theme-components/GhostButton";
import { DASHBOARD_WORDS } from "./dashboard-messages";

export interface AreaEmptyProps {
  filtered: boolean;
  onClearFilters: () => void;
}

export function AreaEmpty({ filtered, onClearFilters }: AreaEmptyProps) {
  if (!filtered) return <EmptyState text={DASHBOARD_WORDS.nothingToShow} action={null} />;
  return <EmptyState text={DASHBOARD_WORDS.noMatch} action={<GhostButton label="Clear filters" onClick={onClearFilters} />} />;
}
