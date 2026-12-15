// The hero line of Home (F-021 CR-F021-05; FS 9.4 S1): what the features that registered a hero part say, such as
// "6 commitments due this week". It is read once per visit. With nothing to say it draws nothing at all, not an empty line.
import { useEffect, useRef, useState } from "react";
import { homeHeroPartsOf, loadHomeHeroLines } from "../../../../shared/records/home-hero-registry";

export function HomeHeroLine() {
  const [lines, setLines] = useState<string[]>([]);
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    void loadHomeHeroLines(homeHeroPartsOf()).then(setLines);
  }, []);
  if (lines.length === 0) return null;
  return <p className="home-hero-line" data-testid="home-hero-line">{lines.join(" · ")}</p>;
}
