// The person's density choice for this session (F-050 FR-007): "comfortable" or "compact". It is read from the browser mark
// when the menu is shown, set on the document at once, and cleared at sign-out (browser-marks.ts holds the one place).
import { useCallback, useEffect, useState } from "react";
import { readDensity, writeDensity, type Density } from "../../../shared/shell/browser-marks";

export function useDensity(): { density: Density; choose: (density: Density) => void } {
  const [density, setDensity] = useState<Density>(readDensity);
  // A choice made on an earlier page applies as soon as a page with the menu opens.
  useEffect(() => {
    document.documentElement.setAttribute("data-density", density);
  }, [density]);
  const choose = useCallback((next: Density) => {
    writeDensity(next);
    setDensity(next);
  }, []);
  return { density, choose };
}
