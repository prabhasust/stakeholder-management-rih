// F-027: the running system as the report tests use it. The clock is set to the pack's day T, because the answer key's
// months and periods are dates counted from T. The request limit is lifted, because a sweep asks hundreds of views.
import { randomUUID } from "node:crypto";
import { vi } from "vitest";
import { FIXED_VIEWERS, type ViewerKey, type ViewId } from "../../data/synthetic/reports-answer-key";
import { packConfig, reportsKey, type ReportsKey } from "../support/reports-pack-files";
import { profileWithBackendRateLimit } from "./assistant-ask";
import { sendRequest } from "./identity-mock-harness";
import { startSystem, type StartedSystem, type SystemOptions } from "./started-system";

export const VIEWER_KEYS = Object.keys(FIXED_VIEWERS) as ViewerKey[];
export const BUSINESS_VIEWERS = VIEWER_KEYS.slice(0, 6);
export const REFUSED_VIEWERS = VIEWER_KEYS.slice(6);
export const VIEW_IDS: ViewId[] = ["executive", "board", "engager"];
export const DASHBOARDS = "/api/v1/dashboards";

export type FilterCase = ReportsKey["filterCases"][number];
/** Query parameters of a view or drill-through request. */
export type Query = Record<string, string>;

export interface HubReply {
  status: number;
  text: string;
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any -- tests read several reply shapes
}

export interface ReportsSystem {
  system: StartedSystem;
  get(viewer: ViewerKey, path: string, requestId?: string): Promise<HubReply>;
  stop(): Promise<void>;
}

export async function startReportsSystem(options: SystemOptions = {}): Promise<ReportsSystem> {
  vi.useFakeTimers({ toFake: ["Date"], shouldAdvanceTime: true, now: new Date(`${packConfig().calendarAnchorT}T01:00:00Z`) });
  const system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(100_000), ...options });
  const tokens = new Map<ViewerKey, Promise<string>>();
  const tokenOf = (viewer: ViewerKey) => {
    if (!tokens.has(viewer)) tokens.set(viewer, system.tokenFor(FIXED_VIEWERS[viewer]));
    return tokens.get(viewer)!;
  };
  return {
    system,
    async get(viewer, path, requestId = randomUUID()) {
      const reply = await sendRequest(system.certificate, `${system.addresses.backend}${path}`, {
        headers: { authorization: `Bearer ${await tokenOf(viewer)}`, "x-request-id": requestId },
      });
      return { status: reply.status, text: reply.text, body: reply.text === "" ? undefined : reply.json() };
    },
    async stop() {
      await system.stop();
      vi.useRealTimers();
    },
  };
}

function withQuery(path: string, query: Query): string {
  const text = new URLSearchParams(query).toString();
  return text === "" ? path : `${path}?${text}`;
}

export const viewPath = (view: ViewId, query: Query = {}) => withQuery(`${DASHBOARDS}/${view}`, query);
export const rowsPath = (view: ViewId, figure: string, query: Query = {}) => withQuery(`${DASHBOARDS}/${view}/rows`, { figure, ...query });

/** One of the key's filter cases as query parameters: its day offsets become dates counted from T. */
export function queryOf(filterCase: FilterCase): Query {
  const anchor = Date.parse(`${packConfig().calendarAnchorT}T00:00:00Z`);
  const dateAt = (offsetDays: number) => new Date(anchor + offsetDays * 86_400_000).toISOString().slice(0, 10);
  const query: Query = {};
  if (filterCase.role !== undefined) query.role = filterCase.role;
  if (filterCase.topic !== undefined) query.topic = filterCase.topic;
  if (filterCase.organisation !== undefined) query.organisation = filterCase.organisation;
  if (filterCase.owner !== undefined) query.owner = filterCase.owner;
  if (filterCase.fromOffsetDays !== undefined) query.from = dateAt(filterCase.fromOffsetDays);
  if (filterCase.toOffsetDays !== undefined) query.to = dateAt(filterCase.toOffsetDays);
  return query;
}

export const caseQuery = (filterCaseId: string) => queryOf(reportsKey().filterCases.find((candidate) => candidate.filterCaseId === filterCaseId)!);

/** The longest period the filters take, with no owner filter: what the sweeps ask for to reach the most rows. */
export const WIDEST_QUERY: Query = { from: "2024-01-01", to: "2026-12-01", owner: "any" };

export function keyFigures(view: string, viewer: string, filterCaseId: string) {
  const found = reportsKey().figures.find((entry) => entry.view === view && entry.viewer === viewer && entry.filterCaseId === filterCaseId);
  if (!found) throw new Error(`The answer key has no figures for ${view} ${viewer} ${filterCaseId}.`);
  return found;
}

export interface ViewReply {
  areas: Array<{ area: string; figures: Array<{ figureId: string; label: string; count: number }>; escalated?: Array<Record<string, string>> }>;
}

/** Every figure of a view reply by its id. */
export function figuresOfReply(body: ViewReply): Record<string, number> {
  return Object.fromEntries(body.areas.flatMap((area) => area.figures.map((figure) => [figure.figureId, figure.count])));
}

/** The key's figures as a reply states them: an area whose figures are all zero is empty (it shows its empty state). */
export function shownFigures(keyed: Record<string, number>): Record<string, number> {
  const areaOf = (figureId: string) => figureId.split("/")[0];
  const filled = new Set(Object.entries(keyed).filter(([, count]) => count > 0).map(([figureId]) => areaOf(figureId)));
  return Object.fromEntries(Object.entries(keyed).filter(([figureId]) => filled.has(areaOf(figureId))));
}

export interface DrillRow { kind: string; id: string; label: string; detail?: string; link?: string }

/** Every page of one figure's rows. Fails the test on any reply that is not a page. */
export async function drillRows(hub: ReportsSystem, viewer: ViewerKey, view: ViewId, figure: string, query: Query = {}) {
  const rows: DrillRow[] = [];
  const replies: HubReply[] = [];
  let cursor: string | undefined;
  do {
    const reply = await hub.get(viewer, rowsPath(view, figure, { ...query, pageSize: "100", ...(cursor ? { cursor } : {}) }));
    if (reply.status !== 200) throw new Error(`${viewer} ${view} ${figure}: ${reply.status} ${reply.text}`);
    replies.push(reply);
    rows.push(...(reply.body.rows as DrillRow[]));
    cursor = reply.body.nextCursor as string | undefined;
  } while (cursor !== undefined);
  return { rows, replies };
}

// The rows behind an organisation's interactions and commitments are all behind the month and state figures too, so
// drilling them again adds nothing to what a sweep sees.
const REPEATS_OTHER_FIGURES = /^key-relationships\/.*:(interactions|commitments)$/;

/** The view and the drill pages behind it that between them hold every row: everything a viewer is told about the data. */
export async function everythingShown(hub: ReportsSystem, viewer: ViewerKey, view: ViewId, query: Query) {
  const reply = await hub.get(viewer, viewPath(view, query));
  if (reply.status !== 200) throw new Error(`${viewer} ${view}: ${reply.status} ${reply.text}`);
  const rows: DrillRow[] = [];
  const texts = [reply.text];
  for (const [figure, count] of Object.entries(figuresOfReply(reply.body))) {
    if (count === 0 || REPEATS_OTHER_FIGURES.test(figure)) continue;
    const drilled = await drillRows(hub, viewer, view, figure, query);
    rows.push(...drilled.rows);
    texts.push(...drilled.replies.map((page) => page.text));
  }
  return { view: reply, rows, texts };
}

/** The view that shows a viewer the most: Executive when they open it, else Engager. */
export const widestViewOf = (viewer: ViewerKey): ViewId => viewsOf(viewer)[0];

/** The views a viewer of the key may open (data-model section 1.1). */
export function viewsOf(viewer: ViewerKey): ViewId[] {
  return VIEW_IDS.filter((view) => keyFigures(view, viewer, "FC-00").outcome === "view");
}
