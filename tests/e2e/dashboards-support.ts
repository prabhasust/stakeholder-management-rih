// F-027 browser specs: what the dashboard specs share. Viewers and their views come from the reports answer key; the
// figures a screen must show come from the hub's own reply to that screen, because the browser run is on today's date
// and the key's months are counted from the pack's day (the figures are proved against the key by the server tests).
import { expect, type Locator, type Page, type Request } from "@playwright/test";
import { readFileSync } from "node:fs";
import { FIXED_VIEWERS, type ViewerKey } from "../../data/synthetic/reports-answer-key";
import { moveTo, seededAccount, signInAsSeeded } from "./framework-support";
import { signInAs } from "./support";

export type ViewName = "executive" | "board" | "engager";

export interface Figure { figureId: string; label: string; count: number }
export interface ViewReply {
  view: ViewName;
  filters: { statement: string; owner: string; from: string; to: string };
  filterChoices: Record<"roles" | "topics" | "organisations", Array<{ id: string; name: string }>>;
  areas: Array<{ area: string; figures: Figure[]; escalated?: Array<{ riskId: string; title: string }> }>;
}

interface Key {
  figures: Array<{ viewer: ViewerKey; view: ViewName; filterCaseId: string; outcome: string }>;
  filterCases: Array<{ filterCaseId: string; role?: string; topic?: string; organisation?: string }>;
}

export const reportsKey = JSON.parse(readFileSync("data/synthetic/answer-key/reports-answer-key.json", "utf8")) as Key;

const VIEW_ORDER: readonly ViewName[] = ["executive", "board", "engager"];

/** The views the key says a viewer opens, in tab order. */
export function viewsOf(viewer: ViewerKey): ViewName[] {
  return VIEW_ORDER.filter((view) => reportsKey.figures.some((entry) =>
    entry.viewer === viewer && entry.view === view && entry.filterCaseId === "FC-00" && entry.outcome === "view"));
}

const isViewRequest = (request: Request) => /\/api\/v1\/dashboards\/(executive|board|engager)(\?|$)/.test(request.url());

/**
 * The reply to the next view request the action starts, with the address it was asked at. The request is waited for, not
 * the reply: a reply to an earlier request may still be on its way (the dev server's React asks twice).
 */
export async function nextView(page: Page, act: () => Promise<unknown>): Promise<ViewReply & { url: URL }> {
  const waiting = page.waitForRequest(isViewRequest);
  await act();
  const response = (await (await waiting).response())!;
  expect(response.status()).toBe(200);
  const reply = (await response.json()) as ViewReply;
  await expect(page.getByTestId("filter-statement")).toHaveText(reply.filters.statement);
  return { ...reply, url: new URL(response.url()) };
}

/** Signs the viewer in and opens Dashboards at `path`, returning the first view the screen got. */
export async function openDashboards(page: Page, viewer: ViewerKey, path = "/dashboards") {
  await signInAsSeeded(page, FIXED_VIEWERS[viewer]);
  return nextView(page, () => moveTo(page, path));
}

/** Signs in a viewer who may have no hub role: the shell or the sign-in page's refusal, whichever comes. */
export async function signInWhoever(page: Page, viewer: ViewerKey): Promise<void> {
  await page.goto("/");
  await signInAs(page, seededAccount(FIXED_VIEWERS[viewer]).userPrincipalName);
  const notice = page.locator("dialog[open] [data-testid='privacy-notice-accept']");
  await expect(notice.or(page.getByTestId("hub-content")).or(page.getByRole("alert"))).toBeVisible();
  if (await notice.isVisible()) await notice.click();
}

/** Does `act` on the filters; on a phone they are in the "Filters" sheet, which is opened first and closed after. */
export async function inFilters(page: Page, act: () => Promise<unknown>): Promise<void> {
  const open = page.getByRole("button", { name: "Filters", exact: true });
  const inSheet = await open.isVisible();
  if (inSheet) await open.click();
  await act();
  if (inSheet) await page.getByRole("button", { name: "Back to the dashboard" }).click();
}

export const areaCard =(page: Page, name: string): Locator => page.getByRole("region", { name, exact: true });

export function figuresOf(reply: ViewReply, area: string): Figure[] {
  return reply.areas.find((candidate) => candidate.area === area)?.figures ?? [];
}

export const sumOf = (figures: readonly Figure[]) => figures.reduce((total, figure) => total + figure.count, 0);

/** The button of the first figure of an area that counts something, with the figure. */
export function firstCounted(page: Page, reply: ViewReply, area: string, name: string) {
  const figure = figuresOf(reply, area).find((candidate) => candidate.count > 0);
  if (!figure) throw new Error(`No counted figure in ${area}.`);
  const button = areaCard(page, name).getByRole("button", { name: new RegExp(`^${figure.label}, ${figure.count} `) });
  return { figure, button };
}
