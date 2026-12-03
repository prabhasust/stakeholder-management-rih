// The person's choice to collapse the left navigation at desktop width (F-010 FR-023). It lasts for the session only:
// it is kept in sessionStorage as `yes` or `no` (data-model.md 3.3), and sign-out clears it (clearSessionMarks).
import { useCallback, useState } from "react";
import { NAVIGATION_COLLAPSED_KEY } from "../../../shared/shell/browser-marks";

function readCollapsed(): boolean {
  try {
    return window.sessionStorage.getItem(NAVIGATION_COLLAPSED_KEY) === "yes";
  } catch {
    return false; // storage is blocked: start expanded, the safe default
  }
}

function writeCollapsed(collapsed: boolean): void {
  try {
    window.sessionStorage.setItem(NAVIGATION_COLLAPSED_KEY, collapsed ? "yes" : "no");
  } catch {
    // Storage is blocked: the choice lasts until the next page load, which is acceptable for a layout preference.
  }
}

export function useNavigationCollapse(): { collapsed: boolean; toggle: () => void } {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const toggle = useCallback(() => {
    const next = !collapsed;
    writeCollapsed(next);
    setCollapsed(next);
  }, [collapsed]);
  return { collapsed, toggle };
}
