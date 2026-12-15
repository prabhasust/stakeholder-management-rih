// Home's rows that later features fill (F-051 FR-041, FR-055; contracts/families-ui.md 5). Each card loads its
// registrations once per visit. With nothing to draw it shows a sentence on what will appear, never a count.
import { useEffect, useRef, useState } from "react";
import type { IconName } from "../../../../shared/components/icon-name";
import { InAppLink } from "../../../../shared/components/InAppLink";
import { Skeleton } from "../../../../shared/components/Skeleton";
import { StatusPill } from "../../../../shared/components/StatusPill";
import { TruncatedText } from "../../../../shared/components/TruncatedText";
import { formatDate, formatDateTime, formatRelative } from "../../../../shared/format/date-time";
import {
  homeCardsOf, isDrawableRiskGrid, loadHomeRow, problemToShow, RISK_SCALE,
  type HomeCardItem, type HomeItemRow, type HomeRiskCell, type HomeRiskGrid, type HomeRowResult, type HomeWaiting, type HomeWaitingLoad,
} from "../../../../shared/records/home-card-registry";
import { problemMessage } from "../../../../shared/records/problem-messages";
import type { ProblemKind } from "../../../../shared/records/records-client";
import { KINDS } from "../../../../shared/theme-components/Card";
import { EmptyNote } from "../../../../shared/theme-components/EmptyNote";
import { ListRow } from "../../../../shared/theme-components/ListRow";
import { HomeBlock } from "./HomeBlock";
import { HomeTrustLine, ShortFact } from "./HomeFacts";

/** Each row's title, the area word above it, its icon and the sentence it shows while it has nothing. */
const ITEM_ROWS: Record<HomeItemRow, { title: string; area: string; icon: IconName; empty: string }> = {
  "needs-attention": { title: "Needs your attention", area: "Relationships", icon: "issues", empty: "Overdue items and records due for review will appear here." },
  "due-soon": { title: "Due soon", area: "Commitments", icon: "commitments", empty: "Commitments due in the next 7 days will appear here." },
  "recent-changes": { title: "Recent changes", area: "Records", icon: "refresh", empty: "Interactions, commitments, issues and risks that change will appear here." },
  "to-confirm": { title: "To confirm", area: "Capture", icon: "question", empty: "Meetings and emails the hub captures for you to confirm will appear here." },
  "recent-interactions": { title: "Recent interactions", area: "Interactions", icon: "interactions", empty: "Your recent interactions with stakeholders will appear here." },
  "upcoming-engagement": { title: "Upcoming engagement", area: "Interactions", icon: "interactions", empty: "Your next meetings with stakeholders will appear here." },
};

const TITLE_LENGTH = 200;

/** Runs `load` once, even when React runs effects twice, and holds its answer. */
function useLoadedOnce<Value>(load: () => Promise<Value>): Value | undefined {
  const [value, setValue] = useState<Value>();
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    void load().then(setValue);
  });
  return value;
}

function ProblemLines({ kind }: { kind: ProblemKind }) {
  return <>{problemMessage(kind, "read").lines.map((line) => <p key={line}>{line}</p>)}</>;
}

function RowItem({ item, number, columns }: { item: HomeCardItem; number: number; columns: RowColumns }) {
  const now = new Date().toISOString();
  // Something still ahead (an upcoming interaction) says its date and time; "3 days" would read as if it had happened.
  const when = item.dueDate !== undefined ? `Due ${formatDate(item.dueDate)}`
    : item.occurredAt === undefined ? undefined
      : new Date(item.occurredAt).getTime() > Date.parse(now) ? formatDateTime(item.occurredAt) : formatRelative(item.occurredAt, now);
  // F-025 CR-F025-04: the reasons an item is on the row, with no colour of their own. A reason with a short form shows its
  // icon and short words (owner, 15 Dec 2026); a plain one shows its words.
  const details = (
    <>
      {(item.reasonWords ?? []).map((reason) => (typeof reason === "string"
        ? <span key={reason} className="home-fact">{reason}</span>
        : <ShortFact key={reason.words} icon={reason.icon} short={reason.short} full={reason.words} />))}
      {when !== undefined && <ShortFact icon="calendar" short={when} full={when} />}
    </>
  );
  // One entry is two table rows in its own body: the columns, then the trust facts across the full width under them,
  // so a narrow block keeps its Name column readable.
  return (
    <tbody className="home-entry">
      <tr>
        <td className="home-table-number">{number}</td>
        <td className="home-table-name">
          <InAppLink path={item.href}><TruncatedText text={item.title} maxCharacters={TITLE_LENGTH} /></InAppLink>
        </td>
        <td className="home-table-details"><div className="home-details">{details}</div></td>
        {/* F-051 FR-051: the kind is said in a word, so an icon is never the only signal. */}
        {columns.type && <td>{item.kind !== undefined && <span className="kind-chip">{KINDS[item.kind].word}</span>}</td>}
        {columns.status && (
          <td>
            {/* F-021 FR-012: an overdue item is shown with the overdue colour, icon and word together, as in every other view. */}
            {item.statusWord === "Overdue" && <StatusPill tone="overdue" word="Overdue" />}
            {item.statusWord !== undefined && item.statusWord !== "Overdue" && <span className="home-status">{item.statusWord}</span>}
          </td>
        )}
      </tr>
      <tr>
        <td className="home-table-number" />
        <td colSpan={2 + (columns.type ? 1 : 0) + (columns.status ? 1 : 0)}>
          <HomeTrustLine sensitivity={item.sensitivity ?? ""} trust={item.trust} />
        </td>
      </tr>
    </tbody>
  );
}

/** A Type or Status column is drawn only when some item of the row has one, so a row of plain items stays narrow. */
interface RowColumns { type: boolean; status: boolean }

/** The row's entries as a small list view: a numbered table with Name and Details, then Type and Status when used. */
function RowTable({ items, shown }: { items: HomeCardItem[]; shown: number }) {
  const columns: RowColumns = { type: items.some((item) => item.kind !== undefined), status: items.some((item) => item.statusWord !== undefined) };
  return (
    <table className="home-table">
      <thead>
        <tr>
          <th scope="col" className="home-table-number"><span className="visually-hidden">Number</span></th>
          <th scope="col">Name</th>
          <th scope="col">Details</th>
          {columns.type && <th scope="col">Type</th>}
          {columns.status && <th scope="col">Status</th>}
        </tr>
      </thead>
      {items.slice(0, shown).map((item, index) => (
        <RowItem key={`${item.href} ${item.title}`} item={item} number={index + 1} columns={columns} />
      ))}
    </table>
  );
}

export function HomeRowCard({ row }: { row: HomeItemRow }) {
  const { title, area, icon, empty } = ITEM_ROWS[row];
  const [cards] = useState(() => homeCardsOf(row));
  const result = useLoadedOnce<HomeRowResult>(() => loadHomeRow(cards));
  const seeAll = cards.find((card) => card.seeAll !== undefined)?.seeAll;
  const items = result?.items ?? [];
  return (
    <HomeBlock title={title} area={area} icon={icon} entryCount={result === undefined ? undefined : items.length} seeAll={seeAll}>
      {(shown) => result === undefined && cards.length > 0 ? <Skeleton shape="list" rows={2} /> : (
        <>
          {items.length > 0 && <RowTable items={items} shown={shown} />}
          {result?.problem !== undefined && <ProblemLines kind={result.problem} />}
          {items.length === 0 && result?.problem === undefined && <EmptyNote icon={icon} text={empty} />}
        </>
      )}
    </HomeBlock>
  );
}

/** "To confirm" for a user whose capture inbox is counted (F-018): the number waiting and the way there. */
export function HomeWaitingCard({ load }: { load: HomeWaitingLoad }) {
  const { title, area, icon, empty } = ITEM_ROWS["to-confirm"];
  const result = useLoadedOnce<{ waiting?: HomeWaiting; problem?: ProblemKind }>(async () => {
    try {
      return { waiting: await load() };
    } catch (error) {
      return { problem: problemToShow(error) };
    }
  });
  // One line that counts what is waiting, so the block has no entries to open and no arrow.
  return (
    <HomeBlock title={title} area={area} icon={icon}>
      {() => result === undefined ? <Skeleton shape="list" rows={1} />
        : result.waiting !== undefined ? (
          <div className="home-row-main">
            <ListRow icon="inbox" title={result.waiting.words}>
              <InAppLink path={result.waiting.href}>{result.waiting.linkWords}</InAppLink>
            </ListRow>
          </div>
        ) : result.problem !== undefined ? <ProblemLines kind={result.problem} />
          : <EmptyNote icon={icon} text={empty} />}
    </HomeBlock>
  );
}

function cellWords(cell: HomeRiskCell): string {
  const risks = cell.count === 0 ? "No risks" : cell.count === 1 ? "1 risk" : `${cell.count} risks`;
  return `Likelihood ${cell.likelihood}, consequence ${cell.consequence}: ${risks}, ${cell.bandWord}`;
}

/** Likelihood runs across and consequence up, so the likelihood 5, consequence 5 cell is at the top right. */
function RiskGrid({ grid }: { grid: HomeRiskGrid }) {
  const cells = [...RISK_SCALE].reverse().flatMap((consequence) => RISK_SCALE.map((likelihood) =>
    grid.cells.find((cell) => cell.likelihood === likelihood && cell.consequence === consequence)!));
  return (
    <>
      {grid.notes.map((note) => <p key={note} role="status">{note}</p>)}
      <ul className="risk-grid">
        {cells.map((cell) => (
          <li key={`${cell.likelihood}-${cell.consequence}`} className={`risk-cell home-tone-${cell.tone}`}>
            {/* What is seen is short; a screen reader hears the whole cell as one sentence. */}
            <span className="risk-cell-count" aria-hidden="true">{cell.count}</span>
            <span className="risk-cell-band" aria-hidden="true">{cell.bandWord}</span>
            <span className="visually-hidden">{cellWords(cell)}</span>
          </li>
        ))}
      </ul>
      <p className="home-caption">Likelihood across, consequence up</p>
      <InAppLink path={grid.href}>Open the risk register</InAppLink>
    </>
  );
}

type RiskResult = { grid?: HomeRiskGrid; problem?: ProblemKind };

export function HomeRiskCard() {
  const [cards] = useState(() => homeCardsOf("open-risks"));
  // One owner of the risk matrix (F-023): the first registration is the grid.
  const result = useLoadedOnce<RiskResult>(async () => {
    try {
      return { grid: await cards[0]?.load() };
    } catch (error) {
      return { problem: problemToShow(error) };
    }
  });
  const grid = result?.grid !== undefined && isDrawableRiskGrid(result.grid) ? result.grid : undefined;
  return (
    // It is a block about risks, so it carries the risk's icon and word (F-023 DEC-F023-15). A grid is not a list of
    // entries, so it has no arrow.
    <HomeBlock title="Open risks" area="Risks" icon="risks" testId={grid && "home-open-risks"}>
      {() => result === undefined && cards.length > 0 ? <Skeleton shape="card" rows={3} />
        : grid !== undefined ? <RiskGrid grid={grid} />
          : result?.problem !== undefined ? <ProblemLines kind={result.problem} />
            : <EmptyNote icon="risks" text="Risks you may open will be counted here by how likely and how serious they are." />}
    </HomeBlock>
  );
}
