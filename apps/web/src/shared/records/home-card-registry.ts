// How a feature puts cards on Home (F-051 FR-041; ADR-F051-01; contracts/families-ui.md 5.1). A feature registers a
// `load` that calls its own existing door as the signed-in user; Home draws only what that read returns. One rule
// covers every outcome, so no feature can make Home hint at a record the user may not open.
import type { IconName } from "../components/icon-name";
import { RecordsProblem, type ProblemKind, type TrustFacts } from "./records-client";

export const HOME_ROWS = ["due-soon", "recent-changes", "to-confirm", "needs-attention", "open-risks", "recent-interactions", "upcoming-engagement"] as const;
export type HomeRow = (typeof HOME_ROWS)[number];
export type HomeItemRow = Exclude<HomeRow, "open-risks">;

export interface HomeCardItem {
  title: string;
  /** A page of the hub, starting with one "/". */
  href: string;
  kind?: "interaction" | "commitment" | "issue" | "risk";
  statusWord?: "Overdue" | "Due soon" | "Draft";
  /**
   * Why the item is on the row, in plain words (F-025 CR-F025-04): one or two entries whose full words are 1 to 60
   * characters, drawn with no colour of their own. An entry may also give a short form and an icon (owner, 15 Dec 2026):
   * Home then shows the icon and the short words, with the full words on hover and for a screen reader. `loadHomeRow`
   * drops an entry that is empty or too long, and any beyond two.
   */
  reasonWords?: ReadonlyArray<string | HomeReason>;
  dueDate?: string;
  occurredAt?: string;
  /** The record's level as the door returned it. Without it the strip shows the most restrictive level. */
  sensitivity?: string;
  /** As the door returned it. An item without it is not drawn. */
  trust: TrustFacts;
}

/** A reason with a short form: "At risk" with the risk icon, for "Relationship status At risk". */
export interface HomeReason { words: string; short: string; icon: IconName }

/** The full words of a reason, whichever form it has. */
export const reasonFullWords = (reason: string | HomeReason): string => (typeof reason === "string" ? reason : reason.words);

/** The colour of a band, named as the design tokens' status colours; `card` is a cell with no band. */
export type RiskTone = "good" | "cooling" | "risk" | "card";
/** One cell of the 5 x 5 matrix, with the words and colour the risk feature gives its band (F-023 FR-031). */
/** `bandId` is the band the cell falls in, so Home can link to the register filtered by it; left out with no band. */
export interface HomeRiskCell { likelihood: number; consequence: number; count: number; bandWord: string; tone: RiskTone; bandId?: string }
/**
 * The open risks counted by cell. It holds counts and no record, so unlike a row item it carries no trust facts
 * (F-023 CR-F023-06). `notes` are sentences about the counts, for example that they may be short.
 */
export interface HomeRiskGrid { cells: HomeRiskCell[]; href: string; notes: string[] }

/** A link a feature puts under its row's items, to its full list (F-025 CR-F025-04: "See all"). */
export interface HomeSeeAll { href: string; words: string }

export type HomeCardRegistration =
  | { row: HomeItemRow; id: string; load: () => Promise<HomeCardItem[]>; seeAll?: HomeSeeAll }
  | { row: "open-risks"; id: string; load: () => Promise<HomeRiskGrid> };

/**
 * F-018 (CR-F018-05): the "To confirm" row may instead say how much is waiting, with where to do it. Since the owner's
 * decision of 15 Dec 2026 it also lists the first waiting items, like the other rows. A waiting item is not a record
 * yet, so unlike a row item it carries no trust facts, and it is not a registration of items. The load answers
 * undefined when nothing is waiting.
 */
export interface HomeWaiting {
  /** How many are waiting in all; `atLeast` when there are more than that (the inbox counts up to 999). */
  total: number;
  atLeast: boolean;
  linkWords: string;
  href: string;
  /** The first few waiting items, newest first, each opening its review. */
  items: HomeWaitingItem[];
  /** Dismisses one waiting item by its id, from Home (owner, 15 Dec 2026). Left out when Home may not dismiss. */
  dismiss?: (id: string) => Promise<void>;
}

/** One waiting item: its title, the kind of source with its icon, when it came, and any marks in words. */
export interface HomeWaitingItem { id: string; title: string; href: string; kindWord: string; icon: IconName; date: string; marks: string[] }
export type HomeWaitingLoad = () => Promise<HomeWaiting | undefined>;

const MAX_ITEMS_PER_ROW = 5;
const MAX_REASON_WORDS = 2;
const MAX_REASON_LENGTH = 60;
const ID = /^[a-z0-9-]{1,60}$/;
/** A refused read: the row says nothing at all about it. */
const REFUSED: ReadonlySet<ProblemKind> = new Set(["not_allowed", "not_found"]);

const registrations = new Map<string, HomeCardRegistration>();

/** Adds one card. A second registration with the same id replaces the first. Returns the way to take it away. */
export function registerHomeCard(registration: HomeCardRegistration): () => void {
  if (!HOME_ROWS.includes(registration.row) || !ID.test(registration.id)) {
    throw new Error("A Home card needs one of the Home rows and an id of a to z, 0 to 9 and hyphens.");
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

/** Keeps the reason words inside CR-F025-04's limits; an item left with none has no `reasonWords`. */
function withLimitedReasons(item: HomeCardItem): HomeCardItem {
  if (item.reasonWords === undefined) return item;
  const kept = item.reasonWords
    .filter((reason) => reasonFullWords(reason).length >= 1 && reasonFullWords(reason).length <= MAX_REASON_LENGTH)
    .slice(0, MAX_REASON_WORDS);
  const limited: HomeCardItem = { ...item, reasonWords: kept };
  if (kept.length === 0) delete limited.reasonWords;
  return limited;
}

export interface HomeRowResult { items: HomeCardItem[]; problem?: ProblemKind }

/** Runs each registration's load once and applies the outcome rule. */
export async function loadHomeRow(cards: ReadonlyArray<{ load: () => Promise<HomeCardItem[]> }>): Promise<HomeRowResult> {
  const outcomes = await Promise.allSettled(cards.map((card) => card.load()));
  const items = outcomes
    .flatMap((outcome) => (outcome.status === "fulfilled" ? outcome.value : []))
    .filter((item) => item.trust !== undefined && isHubPath(item.href))
    .map(withLimitedReasons)
    .slice(0, MAX_ITEMS_PER_ROW);
  const problem = outcomes.map((outcome) => (outcome.status === "rejected" ? problemToShow(outcome.reason) : undefined)).find(Boolean);
  return problem === undefined ? { items } : { items, problem };
}

/** The 1 to 5 values of likelihood and of consequence. */
export const RISK_SCALE: readonly number[] = [1, 2, 3, 4, 5];

/**
 * A grid is drawn only when each of the 25 cells is there once, its link stays in the hub, and it counts at least one
 * risk: a user who may open none sees the empty state and no number (F-023 FR-031).
 */
export function isDrawableRiskGrid(grid: HomeRiskGrid): boolean {
  const complete = grid.cells.length === 25 && RISK_SCALE.every((likelihood) =>
    RISK_SCALE.every((consequence) => grid.cells.some((cell) => cell.likelihood === likelihood && cell.consequence === consequence)));
  return complete && isHubPath(grid.href) && grid.cells.some((cell) => cell.count > 0);
}
