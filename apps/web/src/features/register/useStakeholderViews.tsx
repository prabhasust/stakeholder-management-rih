// F-027 FR-021, FR-022: the stakeholder list's personal views: what a view keeps (the list's filters), what applying one
// does, and the rows its chart counts, read from the same list door with the same filters.
import { useContext, useMemo } from "react";
import type { ListViewState } from "../../shared/records/list-view-state";
import { createPersonalViewsClient, type SavedFilter } from "../../shared/records/personal-views/personal-views-client";
import type { ReadChartRows } from "../../shared/records/personal-views/PersonalViewChart";
import { usePersonalViews, type ChartColumn } from "../../shared/records/personal-views/usePersonalViews";
// The one way the app gives an on-demand screen the user's token (see dashboards/useReportsClient).
import { RiskSignInContext } from "../risks/risk-session-provider";
import type { RegisterClient, StakeholderQuery } from "./register-client";
import { chartValueOf, type ChartField } from "./StakeholderCards";

const CHART_COLUMNS: ReadonlyArray<ChartColumn & { field: ChartField }> = [
  { field: "organisation", label: "Organisation" },
  { field: "status", label: "Status" },
  { field: "primaryOwner", label: "Primary owner" },
];

/** The filters whose value is a record id, and the table it names: the hub re-checks it when the view is opened. */
const RECORD_FILTERS: Readonly<Record<string, string>> = { organisation: "organisation", roleSeen: "role" };
const ROWS_A_READ = 100;

function savedFiltersOf(filter: ListViewState["filter"]): SavedFilter[] {
  return Object.entries(filter).map(([name, value]) => ({
    name,
    value,
    ...(RECORD_FILTERS[name] === undefined ? {} : { recordTable: RECORD_FILTERS[name] }),
  }));
}

interface StakeholderViewsList {
  listId: string;
  /** False for a list that offers no views. */
  isOffered: boolean;
  client: RegisterClient;
  view: ListViewState;
  kind: StakeholderQuery["kind"];
  applyFilters: (filter: ListViewState["filter"]) => void;
}

export function useStakeholderViews({ listId, isOffered, client, view, kind, applyFilters }: StakeholderViewsList) {
  const signIn = useContext(RiskSignInContext);
  const viewsClient = useMemo(() => (signIn === undefined ? undefined : createPersonalViewsClient(signIn)), [signIn]);
  const views = usePersonalViews(viewsClient === undefined || !isOffered ? undefined : {
    client: viewsClient,
    listId,
    currentFilters: savedFiltersOf(view.filter),
    applyFilters: (filters) => applyFilters(Object.fromEntries(filters.map((filter) => [filter.name, filter.value]))),
    chartColumns: CHART_COLUMNS,
  });

  const readRows: ReadChartRows = async (column, cursor) => {
    const query = { ...view.filter, kind, includeArchived: view.includeArchived || undefined, pageSize: ROWS_A_READ, cursor };
    const { cards, nextCursor } = await client.listStakeholders(query);
    return { rows: cards.map((card) => ({ id: card.id, value: chartValueOf(card, column as ChartField) })), nextCursor };
  };

  return { views, readRows, rowsKey: JSON.stringify([view.filter, view.includeArchived]) };
}
