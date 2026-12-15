// Whether the screen matches a width rule, kept up to date. Used where a component, not only its style, changes with
// the width (the detail panel is a dialog on a narrow screen).
import { useEffect, useState } from "react";

export function useMediaQuery(query: string): boolean {
  // A test environment may have no matchMedia: it then reads as not matching.
  const read = () => typeof window.matchMedia === "function" && window.matchMedia(query).matches;
  const [matches, setMatches] = useState(read);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
}
