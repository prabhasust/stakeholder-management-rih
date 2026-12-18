// F-027 T042 (FR-004, FR-005): what the viewer has chosen in the filter bar, and the request that choice means. A part
// left out is not sent, so the backend applies its own default (the Engager view starts on "Me"; the period is 12 months
// unless the hub's setting says otherwise).
import { canberraBoxValueOf } from "../../shared/format/date-time";
import type { ViewFilters, ViewId } from "./reports-client";

/** A period other than the default one, which is the choice of choosing none. */
export type Period = "this-quarter" | "last-quarter" | "custom";

export interface FilterChoice {
  role?: string;
  topic?: string;
  organisation?: string;
  owner?: "me" | "any";
  period?: Period;
  /** The two days of a custom period, `YYYY-MM-DD`; empty until chosen. */
  from?: string;
  to?: string;
}

/** Whose records a view counts until the viewer chooses (FR-004). */
export const defaultOwnerOf = (view: ViewId): "me" | "any" => (view === "engager" ? "me" : "any");

export const todayInCanberra = (): string => canberraBoxValueOf(new Date().toISOString()).slice(0, 10);

const dayAt = (year: number, monthIndex: number, day: number) => new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);

/** How far back the hub's default period reaches, read from the dates of a reply that was asked for with no period. */
export function defaultPeriodWords({ from, to }: { from: string; to: string }): string {
  const monthNumber = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));
  const months = monthNumber(to) - monthNumber(from);
  return months === 1 ? "Last month" : `Last ${months} months`;
}

/** The first and last day of the chosen period. A quarter is a calendar quarter; this one ends today. */
function periodDays({ period, from, to }: FilterChoice, today: string): Pick<ViewFilters, "from" | "to"> {
  if (period === undefined) return {};
  if (period === "custom") return { from: from || undefined, to: to || undefined };
  const [year, month] = today.split("-").map(Number);
  const quarterStart = Math.floor((month - 1) / 3) * 3;
  if (period === "this-quarter") return { from: dayAt(year, quarterStart, 1), to: today };
  // Day 0 of a month is the last day of the month before it.
  return { from: dayAt(year, quarterStart - 3, 1), to: dayAt(year, quarterStart, 0) };
}

export function filtersOf(choice: FilterChoice, today: string): ViewFilters {
  const { role, topic, organisation, owner } = choice;
  return { role, topic, organisation, owner, ...periodDays(choice, today) };
}

/** True when the request differs from the view's own start, so an empty area is a "no match", with a way back. */
export const isFiltered = (filters: ViewFilters): boolean => Object.values(filters).some((value) => value !== undefined);
