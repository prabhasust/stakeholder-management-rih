// Home's real numbers (F-051 FR-041, FR-064): the register numbers and the two rings by organisation type, from one count
// read per visit. A refused read looks the same as "nothing to show"; over the record cap there is a link to the list
// and no number at all.
import { useEffect, useRef, useState } from "react";
import type { OrganisationTypeCounts, RegisterClient } from "../../../register/register-client";
import { InAppLink } from "../../../../shared/components/InAppLink";
import { Skeleton } from "../../../../shared/components/Skeleton";
import { problemToShow } from "../../../../shared/records/home-card-registry";
import { problemMessage } from "../../../../shared/records/problem-messages";
import type { ProblemKind } from "../../../../shared/records/records-client";
import { EmptyNote } from "../../../../shared/theme-components/EmptyNote";
import { KpiStrip } from "../../../../shared/theme-components/KpiStrip";
import { HomeBlock } from "./HomeBlock";

export type CountsState = { status: "loading" } | { status: "ready"; counts: OrganisationTypeCounts } | { status: "failed"; problem?: ProblemKind };

export function useOrganisationTypeCounts(client: RegisterClient | undefined): CountsState {
  const [state, setState] = useState<CountsState>(client === undefined ? { status: "failed" } : { status: "loading" });
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current || client === undefined) return;
    asked.current = true;
    client.countsByOrganisationType().then(
      (counts) => setState({ status: "ready", counts }),
      (error: unknown) => setState({ status: "failed", problem: problemToShow(error) }),
    );
  }, [client]);
  return state;
}

/** The register numbers, drawn at the top of the trend panel (owner, 15 Dec 2026). */
export function HomeStats({ state }: { state: CountsState }) {
  if (state.status !== "ready") return null;
  const { stakeholders, organisations } = state.counts;
  if (stakeholders.total + organisations.total === 0) return null;
  return <KpiStrip figures={[{ label: "Stakeholders", number: stakeholders.total }, { label: "Organisations", number: organisations.total }]} />;
}

const CHARTS = {
  stakeholders: { title: "Stakeholders by organisation type", area: "Stakeholders", icon: "people", path: "/stakeholders", link: "Open the stakeholder list" },
  organisations: { title: "Organisations by type", area: "Organisations", icon: "organisations", path: "/organisations", link: "Open the organisation list" },
} as const;

type TypeGroup = { name: string; count: number };

/** How many slices have their own colour; the rest share the last one as "Other". */
const RING_COLOURS = 6;
// The ring is drawn on a circle whose length is 100, so each slice is its share in hundredths.
const RADIUS = 100 / (2 * Math.PI);

/**
 * The types as a ring with the total in the middle (owner, 15 Dec 2026), and a key with each type, its count and share.
 * The key carries the meaning; the ring only shows the sizes, so it is hidden from a screen reader.
 */
function TypeRing({ groups, total }: { groups: TypeGroup[]; total: number }) {
  const shown = groups.length > RING_COLOURS
    ? [...groups.slice(0, RING_COLOURS - 1), { name: "Other", count: groups.slice(RING_COLOURS - 1).reduce((sum, group) => sum + group.count, 0) }]
    : groups;
  let before = 0;
  const slices = shown.map((group, index) => {
    const share = (group.count / total) * 100;
    const slice = { ...group, share, offset: 25 - before, colour: index + 1 };
    before += share;
    return slice;
  });
  return (
    <div className="home-ring">
      <div className="home-ring-figure">
        <svg viewBox="0 0 42 42" className="home-ring-svg" aria-hidden="true">
          <circle className="home-ring-track" cx={21} cy={21} r={RADIUS} fill="none" />
          {slices.map((slice) => (
            <circle
              key={slice.name} className={`home-ring-slice home-ring-colour-${slice.colour}`} cx={21} cy={21} r={RADIUS} fill="none"
              strokeDasharray={`${slice.share} ${100 - slice.share}`} strokeDashoffset={slice.offset}
            />
          ))}
        </svg>
        <p className="home-ring-total"><span>Total</span> <strong>{total}</strong></p>
      </div>
      <ul className="home-ring-key">
        {slices.map((slice) => (
          <li key={slice.name}>
            <span className={`home-ring-swatch home-ring-colour-${slice.colour}`} aria-hidden="true" />
            <span className="home-ring-name">{slice.name}</span>
            <span className="home-ring-count">{`${slice.count} (${Math.round(slice.share)}%)`}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TypeCountCard({ kind, state }: { kind: keyof typeof CHARTS; state: CountsState }) {
  const { title, area, icon, path, link } = CHARTS[kind];
  const block = state.status === "ready" ? state.counts[kind] : undefined;
  const problem = state.status === "failed" ? state.problem : undefined;
  const groups: TypeGroup[] = block === undefined || block.total === 0 ? []
    : block.groups.map((group) => ({ name: group.organisationType?.name ?? "No type set", count: group.count }));
  return (
    <HomeBlock title={title} area={area} icon={icon}>
      {() => state.status === "loading" ? <Skeleton shape="card" rows={3} />
        : problem === "count_limit_reached" ? (
          <>
            <p>{problemMessage(problem, "read").lines[0]}</p>
            <InAppLink path={path}>{link}</InAppLink>
          </>
        )
          : problem !== undefined ? problemMessage(problem, "read").lines.map((line) => <p key={line}>{line}</p>)
            : block === undefined || groups.length === 0 ? <EmptyNote icon="chart" text="There are no records you can open to show here." />
              : <TypeRing groups={groups} total={block.total} />}
    </HomeBlock>
  );
}
