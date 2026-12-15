// F-027: what an exported file says, in one model that the Excel, Word and PowerPoint writers all take (FR-017, FR-018,
// FR-049; data-model section 7). It is made from the same view reply the screen is given, so a file cannot hold a figure
// the screen does not. No person is named in it.
import { dayInWords, LEVEL_WORDS, ESCALATING_ROLE_WORDS } from "./report-words";
import type { ConnectorMode } from "../../../../connectors/shared/types";
import { dayOfColumn } from "./filters";
import type { LiveRecords, RecordKind } from "./row-check";
import type { dashboardViewOf } from "./view-reply";

export type ShownView = ReturnType<typeof dashboardViewOf>;
type ShownArea = ShownView["areas"][number];

/** `restricted` is F-030's (CR-F030-06): a briefing pack can draw on restricted records; F-027's reports never do. */
export type Marking = "general" | "sensitive" | "restricted";

export interface ExportTable {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}

export interface ExportContent {
  title: string;
  /** The lines under the title: the filters in words, what is left out and when the figures were refreshed. */
  notes: string[];
  /** The words at the top and foot of every page, sheet or slide. */
  header: string;
  footer: string;
  sensitivity: Marking;
  tables: ExportTable[];
}

export const MARKING_WORDS: Record<Marking, string> = {
  general: "Sensitivity: General", sensitive: "Sensitivity: Sensitive", restricted: "Sensitivity: Ministerial – restricted",
};
const SIMULATED_WORDS = "SIMULATED DATA";

const AREA_TITLES: Record<ShownArea["area"], string> = {
  "key-relationships": "Key relationships", "current-risks": "Current risks", "engagement-activity": "Engagement activity",
  "outstanding-commitments": "Outstanding commitments", "escalated-risks": "Escalated risks",
};

/** The two columns of an area whose figures are one count each. */
const COUNT_COLUMNS: Record<string, [string, string]> = {
  "current-risks": ["Rating band", "Open risks"], "engagement-activity": ["Month", "Confirmed interactions"],
  "outstanding-commitments": ["State", "Commitments"],
};

/**
 * The highest level among the records the file counts, as they are now. A file that counts nothing is General. F-027's
 * reports never count a restricted record; F-030's briefing pack can, so a restricted record, or a level this code does not
 * know (fail closed), marks the file restricted (CR-F030-06). A counted record that is not found has no level and is
 * left out, as before.
 */
export function markingOf(counted: Record<RecordKind, Set<string>>, live: LiveRecords): Marking {
  const levels = (Object.keys(counted) as RecordKind[]).flatMap((kind) => [...counted[kind]].map((id) => live[kind].get(id)?.sensitivity));
  if (levels.some((level) => level !== undefined && level !== "general" && level !== "sensitive")) return "restricted";
  return levels.includes("sensitive") ? "sensitive" : "general";
}

/** One line for each organisation: its three figures come one after another, as the view lists them. */
function relationshipTable(area: ShownArea): ExportTable {
  const rows: ExportTable["rows"] = [];
  for (let at = 0; at < area.figures.length; at += 3) {
    const [stakeholders, interactions, commitments] = area.figures.slice(at, at + 3);
    rows.push([stakeholders.label, stakeholders.count, interactions.count, commitments.count]);
  }
  return { title: AREA_TITLES[area.area], columns: ["Organisation", "Stakeholders", "Interactions", "Outstanding commitments"], rows };
}

function escalatedTable(area: ShownArea): ExportTable {
  const risks = "escalated" in area ? area.escalated ?? [] : [];
  const rows = risks.map((risk) => [
    risk.title, LEVEL_WORDS[risk.level] ?? risk.level, ESCALATING_ROLE_WORDS[risk.escalatingRole] ?? risk.escalatingRole,
    dayInWords(dayOfColumn(risk.escalatedOn)!),
  ]);
  return { title: AREA_TITLES[area.area], columns: ["Risk", "Level", "Escalated by", "Escalated on"], rows };
}

function tableOfArea(area: ShownArea): ExportTable {
  if (area.area === "key-relationships") return relationshipTable(area);
  if (area.area === "escalated-risks") return escalatedTable(area);
  return { title: AREA_TITLES[area.area], columns: COUNT_COLUMNS[area.area], rows: area.figures.map((figure) => [figure.label, figure.count]) };
}

/** The four totals the screen shows above its areas, counted the way the screen counts them (FR-017). */
function headlineTable(shown: ShownView): ExportTable {
  const figuresOf = (id: ShownArea["area"]) => shown.areas.find((area) => area.area === id)?.figures ?? [];
  const totalOf = (id: ShownArea["area"]) => figuresOf(id).reduce((sum, figure) => sum + figure.count, 0);
  // Each organisation has three figures, whose ids name it second: it is counted once.
  const organisations = new Set(figuresOf("key-relationships").map((figure) => figure.figureId.split(":")[1]));
  return {
    title: "Headline totals",
    columns: ["Total", "Number"],
    rows: [
      ["Organisations engaged", organisations.size],
      ["Open risks", totalOf("current-risks")],
      ["Confirmed interactions", totalOf("engagement-activity")],
      ["Outstanding commitments", totalOf("outstanding-commitments")],
    ],
  };
}

/** "Figures last refreshed3 Mar 2026, 9:00 am", in Canberra time, as the screen says it. */
function refreshLine(lastRefreshAt: string | null): string {
  if (lastRefreshAt === null) return "Refresh time not available";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(lastRefreshAt));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((candidate) => candidate.type === type)!.value;
  const hour = Number(part("hour"));
  const time = `${hour % 12 || 12}:${part("minute")} ${hour < 12 ? "am" : "pm"}`;
  return `Figures last refreshed ${dayInWords(`${part("year")}-${part("month")}-${part("day")}`)}, ${time}`;
}

export function exportContentOf(
  shown: ShownView, facts: { title: string; sensitivity: Marking; connectorMode: ConnectorMode },
): ExportContent {
  const header = MARKING_WORDS[facts.sensitivity];
  const refresh = shown.refresh.lastRefreshFailed ? ["Figures may be out of date: the last refresh failed."] : [];
  return {
    title: facts.title,
    notes: [String(shown.filters.statement), shown.restrictedNote, refreshLine(shown.refresh.lastRefreshAt), ...refresh],
    header,
    // Not the screen's `simulated` flag: a sandbox file also holds only synthetic data (SIM-DAT-09).
    footer: facts.connectorMode === "live" ? header : `${header} · ${SIMULATED_WORDS}`,
    sensitivity: facts.sensitivity,
    tables: [headlineTable(shown), ...shown.areas.map(tableOfArea)],
  };
}
