// F-027 FR-021 to FR-023: one list's personal views: the user's own views, the chosen one, and what can be done with
// it. The menu (PersonalViewsMenu) and the chart (PersonalViewChart) are drawn from this one state.
import { useCallback, useEffect, useState } from "react";
import { newRequestId } from "../../request-id";
import { RecordsProblem, type ProblemKind } from "../records-client";
import type { PersonalView, PersonalViewsClient, SavedFilter } from "./personal-views-client";

export interface ChartColumn {
  field: string;
  /** The column's heading: "Status". */
  label: string;
}

export interface PersonalViewsSetup {
  /** The same object on every draw (make it once with `useMemo`): a new one reads the views again. */
  client: PersonalViewsClient;
  listId: string;
  /** The list's filters as they are set now: what "Save current filters" keeps. */
  currentFilters: SavedFilter[];
  applyFilters: (filters: SavedFilter[]) => void;
  /** The columns the list shows that a chart can count. */
  chartColumns: readonly ChartColumn[];
  /** False when the list's own page was removed: its views can then only be deleted. */
  listAvailable?: boolean;
}

export interface PersonalViews {
  /** Undefined until they are read. */
  views: PersonalView[] | undefined;
  /** Why they could not be read; "not_allowed" means this role keeps no views. */
  loadProblem: ProblemKind | undefined;
  /** Why the last view chosen could not be opened. */
  openProblem: ProblemKind | undefined;
  chosen: PersonalView | undefined;
  someValuesUnavailable: boolean;
  listAvailable: boolean;
  chartColumns: readonly ChartColumn[];
  open: (view: PersonalView) => Promise<void>;
  /** Save, rename and remove throw the problem, so the dialog that asked can say it. */
  save: (name: string, chartColumn: string | null) => Promise<void>;
  rename: (name: string, chartColumn: string | null) => Promise<void>;
  remove: () => Promise<void>;
}

export const problemKindOf = (problem: unknown): ProblemKind => (problem instanceof RecordsProblem ? problem.kind : "unavailable");

export function usePersonalViews(setup: PersonalViewsSetup | undefined): PersonalViews | undefined {
  const [views, setViews] = useState<PersonalView[]>();
  const [loadProblem, setLoadProblem] = useState<ProblemKind>();
  const [openProblem, setOpenProblem] = useState<ProblemKind>();
  const [chosen, setChosen] = useState<PersonalView>();
  const [someValuesUnavailable, setSomeValuesUnavailable] = useState(false);
  const client = setup?.client;
  const listId = setup?.listId;

  const reload = useCallback(() => {
    if (client === undefined || listId === undefined) return;
    client.list(listId).then(
      (read) => {
        setViews(read);
        setLoadProblem(undefined);
      },
      (problem: unknown) => setLoadProblem(problemKindOf(problem)),
    );
  }, [client, listId]);
  useEffect(reload, [reload]);

  if (setup === undefined) return undefined;
  const listAvailable = setup.listAvailable !== false;

  function choose(view: PersonalView | undefined, unavailableValues = false) {
    setChosen(view);
    setSomeValuesUnavailable(unavailableValues);
    setOpenProblem(undefined);
  }

  async function open(view: PersonalView) {
    // A removed list is not opened: the view is only chosen, so that it can be deleted.
    if (!listAvailable) return choose(view);
    try {
      const reply = await setup!.client.get(view.id);
      choose(reply.view, reply.someValuesUnavailable);
      setup!.applyFilters(reply.view.filters);
    } catch (problem) {
      choose(undefined);
      setOpenProblem(problemKindOf(problem));
      reload();
    }
  }

  async function save(name: string, chartColumn: string | null) {
    const values = { listId: setup!.listId, name, filters: setup!.currentFilters, chartColumn };
    choose(await setup!.client.create(values, newRequestId()));
    reload();
  }

  async function rename(name: string, chartColumn: string | null) {
    if (chosen === undefined) return;
    choose(await setup!.client.update(chosen.id, chosen.version, { name, chartColumn }, newRequestId()), someValuesUnavailable);
    reload();
  }

  async function remove() {
    if (chosen === undefined) return;
    await setup!.client.remove(chosen.id, chosen.version, newRequestId());
    choose(undefined);
    reload();
  }

  return {
    views, loadProblem, openProblem, chosen, someValuesUnavailable, listAvailable,
    chartColumns: setup.chartColumns, open, save, rename, remove,
  };
}
