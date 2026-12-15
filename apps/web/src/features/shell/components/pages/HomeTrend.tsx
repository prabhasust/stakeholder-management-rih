// The wide panel at the top of Home (owner, 15 Dec 2026): the register's numbers, then a line of the interactions the
// user may open, week by week over the last 13 weeks. It reads the same records door as the interaction rows, as the
// signed-in user, so the access rules and the removed-interaction rule apply as in any list. Drawn as inline SVG with
// no chart library; a visually hidden table holds the same numbers for a person who cannot see the line.
import { useEffect, useRef, useState } from "react";
import type { RecordsClient } from "../../../../shared/records/records-client";
import { useOptionalRecordsSession } from "../../../../shared/records/records-context";
import { Skeleton } from "../../../../shared/components/Skeleton";
import { HomeBlock } from "./HomeBlock";
import { HomeStats, type CountsState } from "./HomeCounts";

/** How many weeks the line covers: about one quarter. */
export const TREND_WEEKS = 13;
const PAGE_SIZE = 100;
/** ASSUMPTION: five pages (500 interactions) cover a quarter for one user; past that the oldest weeks may read short. */
const MAX_PAGES = 5;
const DAY = 24 * 60 * 60 * 1000;

export interface WeekCount { start: Date; count: number }

/** Monday 00:00, local time, of the week that holds `day`. */
function weekStartOf(day: Date): Date {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

/** The weeks of the line, oldest first, each with how many of `dates` fall in it. A date after `now` is not counted. */
export function countByWeek(dates: readonly string[], now: Date): WeekCount[] {
  const thisWeek = weekStartOf(now);
  const weeks: WeekCount[] = Array.from({ length: TREND_WEEKS }, (_, index) => {
    const start = new Date(thisWeek);
    start.setDate(start.getDate() - 7 * (TREND_WEEKS - 1 - index));
    return { start, count: 0 };
  });
  for (const date of dates) {
    const time = new Date(date).getTime();
    if (Number.isNaN(time) || time > now.getTime() || time < weeks[0].start.getTime()) continue;
    const index = Math.min(TREND_WEEKS - 1, Math.floor((time - weeks[0].start.getTime()) / (7 * DAY)));
    weeks[index].count += 1;
  }
  return weeks;
}

/** Reads the dates of the interactions the user may open, newest first, until the page reaches past the first week. */
async function loadWeeks(client: RecordsClient, now: Date): Promise<WeekCount[]> {
  const from = weekStartOf(new Date(now.getTime() - 7 * DAY * (TREND_WEEKS - 1))).getTime();
  const dates: string[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { page: read } = await client.listRecords("interaction", { fields: ["occurredAt"], sort: "occurredAt", order: "desc", pageSize: PAGE_SIZE, cursor });
    const found = read.records.map((record) => record.fields.occurredAt).filter((date): date is string => typeof date === "string");
    dates.push(...found);
    cursor = read.nextCursor;
    const oldest = found.length > 0 ? new Date(found[found.length - 1]).getTime() : from;
    if (cursor === undefined || oldest < from) break;
  }
  return countByWeek(dates, now);
}

type WeeksState = { status: "loading" } | { status: "ready"; weeks: WeekCount[] } | { status: "none" };

function useWeeks(client: RecordsClient | undefined): WeeksState {
  const [state, setState] = useState<WeeksState>(client === undefined ? { status: "none" } : { status: "loading" });
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current || client === undefined) return;
    asked.current = true;
    // A refused or failed read shows no line, never a line of zeros that would read as "no engagement".
    loadWeeks(client, new Date()).then((weeks) => setState({ status: "ready", weeks }), () => setState({ status: "none" }));
  }, [client]);
  return state;
}

const shortDay = (day: Date) => day.toLocaleDateString("en-AU", { day: "numeric", month: "short" });

// The drawing's own space; the stylesheet stretches it to the panel, so these are not lengths on the page.
const WIDTH = 600;
const HEIGHT = 160;

/**
 * A top for the scale at or above the largest week. The four guide lines split it into equal whole steps, and a step is
 * a round whole number (1, 1.5, 2, 2.5, 3, 4, 5, 6 or 8 times a power of ten), so the scale reads 0, 3, 6, 9, 12, never 2.5.
 */
export function scaleTop(most: number): number {
  const needed = Math.max(1, most / 4);
  const power = 10 ** Math.floor(Math.log10(needed));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((round) => round * power)
    .find((round) => Number.isInteger(round) && round >= needed)!;
  return step * 4;
}

function WeekLine({ weeks }: { weeks: WeekCount[] }) {
  const top = scaleTop(Math.max(...weeks.map((week) => week.count)));
  const x = (index: number) => (index / (weeks.length - 1)) * WIDTH;
  const y = (count: number) => HEIGHT - (count / top) * HEIGHT;
  const line = weeks.map((week, index) => `${x(index)},${y(week.count)}`).join(" ");
  const guides = [0, 0.25, 0.5, 0.75, 1];
  const label = `Interactions per week over the last ${TREND_WEEKS} weeks`;
  return (
    <figure className="home-trend">
      <div className="home-trend-plot">
        <ol className="home-trend-scale" aria-hidden="true">
          {[...guides].reverse().map((share) => <li key={share}>{Math.round(top * share)}</li>)}
        </ol>
        <svg role="img" aria-label={label} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="home-trend-svg">
          {guides.map((share) => (
            <line key={share} className="home-trend-guide" x1={0} x2={WIDTH} y1={y(top * share)} y2={y(top * share)} vectorEffect="non-scaling-stroke" />
          ))}
          <polygon className="home-trend-area" points={`0,${HEIGHT} ${line} ${WIDTH},${HEIGHT}`} />
          <polyline className="home-trend-line" fill="none" points={line} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      {/* Every other week is named under the line, so the names do not crowd. */}
      <ol className="home-trend-weeks" aria-hidden="true">
        {weeks.map((week, index) => <li key={week.start.toISOString()}>{index % 2 === 0 ? shortDay(week.start) : ""}</li>)}
      </ol>
      <div className="visually-hidden">
        <table aria-label={label}>
          <thead><tr><th scope="col">Week starting</th><th scope="col">Interactions</th></tr></thead>
          <tbody>
            {weeks.map((week) => <tr key={week.start.toISOString()}><th scope="row">{shortDay(week.start)}</th><td>{week.count}</td></tr>)}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** The top panel: the numbers of the register, and the weekly line under them. */
export function HomeTrendPanel({ counts }: { counts: CountsState }) {
  const weeks = useWeeks(useOptionalRecordsSession()?.client);
  const total = weeks.status === "ready" ? weeks.weeks.reduce((sum, week) => sum + week.count, 0) : undefined;
  return (
    <HomeBlock title="Engagement this quarter" area="Interactions" icon="chart" size="wide">
      {() => (
        <>
          <div className="home-trend-head">
            <HomeStats state={counts} />
            {total !== undefined && (
              <p className="home-trend-total"><strong>{total}</strong> {total === 1 ? "interaction" : "interactions"} in {TREND_WEEKS} weeks</p>
            )}
          </div>
          {weeks.status === "loading" ? <Skeleton shape="card" rows={3} />
            : weeks.status === "ready" ? <WeekLine weeks={weeks.weeks} />
              : <p className="home-caption">Your interactions with stakeholders will be charted here by week.</p>}
        </>
      )}
    </HomeBlock>
  );
}
