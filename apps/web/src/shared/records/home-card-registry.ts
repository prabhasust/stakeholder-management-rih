// How a feature puts cards on Home (F-051 FR-041; ADR-F051-01; contracts/families-ui.md 5.1). A feature registers a
// `load` that calls its own existing door as the signed-in user; Home draws only what that read returns. One rule
// covers every outcome, so no feature can make Home hint at a record the user may not open.
import { RecordsProblem, type ProblemKind, type TrustFacts } from "./records-client";

export const HOME_ROWS = ["due-soon", "recent-changes", "to-confirm", "needs-attention", "open-risks"] as const;
export type HomeRow = (typeof HOME_ROWS)[number];
export type HomeItemRow = Exclude<HomeRow, "open-risks">;

export interface HomeCardItem {
  title: string;
  /** A page of the hub, starting with one "/". */
  href: string;
  kind?: "interaction" | "commitment" | "issue" | "risk";
  statusWord?: "Overdue" | "Due soon";
  dueDate?: string;
  occurredAt?: string;
  /** The record's level as the door returned it. Without it the strip shows the most restrictive level. */
  sensitivity?: string;
  /** As the door returned it. An item without it is not drawn. */
  trust: TrustFacts;
}

export type RiskLevel = "low" | "medium" | "high";
export interface HomeRiskCell { likelihood: RiskLevel; consequence: RiskLevel; band: RiskLevel; count: number }
export interface HomeRiskGrid { cells: HomeRiskCell[]; trust: TrustFacts }

export type HomeCardRegistration =
  | { row: HomeItemRow; id: string; load: () => Promise<HomeCardItem[]> }
  | { row: "open-risks"; id: string; load: () => Promise<HomeRiskGrid> };

const MAX_ITEMS_PER_ROW = 5;
const ID = /^[a-z0-9-]{1,60}$/;
/** A refused read: the row says nothing at all about it. */
const REFUSED: ReadonlySet<ProblemKind> = new Set(["not_allowed", "not_found"]);

const registrations = new Map<string, HomeCardRegistration>();

/** Adds one card. A second registration with the same id replaces the first. Returns the way to take it away. */
export function registerHomeCard(registration: HomeCardRegistration): () => void {
  if (!HOME_ROWS.includes(registration.row) || !ID.test(registration.id)) {
    throw new Error("A Home card needs one of the five rows and an id of a to z, 0 to 9 and hyphens.");
  }
  registrations.set(registration.id, registration);
  return () => {
    if (registrations.get(registration.id) === registration) registrations.delete(registration.id);
  };
}

export function homeCardsOf<Row extends HomeRow>(row: Row): Array<Extract<HomeCardRegistration, { row: Row }>> {
  return [...registrations.values()].filter((entry): entry is Extract<HomeCardRegistration, { row: Row }> => entry.row === row);
}

/** The problem to tell the user about for a failed load, or undefined for a refusal. */
export function problemToShow(error: unknown): ProblemKind | undefined {
  const kind: ProblemKind = error instanceof RecordsProblem ? error.kind : "unavailable";
  return REFUSED.has(kind) ? undefined : kind;
}

/** Only a path inside the hub: not another site, not a script address. */
const isHubPath = (href: unknown): boolean => typeof href === "string" && /^\/(?![/\\])/.test(href);

export interface HomeRowResult { items: HomeCardItem[]; problem?: ProblemKind }

/** Runs each registration's load once and applies the outcome rule. */
export async function loadHomeRow(cards: ReadonlyArray<{ load: () => Promise<HomeCardItem[]> }>): Promise<HomeRowResult> {
  const outcomes = await Promise.allSettled(cards.map((card) => card.load()));
  const items = outcomes
    .flatMap((outcome) => (outcome.status === "fulfilled" ? outcome.value : []))
    .filter((item) => item.trust !== undefined && isHubPath(item.href))
    .slice(0, MAX_ITEMS_PER_ROW);
  const problem = outcomes.map((outcome) => (outcome.status === "rejected" ? problemToShow(outcome.reason) : undefined)).find(Boolean);
  return problem === undefined ? { items } : { items, problem };
}

const LEVELS: readonly RiskLevel[] = ["low", "medium", "high"];

/**
 * A grid is drawn only when its reply has trust facts, as a row item must, and each of the nine pairs of likelihood and
 * consequence is there once.
 */
export function isCompleteRiskGrid(grid: HomeRiskGrid): boolean {
  return grid.trust !== undefined && grid.cells.length === 9 && LEVELS.every((likelihood) =>
    LEVELS.every((consequence) => grid.cells.some((cell) => cell.likelihood === likelihood && cell.consequence === consequence)));
}
