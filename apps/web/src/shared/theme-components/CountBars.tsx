// Counts by group as labelled bar rows with their total (F-051 FR-064; design-system.md 10): the replacement for a donut
// chart. Every number is text beside its word, so the bars add nothing a screen reader needs.
import { StatusBar } from "./StatusBar";

const MAX_GROUPS = 8;

interface CountBarsProps {
  groups: ReadonlyArray<{ name: string; count: number }>;
  total: number;
}

/** The largest 8 groups, with every further one summed, so a long list of types stays readable. */
function drawnGroups(groups: CountBarsProps["groups"]) {
  if (groups.length <= MAX_GROUPS) return groups;
  const rest = groups.slice(MAX_GROUPS).reduce((sum, group) => sum + group.count, 0);
  return [...groups.slice(0, MAX_GROUPS), { name: "Other types", count: rest }];
}

export function CountBars({ groups, total }: CountBarsProps) {
  return (
    <>
      {drawnGroups(groups).map((group) => (
        <StatusBar key={group.name} label={group.name} count={group.count} total={total} detail={`(${Math.round((group.count / total) * 100)}%)`} />
      ))}
      <p className="count-total">Total {total}</p>
    </>
  );
}
