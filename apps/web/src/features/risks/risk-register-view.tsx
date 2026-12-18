// What the register is showing (F-023 FR-017, FR-020): table or matrix, the filters, the keyword and the page. It is
// kept for the session with F-013's list view state, so coming back from a risk shows the same view; nothing typed goes
// in the address.
import { useState } from "react";
import { readListViewState, saveListViewState, type ListViewState } from "../../shared/records/list-view-state";
import { useRecordsSession } from "../../shared/records/records-context";
import type { RiskFilters, RiskSettingsView } from "./risk-client";
import { LEVEL_WORDS } from "./risk-messages";

export type RegisterMode = "table" | "matrix";

const LIST_ID = "risk-register";

/** The kept filter map holds the filters as text, and under `view` which of the two views is shown. */
export function filtersOf(view: ListViewState): RiskFilters {
  const { owner, status, escalated, level, category, band, role, likelihood, consequence } = view.filter;
  return {
    owner, category, band, role,
    q: view.keyword,
    status: status as RiskFilters["status"],
    escalated: escalated === undefined ? undefined : escalated === "true",
    level: level as RiskFilters["level"],
    likelihood: likelihood === undefined ? undefined : Number(likelihood),
    consequence: consequence === undefined ? undefined : Number(consequence),
  };
}

const SCALE_STEP = /^[1-5]$/;
const BAND_ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * What a link to the register asks for (owner, 15 Dec 2026): `view=matrix` says which view to open, and Home's risk
 * grid adds a cell (`likelihood` and `consequence`, each 1 to 5) or a band (its id). A value that is not of that shape
 * is ignored, so a hand-typed address can only ever narrow the list the user may already see.
 */
export function linkedFilters(search: string): { view: string | null; picked?: Record<string, string> } {
  const params = new URLSearchParams(search);
  const likelihood = params.get("likelihood") ?? "";
  const consequence = params.get("consequence") ?? "";
  const band = params.get("band") ?? "";
  const picked: Record<string, string> | undefined = SCALE_STEP.test(likelihood) && SCALE_STEP.test(consequence) ? { likelihood, consequence }
    : BAND_ID.test(band) ? { band } : undefined;
  return { view: params.get("view"), ...(picked === undefined ? {} : { picked }) };
}

export const modeOf = (view: ListViewState): RegisterMode => (view.filter.view === "matrix" ? "matrix" : "table");

export interface RegisterViewState {
  view: ListViewState;
  /** Sets or removes filters, and goes back to the first page. */
  setFilters: (changes: Record<string, string | undefined>) => void;
  setKeyword: (keyword: string | undefined) => void;
  /** Removes every filter and the keyword, keeping the view shown. */
  clearAll: () => void;
  toPage: (page: number, cursorStack: string[]) => void;
}

export function useRegisterView(): RegisterViewState {
  const { userId } = useRecordsSession();
  const [view, setView] = useState<ListViewState>(() => {
    const kept = readListViewState(userId, LIST_ID);
    const { view: asked, picked } = linkedFilters(window.location.search);
    // A link that picks risks (a cell or a band, from Home) shows just those open risks, not what was kept before.
    if (picked !== undefined) return { ...kept, filter: { ...picked, ...(asked === null ? {} : { view: asked }) }, keyword: undefined, page: 1, cursorStack: [] };
    return asked === null ? kept : { ...kept, filter: { ...kept.filter, view: asked }, page: 1, cursorStack: [] };
  });

  function change(next: ListViewState) {
    saveListViewState(userId, LIST_ID, next);
    setView(next);
  }

  function setFilters(changes: Record<string, string | undefined>) {
    const filter = { ...view.filter };
    for (const [name, value] of Object.entries(changes)) {
      if (value === undefined) delete filter[name];
      else filter[name] = value;
    }
    change({ ...view, filter, page: 1, cursorStack: [] });
  }

  return {
    view,
    setFilters,
    setKeyword: (keyword) => change({ ...view, keyword, page: 1, cursorStack: [] }),
    clearAll: () => change({ ...view, filter: view.filter.view === undefined ? {} : { view: view.filter.view }, keyword: undefined, page: 1, cursorStack: [] }),
    toPage: (page, cursorStack) => change({ ...view, page, cursorStack }),
  };
}

export interface FilterChoice {
  name: string;
  label: string;
  options: Array<{ value: string; label: string }>;
}

const retiredWords = (name: string, retired: boolean) => (retired ? `${name} (no longer in use)` : name);

/** The register's choice filters, from the risk settings. A retired category or role is still on old risks, so it is offered. */
export function filterChoicesOf(settings: RiskSettingsView | undefined): FilterChoice[] {
  const bands = settings?.matrix?.bands.map((band) => ({ value: band.id, label: band.name })) ?? [];
  return [
    { name: "status", label: "Status", options: [{ value: "closed", label: "Closed" }, { value: "all", label: "Open and closed" }] },
    { name: "escalated", label: "Escalated", options: [{ value: "true", label: "Yes" }, { value: "false", label: "No" }] },
    { name: "level", label: "Level", options: (settings?.levels ?? []).map((level) => ({ value: level, label: LEVEL_WORDS[level] })) },
    { name: "category", label: "Category", options: (settings?.categories ?? []).flatMap((each) => (each === null ? [] : [{ value: each.id, label: retiredWords(each.name, each.retired) }])) },
    { name: "role", label: "Role", options: (settings?.roles ?? []).map((role) => ({ value: role.id, label: retiredWords(role.name, role.retired) })) },
    { name: "band", label: "Band", options: bands.length === 0 ? [] : [...bands, { value: "none", label: "No band set" }] },
  ];
}
