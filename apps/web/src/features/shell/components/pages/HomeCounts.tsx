// Home's real numbers (F-051 FR-041, FR-064): the stat strip and the two charts by organisation type, from one count
// read per visit. A refused read looks the same as "nothing to show"; over the record cap there is a link to the list
// and no number at all.
import { useEffect, useRef, useState } from "react";
import type { OrganisationTypeCounts, RegisterClient } from "../../../register/register-client";
import { InAppLink } from "../../../../shared/components/InAppLink";
import { Skeleton } from "../../../../shared/components/Skeleton";
import { problemToShow } from "../../../../shared/records/home-card-registry";
import { problemMessage } from "../../../../shared/records/problem-messages";
import type { ProblemKind } from "../../../../shared/records/records-client";
import { Card } from "../../../../shared/theme-components/Card";
import { CountBars } from "../../../../shared/theme-components/CountBars";
import { EmptyNote } from "../../../../shared/theme-components/EmptyNote";
import { KpiStrip } from "../../../../shared/theme-components/KpiStrip";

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

export function HomeStats({ state }: { state: CountsState }) {
  if (state.status !== "ready") return null;
  const { stakeholders, organisations } = state.counts;
  if (stakeholders.total + organisations.total === 0) return null;
  // The card is drawn here, not in KpiStrip: the stakeholder panel shows a strip inside its own card.
  // On Home the card is the navy summary strip (owner palette, FU-F052-06); only its colours differ.
  return (
    <div className="theme-card theme-card-summary">
      <KpiStrip figures={[{ label: "Stakeholders", number: stakeholders.total }, { label: "Organisations", number: organisations.total }]} />
    </div>
  );
}

const CHARTS = {
  stakeholders: { title: "Stakeholders by organisation type", path: "/stakeholders", link: "Open the stakeholder list" },
  organisations: { title: "Organisations by type", path: "/organisations", link: "Open the organisation list" },
} as const;

export function TypeCountCard({ kind, state }: { kind: keyof typeof CHARTS; state: CountsState }) {
  const { title, path, link } = CHARTS[kind];
  const block = state.status === "ready" ? state.counts[kind] : undefined;
  const problem = state.status === "failed" ? state.problem : undefined;
  return (
    <Card title={title}>
      {state.status === "loading" ? <Skeleton shape="card" rows={3} />
        : problem === "count_limit_reached" ? (
          <>
            <p>{problemMessage(problem, "read").lines[0]}</p>
            <InAppLink path={path}>{link}</InAppLink>
          </>
        )
          : problem !== undefined ? problemMessage(problem, "read").lines.map((line) => <p key={line}>{line}</p>)
            : block === undefined || block.total === 0 ? <EmptyNote icon="chart" text="There are no records you can open to show here." />
              : <CountBars total={block.total} groups={block.groups.map((group) => ({ name: group.organisationType?.name ?? "No type set", count: group.count }))} />}
    </Card>
  );
}
