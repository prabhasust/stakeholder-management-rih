// F-026 T035 (FR-004, FR-013, FR-014, F-050 FR-031; contracts/accountability-screens-ui.md UI-03): the list grouped by owner.
// Each group is a card headed by the owner's initials and name, and nothing else: no number, rank or other measure
// (Q3, P-02). Inside a group, F-021's pinned groups "Overdue" then "Due soon", without numbers (CR-F026-01), then the
// other rows. The rows come in the backend's order (data-model section 6), so groups are taken as they come.
import { Avatar } from "../../shared/components/Avatar";
import { Icon } from "../../shared/components/Icon";
import { PinnedGroups } from "../../shared/records/PinnedGroups";
import { DUE_SOON_WORD, OVERDUE_WORD } from "../../shared/design-messages";
import type { AccountabilityRowData } from "./accountability-client";
import { ACCOUNTABILITY_WORDS } from "./accountability-messages";
import { AccountabilityTable } from "./AccountabilityRow";
import "../../shared/theme-components/theme-components.css";

interface OwnerGroup {
  key: string;
  name: string;
  rows: AccountabilityRowData[];
}

/** The rows split into owner groups, in the order they came; "No owner" is the backend's last group. */
function groupsOf(rows: readonly AccountabilityRowData[]): OwnerGroup[] {
  const groups: OwnerGroup[] = [];
  for (const row of rows) {
    const key = row.owner?.id ?? "no-owner";
    const last = groups.at(-1);
    if (last?.key === key) last.rows.push(row);
    else groups.push({ key, name: row.owner?.displayName ?? ACCOUNTABILITY_WORDS.noOwner, rows: [row] });
  }
  return groups;
}

function OwnerGroupCard({ group, continued }: { group: OwnerGroup; continued: boolean }) {
  const overdue = group.rows.filter((row) => row.dueState === "overdue");
  const dueSoon = group.rows.filter((row) => row.dueState === "due-soon");
  const rest = group.rows.filter((row) => row.dueState === "none");
  const heading = continued ? `${group.name} ${ACCOUNTABILITY_WORDS.continued}` : group.name;
  return (
    <section className="theme-card band-card accountability-owner" data-testid="owner-group" aria-label={heading}>
      {/* The owner's name in the panel's band, beside their initials (or a person icon for "No owner"). */}
      <div className="panel-band">
        {group.key === "no-owner"
          ? <span className="panel-band-tile" aria-hidden="true"><Icon name="people" /></span>
          : <Avatar name={group.name} besideName />}
        <h2 className="panel-band-title">{heading}</h2>
      </div>
      <PinnedGroups showCount={false} groups={[
        { id: "overdue", title: OVERDUE_WORD, count: overdue.length, children: <AccountabilityTable rows={overdue} label={`${group.name}: ${OVERDUE_WORD}`} /> },
        { id: "due-soon", title: DUE_SOON_WORD, count: dueSoon.length, children: <AccountabilityTable rows={dueSoon} label={`${group.name}: ${DUE_SOON_WORD}`} /> },
      ]} />
      {rest.length > 0 && (
        <section className="pinned-group accountability-other">
          {/* Named only when a pinned group sits above it, so a lone table is not given a heading it does not need. */}
          {rest.length < group.rows.length && <h3 className="pinned-group-heading"><Icon name="list" />{ACCOUNTABILITY_WORDS.otherItems}</h3>}
          <AccountabilityTable rows={rest} label={group.name} />
        </section>
      )}
    </section>
  );
}

/**
 * The page's rows by owner. `continuedOwnerKey` is the owner whose group ran on from the previous page: its heading
 * says "(continued)" (UI-03).
 */
export function AccountabilityOwnerList({ rows, continuedOwnerKey }: { rows: readonly AccountabilityRowData[]; continuedOwnerKey?: string }) {
  return (
    <>
      {/* The saved-views place of the list pattern is kept empty: no menu is drawn until F-027 (FR-004). */}
      <div data-testid="saved-views-place" className="accountability-saved-views" />
      {groupsOf(rows).map((group, index) => (
        <OwnerGroupCard key={group.key} group={group} continued={index === 0 && group.key === continuedOwnerKey} />
      ))}
    </>
  );
}
