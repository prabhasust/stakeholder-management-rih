// F-025 T069, T070 (FR-011, FR-012, FR-020, FR-024; contracts/relationship-screens-ui.md UI-02): the page of the Priority map
// item. One page with the view tabs: the list at `/priority-map` and the map at `/priority-map?view=map`, with the same filters.
// This part reads from the backend and keeps the filters; `PriorityList` and `PriorityMap` draw what was read.
import { useEffect, useState } from "react";
import { Page } from "../../shared/theme-components/Page";
import { navigate, subscribeToPath } from "../../shared/shell/routing";
import { ListExport } from "../migration/ListExport";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import { PriorityFilterBar, queryOf, type PriorityFilterState } from "./PriorityFilterBar";
import { PriorityList, type PriorityListView } from "./PriorityList";
import { PriorityMap } from "./PriorityMap";
import { RelationshipControls } from "./RelationshipTabs";
import type { PriorityPage as PriorityRead } from "./relationship-client";
import { relationshipPageOf } from "./relationship-paths";
import { useRelationshipClient } from "./relationship-session";

const PAGE_SIZE = 50;

/** The numbers a link from a crowded map point puts in the address (`?power=3&interest=3`). */
function placeOfAddress(search: string): Pick<PriorityFilterState, "power" | "interest"> {
  const params = new URLSearchParams(search);
  const number = (name: string) => {
    const value = Number(params.get(name));
    return Number.isInteger(value) && value >= 1 && value <= 5 ? value : undefined;
  };
  return { power: number("power"), interest: number("interest") };
}

/** The view the address asks for, kept up to date as the user moves between the tabs. */
function useView(): "list" | "map" {
  const read = (): "list" | "map" => (relationshipPageOf(window.location.pathname, window.location.search) === "map" ? "map" : "list");
  const [view, setView] = useState(read);
  useEffect(() => subscribeToPath(() => setView(read())), []);
  return view;
}

function PriorityListLoader({ filters }: { filters: PriorityFilterState }) {
  const client = useRelationshipClient();
  const query = queryOf(filters);
  const [more, setMore] = useState<PriorityRead[]>([]);
  const key = JSON.stringify(query);
  const first = useRegisterRead(key, () => { setMore([]); return client.listPriority({ ...query, pageSize: PAGE_SIZE }); });

  return (
    <ReadStateView state={first.state} tryAgain={first.tryAgain}>
      {(head) => {
        const pages = [head, ...more];
        const last = pages[pages.length - 1];
        const view: PriorityListView = {
          assessmentAccess: head.assessmentAccess, settingsReady: head.settingsReady, rows: pages.flatMap((page) => page.rows),
          total: head.total, complete: head.complete, hasMore: last.nextCursor !== undefined,
        };
        const showMore = async () => {
          if (last.nextCursor === undefined) return;
          const next = await client.listPriority({ ...query, pageSize: PAGE_SIZE, cursor: last.nextCursor });
          setMore((pagesSoFar) => [...pagesSoFar, next]);
        };
        return <PriorityList view={view} onShowMore={() => { void showMore().catch(() => first.tryAgain()); }} />;
      }}
    </ReadStateView>
  );
}

function PriorityMapLoader({ filters }: { filters: PriorityFilterState }) {
  const client = useRelationshipClient();
  const query = queryOf(filters);
  const { state, tryAgain } = useRegisterRead(JSON.stringify(query), () => client.getPriorityMap(query));
  return <ReadStateView state={state} tryAgain={tryAgain}>{(view) => <PriorityMap view={view} onOpenSingle={navigate} />}</ReadStateView>;
}

export function PriorityPage() {
  const view = useView();
  const [filters, setFilters] = useState<PriorityFilterState>(() => placeOfAddress(window.location.search));
  return (
    <Page description="Stakeholders in the order the hub suggests you look at them." actions={<ListExport listId="relationship-priority" />}>
      <RelationshipControls current={view}>
        <PriorityFilterBar value={filters} onChange={setFilters} />
      </RelationshipControls>
      {view === "map" ? <PriorityMapLoader filters={filters} /> : <PriorityListLoader filters={filters} />}
    </Page>
  );
}
