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
  type HomeCardItem, type HomeItemRow, type HomeRiskCell, type HomeRiskGrid, type HomeRowResult, type HomeWaiting, type HomeWaitingItem, type HomeWaitingLoad,
} from "../../../../shared/records/home-card-registry";
import { problemMessage } from "../../../../shared/records/problem-messages";
import type { ProblemKind } from "../../../../shared/records/records-client";
import { KINDS } from "../../../../shared/theme-components/Card";
import { HomeBlock } from "./HomeBlock";
import { CompactTrustLine, ShortFact } from "../../../../shared/components/ShortFacts";

/** Each row's title, the area word above it, its icon and the sentence it shows while it has nothing. */
/** `showKind`: the row mixes kinds of record, so each entry says its kind; a row of one kind says it in its title. */
const ITEM_ROWS: Record<HomeItemRow, { title: string; area: string; icon: IconName; empty: string; showKind: boolean }> = {
  "needs-attention": { title: "Needs your attention", area: "Relationships", icon: "issues", empty: "Overdue items and records due for review will appear here.", showKind: true },
  "due-soon": { title: "Due soon", area: "Commitments", icon: "commitments", empty: "Commitments due in the next 7 days will appear here.", showKind: true },
  "recent-changes": { title: "Recent changes", area: "Records", icon: "refresh", empty: "Interactions, commitments, issues and risks that change will appear here.", showKind: true },
  "to-confirm": { title: "To confirm", area: "Capture", icon: "question", empty: "Meetings and emails the hub captures for you to confirm will appear here.", showKind: false },
  "recent-interactions": { title: "Recent interactions", area: "Interactions", icon: "interactions", empty: "Your recent interactions with stakeholders will appear here.", showKind: false },
  "upcoming-engagement": { title: "Upcoming engagement", area: "Interactions", icon: "interactions", empty: "Your next meetings with stakeholders will appear here.", showKind: false },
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

/**
 * One entry as two short lines (owner, 15 Dec 2026): the title with any kind and status on the right, then its details
 * and trust facts in small type under it. No numbers and no table header, so a block stays dense.
 */
function RowItem({ item, showKind }: { item: HomeCardItem; showKind: boolean }) {
  const now = new Date().toISOString();
  // Something still ahead (an upcoming interaction) says its date and time; "3 days" would read as if it had happened.
  const when = item.dueDate !== undefined ? `Due ${formatDate(item.dueDate)}`
    : item.occurredAt === undefined ? undefined
      : new Date(item.occurredAt).getTime() > Date.parse(now) ? formatDateTime(item.occurredAt) : formatRelative(item.occurredAt, now);
  return (
    <li className="home-entry">
      <div className="home-entry-main">
        <InAppLink path={item.href} className="home-entry-title"><TruncatedText text={item.title} maxCharacters={TITLE_LENGTH} /></InAppLink>
        <span className="home-entry-tags">
          {/* F-051 FR-051: the kind is said in a word, so an icon is never the only signal. */}
          {showKind && item.kind !== undefined && <span className="kind-chip">{KINDS[item.kind].word}</span>}
          {/* F-021 FR-012: an overdue item is shown with the overdue colour, icon and word together, as in every other view. */}
          {item.statusWord === "Overdue" && <StatusPill tone="overdue" word="Overdue" />}
          {item.statusWord !== undefined && item.statusWord !== "Overdue" && <span className="home-status">{item.statusWord}</span>}
        </span>
      </div>
      <div className="home-entry-meta">
        {/* F-025 CR-F025-04: the reasons an item is on the row, with no colour of their own. */}
        {(item.reasonWords ?? []).map((reason) => (typeof reason === "string"
          ? <span key={reason} className="short-fact">{reason}</span>
          : <ShortFact key={reason.words} icon={reason.icon} short={reason.short} full={reason.words} />))}
        {when !== undefined && <ShortFact icon="calendar" short={when} full={when} />}
        <CompactTrustLine sensitivity={item.sensitivity ?? ""} trust={item.trust} />
      </div>
    </li>
  );
}

export function HomeRowCard({ row }: { row: HomeItemRow }) {
  const { title, area, icon, empty, showKind } = ITEM_ROWS[row];
  const [cards] = useState(() => homeCardsOf(row));
  const result = useLoadedOnce<HomeRowResult>(() => loadHomeRow(cards));
  const seeAll = cards.find((card) => card.seeAll !== undefined)?.seeAll;
  const items = result?.items ?? [];
  const loading = result === undefined && cards.length > 0;
  // Nothing to show and nothing gone wrong: the block is one slim line.
  const isEmpty = !loading && items.length === 0 && result?.problem === undefined;
  return (
    <HomeBlock title={title} area={area} icon={icon} entryCount={result === undefined ? undefined : items.length} seeAll={seeAll} emptyText={isEmpty ? empty : undefined}>
      {(shown) => loading ? <Skeleton shape="list" rows={2} /> : (
        <>
          {items.length > 0 && (
            <ul className="home-list">
              {items.slice(0, shown).map((item) => <RowItem key={`${item.href} ${item.title}`} item={item} showKind={showKind} />)}
            </ul>
          )}
          {result?.problem !== undefined && <ProblemLines kind={result.problem} />}
        </>
      )}
    </HomeBlock>
  );
}

/** One waiting item, with its two actions on the right: Confirm opens its review, Dismiss asks first, then dismisses. */
function WaitingItem({ item, dismiss, onDismissed }: { item: HomeWaitingItem; dismiss?: (id: string) => Promise<void>; onDismissed: () => void }) {
  const [step, setStep] = useState<"idle" | "asking" | "sending" | "failed">("idle");
  const now = new Date().toISOString();
  async function sendDismiss() {
    if (dismiss === undefined) return;
    setStep("sending");
    try {
      await dismiss(item.id);
      onDismissed();
    } catch {
      setStep("failed");
    }
  }
  return (
    <li className="home-entry">
      <div className="home-entry-main">
        <InAppLink path={item.href} className="home-entry-title"><TruncatedText text={item.title} maxCharacters={TITLE_LENGTH} /></InAppLink>
        <span className="home-entry-tags">
          {step === "asking" || step === "sending" ? (
            <>
              <span className="home-entry-ask">Dismiss this item?</span>
              <button type="button" className="home-row-action home-row-action-strong" disabled={step === "sending"} onClick={() => void sendDismiss()}>Yes, dismiss</button>
              <button type="button" className="home-row-action" disabled={step === "sending"} onClick={() => setStep("idle")}>Keep</button>
            </>
          ) : (
            <>
              {/* Confirming needs the review page: a person checks the people and details before the hub makes a record (F-018). */}
              <InAppLink path={item.href} className="home-row-action" accessibleName={`Confirm ${item.title}`}>Confirm</InAppLink>
              {dismiss !== undefined && <button type="button" className="home-row-action" aria-label={`Dismiss ${item.title}`} onClick={() => setStep("asking")}>Dismiss</button>}
            </>
          )}
        </span>
      </div>
      <div className="home-entry-meta">
        <ShortFact icon={item.icon} short={item.kindWord} full={item.kindWord} />
        <ShortFact icon="calendar" short={formatRelative(item.date, now)} full={formatRelative(item.date, now)} />
        {item.marks.map((mark) => <span key={mark} className="kind-chip">{mark}</span>)}
        {step === "failed" && <span role="alert">This item could not be dismissed. Open it to try again.</span>}
      </div>
    </li>
  );
}

/**
 * "To confirm" for a user whose capture inbox is counted (F-018): the first waiting items like the other rows (owner,
 * 15 Dec 2026), each with Confirm and Dismiss (owner, 15 Dec 2026), the number waiting in all, and the way to the inbox.
 */
export function HomeWaitingCard({ load }: { load: HomeWaitingLoad }) {
  const { title, area, icon, empty } = ITEM_ROWS["to-confirm"];
  const result = useLoadedOnce<{ waiting?: HomeWaiting; problem?: ProblemKind }>(async () => {
    try {
      return { waiting: await load() };
    } catch (error) {
      return { problem: problemToShow(error) };
    }
  });
  // An item dismissed here leaves the list at once, and the count drops by one.
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const waiting = result?.waiting;
  const items = waiting?.items.filter((item) => !gone.has(item.id)) ?? [];
  const total = waiting === undefined ? 0 : waiting.total - gone.size;
  const isEmpty = result !== undefined && result.problem === undefined && (waiting === undefined || total <= 0);
  return (
    <HomeBlock
      title={title} area={area} icon={icon}
      entryCount={waiting === undefined ? undefined : items.length}
      total={waiting && { count: total, atLeast: waiting.atLeast }}
      seeAll={waiting && { href: waiting.href, words: waiting.linkWords }}
      emptyText={isEmpty ? empty : undefined}
    >
      {(shown) => result === undefined ? <Skeleton shape="list" rows={2} />
        : waiting !== undefined ? (
          <ul className="home-list">
            {items.slice(0, shown).map((item) => (
              <WaitingItem key={item.id} item={item} dismiss={waiting.dismiss} onDismissed={() => setGone(new Set([...gone, item.id]))} />
            ))}
          </ul>
        )
          : result.problem !== undefined ? <ProblemLines kind={result.problem} /> : null}
    </HomeBlock>
  );
}

function cellWords(cell: HomeRiskCell): string {
  const risks = cell.count === 0 ? "No risks" : cell.count === 1 ? "1 risk" : `${cell.count} risks`;
  return `Likelihood ${cell.likelihood}, consequence ${cell.consequence}: ${risks}, ${cell.bandWord}`;
}

interface BandTotal { key: string; tone: HomeRiskCell["tone"]; word: string; count: number; bandId?: string }

/** The open risks added up by band, most serious first, for the headline over the grid. Bands with none are left out. */
function bandTotals(grid: HomeRiskGrid): BandTotal[] {
  const totals = new Map<string, BandTotal>();
  for (const cell of grid.cells) {
    if (cell.count === 0) continue;
    const key = cell.bandId ?? cell.bandWord;
    const found = totals.get(key) ?? { key, tone: cell.tone, word: cell.bandWord, count: 0, bandId: cell.bandId };
    found.count += cell.count;
    totals.set(key, found);
  }
  const order: ReadonlyArray<HomeRiskCell["tone"]> = ["risk", "cooling", "good", "card"];
  return [...totals.values()].sort((one, other) => order.indexOf(one.tone) - order.indexOf(other.tone));
}

/** The register list of the risks in one cell, as a click on a cell of the register matrix shows it. */
const cellPath = (href: string, cell: HomeRiskCell) => `${href}?likelihood=${cell.likelihood}&consequence=${cell.consequence}`;

/**
 * The open risks as a 5 x 5 grid, likelihood across and consequence up, so the top right is the most serious corner
 * (owner, 15 Dec 2026): a headline with the total and the count in each band, both scales labelled, and each cell that
 * holds risks a link to those risks in the register. Each cell shows its count on the colour of its band, and a screen
 * reader hears it as one whole sentence.
 */
function RiskGrid({ grid }: { grid: HomeRiskGrid }) {
  const cells = [...RISK_SCALE].reverse().flatMap((consequence) => RISK_SCALE.map((likelihood) =>
    grid.cells.find((cell) => cell.likelihood === likelihood && cell.consequence === consequence)!));
  const total = grid.cells.reduce((sum, cell) => sum + cell.count, 0);
  return (
    <>
      {grid.notes.map((note) => <p key={note} role="status">{note}</p>)}
      <div className="risk-headline">
        <p className="risk-total"><strong>{total}</strong> open {total === 1 ? "risk" : "risks"}</p>
        <ul className="risk-bands" aria-label="Open risks by band">
          {bandTotals(grid).map((band) => {
            const words = `${band.count} ${band.word}`;
            return (
              <li key={band.key}>
                {band.bandId === undefined
                  ? <span className={`risk-band home-tone-${band.tone}`}>{words}</span>
                  : <InAppLink path={`${grid.href}?band=${encodeURIComponent(band.bandId)}`} className={`risk-band home-tone-${band.tone}`}>{words}</InAppLink>}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="risk-plot">
        <p className="risk-axis risk-axis-up" aria-hidden="true">Consequence</p>
        <ol className="risk-steps risk-steps-up" aria-hidden="true">{[...RISK_SCALE].reverse().map((step) => <li key={step}>{step}</li>)}</ol>
        <ul className="risk-grid">
          {cells.map((cell) => (
            <li key={`${cell.likelihood}-${cell.consequence}`} className={`risk-cell home-tone-${cell.tone}${cell.count === 0 ? " risk-cell-none" : ""}`}>
              {cell.count === 0 ? (
                <>
                  <span className="risk-cell-count" aria-hidden="true">{cell.count}</span>
                  <span className="visually-hidden">{cellWords(cell)}</span>
                </>
              ) : (
                <InAppLink path={cellPath(grid.href, cell)} className="risk-cell-link" accessibleName={`${cellWords(cell)}. Show these risks`}>
                  <span className="risk-cell-count" aria-hidden="true">{cell.count}</span>
                  <span className="visually-hidden">{cellWords(cell)}</span>
                </InAppLink>
              )}
            </li>
          ))}
        </ul>
        <ol className="risk-steps risk-steps-across" aria-hidden="true">{RISK_SCALE.map((step) => <li key={step}>{step}</li>)}</ol>
        <p className="risk-axis risk-axis-across" aria-hidden="true">Likelihood</p>
      </div>
      <p className="risk-foot">
        <span className="home-caption">1 is the lowest, 5 the highest. Choose a number to see those risks.</span>
        <InAppLink path={grid.href}>Open the risk register</InAppLink>
      </p>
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
    <HomeBlock
      title="Open risks" area="Risks" icon="risks" testId={grid && "home-open-risks"}
      emptyText={(result !== undefined || cards.length === 0) && grid === undefined && result?.problem === undefined
        ? "Risks you may open will be counted here by how likely and how serious they are." : undefined}
    >
      {() => result === undefined && cards.length > 0 ? <Skeleton shape="card" rows={3} />
        : grid !== undefined ? <RiskGrid grid={grid} />
          : result?.problem !== undefined ? <ProblemLines kind={result.problem} /> : null}
    </HomeBlock>
  );
}
