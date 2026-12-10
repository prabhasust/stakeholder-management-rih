// F-027: asking for an export or a board pack in a test, and what the files should hold, worked out from the view the
// same viewer is shown with the same filters.
import { randomUUID } from "node:crypto";
import { FIXED_VIEWERS, type ViewerKey, type ViewId } from "../../data/synthetic/reports-answer-key";
import { sendRequest, type TestResponse } from "./identity-mock-harness";
import type { OfficeFormat, Section } from "./ooxml-package";
import { DASHBOARDS, type Query, type ReportsSystem } from "./reports-system";

export const EXPORT_FORMATS: OfficeFormat[] = ["xlsx", "docx", "pptx"];

export const exportPath = (view: string) => `${DASHBOARDS}/${view}/exports`;
export const BOARD_PACK_PATH = `${DASHBOARDS}/board/board-pack`;

export interface PostOptions {
  requestId?: string;
  /** A fresh key unless the test repeats one. */
  key?: string;
}

/** A POST as the viewer, with the headers the two export routes take. */
export async function post(hub: ReportsSystem, viewer: ViewerKey, path: string, body: unknown, options: PostOptions = {}): Promise<TestResponse> {
  const token = await hub.system.tokenFor(FIXED_VIEWERS[viewer]);
  return sendRequest(hub.system.certificate, `${hub.system.addresses.backend}${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`, "content-type": "application/json",
      "x-request-id": options.requestId ?? randomUUID(), "idempotency-key": options.key ?? randomUUID(),
    },
    body: JSON.stringify(body),
  });
}

export const exportView = (hub: ReportsSystem, viewer: ViewerKey, view: ViewId, format: OfficeFormat, filters: Query = {}, options: PostOptions = {}) =>
  post(hub, viewer, exportPath(view), { format, filters }, options);

export const boardPack = (hub: ReportsSystem, viewer: ViewerKey, filters: Query = {}, options: PostOptions = {}) =>
  post(hub, viewer, BOARD_PACK_PATH, { filters }, options);

/** The file of a reply that must be one. */
export function fileOf(reply: TestResponse): Buffer {
  if (reply.status !== 200) throw new Error(`No file: ${reply.status} ${reply.text}`);
  return reply.bytes;
}

interface ShownFigure { figureId: string; label: string; count: number }
export interface ShownView {
  filters: { statement: string };
  refresh: { lastRefreshAt: string | null };
  areas: Array<{ area: string; figures: ShownFigure[]; escalated?: Array<{ title: string; level: string; escalatingRole: string }> }>;
}

export const AREA_TITLES: Record<string, string> = {
  "key-relationships": "Key relationships", "current-risks": "Current risks", "engagement-activity": "Engagement activity",
  "outstanding-commitments": "Outstanding commitments", "escalated-risks": "Escalated risks",
};

/**
 * The numbers and names an area of the view puts in its table, one line for each row, cells joined by "|". The escalated
 * list is compared by title only: its other columns are words made from the row.
 */
function shownRows(area: ShownView["areas"][number]): string[] {
  if (area.area === "escalated-risks") return (area.escalated ?? []).map((risk) => risk.title);
  if (area.area !== "key-relationships") return area.figures.map((figure) => `${figure.label}|${figure.count}`);
  // Three figures for each organisation, in the order stakeholders, interactions, commitments.
  const rows: string[] = [];
  for (let at = 0; at < area.figures.length; at += 3) {
    rows.push([area.figures[at].label, ...area.figures.slice(at, at + 3).map((figure) => figure.count)].join("|"));
  }
  return rows;
}

/** The area tables of the view: title and rows, as `fileTables` gives them. */
export const viewTables = (view: ShownView) => view.areas.map((area) => ({ title: AREA_TITLES[area.area], rows: shownRows(area) }));

/** The area tables of a file, without their heading rows. The title slide and the "Filters" sheet are not areas. */
export function fileTables(sections: Section[]) {
  const titles = new Set(Object.values(AREA_TITLES));
  return sections.filter((section) => titles.has(section.title)).map(({ title, rows }) => ({
    title,
    rows: rows.slice(1).map((cells) => (title === "Escalated risks" ? cells[0] : cells.join("|"))),
  }));
}
