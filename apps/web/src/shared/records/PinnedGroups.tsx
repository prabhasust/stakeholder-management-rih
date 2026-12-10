// The two pinned groups that head a work list (F-021 FR-017, FR-012; NFR-UX-03): "Overdue" first, then "Due soon", each with
// its count and an icon, so colour is never the only signal. A group with none is not drawn. The caller gives each group's
// rows; the count is the group's whole count, which may be more than the rows on this page.
import type { ReactNode } from "react";
import { Icon } from "../components/Icon";
import "./records.css";

export type PinnedGroupId = "overdue" | "due-soon";

export interface PinnedGroup {
  id: PinnedGroupId;
  title: string;
  count: number;
  children: ReactNode;
}

const ORDER: readonly PinnedGroupId[] = ["overdue", "due-soon"];
const ICON = { overdue: "overdue", "due-soon": "cooling" } as const;

export function PinnedGroups({ groups }: { groups: readonly PinnedGroup[] }) {
  const shown = ORDER.flatMap((id) => groups.filter((group) => group.id === id && group.count > 0));
  return (
    <>
      {shown.map((group) => (
        <section key={group.id} className="pinned-group" data-testid="pinned-group" data-group={group.id}>
          <h3 className="pinned-group-heading">
            <Icon name={ICON[group.id]} />
            {`${group.title} (${group.count})`}
          </h3>
          {group.children}
        </section>
      ))}
    </>
  );
}
