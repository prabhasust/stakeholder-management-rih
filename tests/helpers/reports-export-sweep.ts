// F-027 T072: every export and board pack the six business viewers can ask for, for the four sweeps over the files; and
// a switch that breaks the file's content on purpose, so each sweep is seen to find what it looks for.
import { randomUUID } from "node:crypto";
import type { ViewerKey, ViewId } from "../../data/synthetic/reports-answer-key";
import type * as ExportContentModule from "../../services/bff/src/reports/export-content";
import { docxOf } from "../../services/bff/src/reports/ooxml/docx";
import { pptxOf } from "../../services/bff/src/reports/ooxml/pptx";
import { xlsxOf } from "../../services/bff/src/reports/ooxml/xlsx";
import { recordsSeed, reportsKey } from "../support/reports-pack-files";
import { partsOf, type OfficeFormat } from "./ooxml-package";
import { boardPack, EXPORT_FORMATS, exportView } from "./reports-export";
import { queryOf, viewsOf, WIDEST_QUERY, type Query, type ReportsSystem } from "./reports-system";

// ----- the broken copy of export-content.ts ---------------------------------------------------------------------------------

/** Words the broken copy adds to every file. Empty, as it starts, the real content is written. */
export const brokenWords: string[] = [];

/** What the hub last wrote a file from, so the other file types of the same request can be written from it. */
let lastContent: ExportContentModule.ExportContent | undefined;

/** For `vi.mock` of export-content: the real module, which adds a table of `brokenWords` while there are any. */
export function breakableExportContent(real: typeof ExportContentModule): typeof ExportContentModule {
  return {
    ...real,
    exportContentOf: (shown, facts) => {
      const content = real.exportContentOf(shown, facts);
      const broken = { title: "Broken", columns: ["Words"], rows: brokenWords.map((word) => [word]) };
      lastContent = brokenWords.length === 0 ? content : { ...content, tables: [...content.tables, broken] };
      return lastContent;
    },
  };
}

// ----- the files ------------------------------------------------------------------------------------------------------------

type SweepCase = { caseId: string; query: Query };

/** The key's filter cases, then the longest period, which counts the most records. */
export const SWEEP_CASES: SweepCase[] = [
  ...reportsKey().filterCases.map((filterCase) => ({ caseId: filterCase.filterCaseId, query: queryOf(filterCase) })),
  { caseId: "widest", query: WIDEST_QUERY },
];

export interface ExportedFile {
  /** Says which file a failure is about. */
  name: string;
  viewer: ViewerKey;
  view: ViewId;
  caseId: string;
  requestId: string;
  headers: string;
  /** The words of every part, and every part as written, so that attributes and document properties are searched too. */
  text: string;
}

export interface Sweep {
  files: ExportedFile[];
  /** Requests answered 403: a viewer without the export right gets no file. */
  refused: number;
}

/** Asks for one file; a 403 gives none, and anything but a file or a 403 fails the sweep. */
async function askFile(hub: ReportsSystem, viewer: ViewerKey, view: ViewId, caseId: string, format: OfficeFormat | undefined, query: Query) {
  const requestId = randomUUID();
  const options = { requestId };
  const reply = format === undefined
    ? await boardPack(hub, viewer, query, options)
    : await exportView(hub, viewer, view, format, query, options);
  if (reply.status === 403) return undefined;
  const name = `${viewer} ${view} ${caseId} ${format ?? "board pack"}`;
  if (reply.status !== 200) throw new Error(`${name}: ${reply.status} ${reply.text}`);
  return { name, viewer, view, caseId, requestId, headers: JSON.stringify(reply.headers), text: textOfFile(reply.bytes) };
}

const WRITERS = { xlsx: xlsxOf, docx: docxOf, pptx: pptxOf };
/** These cases ask the hub for every file type. */
const EVERY_TYPE_CASES = ["FC-00", "widest"];

/**
 * The xlsx, docx and pptx files of one view and case. A request takes seconds, so most cases ask the hub for one type,
 * a different one each time, and write the other two with the hub's own writers from the content of that request: the
 * same bytes the route would send, without reading the records again.
 */
async function filesOfCase(hub: ReportsSystem, viewer: ViewerKey, view: ViewId, caseAt: number, { caseId, query }: SweepCase) {
  const asked = EVERY_TYPE_CASES.includes(caseId) ? EXPORT_FORMATS : [EXPORT_FORMATS[caseAt % EXPORT_FORMATS.length]];
  const files: ExportedFile[] = [];
  for (const format of asked) {
    const file = await askFile(hub, viewer, view, caseId, format, query);
    if (!file) return { files, refused: 1 };
    files.push(file);
  }
  for (const format of EXPORT_FORMATS.filter((candidate) => !asked.includes(candidate))) {
    const name = `${viewer} ${view} ${caseId} ${format} (written from the ${asked[0]} request)`;
    files.push({ ...files[0], name, text: textOfFile(WRITERS[format](lastContent!)) });
  }
  return { files, refused: 0 };
}

const XML_ENTITIES: Record<string, string> = { "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&apos;": "'", "&amp;": "&" };

/**
 * Every part of the package as written, with XML's escapes undone, so that words, attributes and document properties are
 * all searched. The parts are not parsed here: the validity tests do that, and parsing hundreds of files takes minutes.
 */
export function textOfFile(file: Buffer): string {
  return [...partsOf(file).values()].join("\n").replace(/&(lt|gt|quot|apos|amp);/g, (entity) => XML_ENTITIES[entity]);
}

/** Every file one viewer can ask for: each view they open, each case, each file type, and the board pack. */
export async function exportsOf(hub: ReportsSystem, viewer: ViewerKey, cases = SWEEP_CASES): Promise<Sweep> {
  const sweep: Sweep = { files: [], refused: 0 };
  for (const view of viewsOf(viewer)) {
    for (const [caseAt, sweepCase] of cases.entries()) {
      const { files, refused } = await filesOfCase(hub, viewer, view, caseAt, sweepCase);
      sweep.files.push(...files);
      sweep.refused += refused;
      if (view !== "board") continue;
      const pack = await askFile(hub, viewer, view, sweepCase.caseId, undefined, sweepCase.query);
      if (pack) sweep.files.push(pack);
      else sweep.refused += 1;
    }
  }
  return sweep;
}

/** The viewers of the key who hold the export right: V3 does not (data-model section 7). */
export const mayExport = (viewer: ViewerKey) => viewer !== "V3-RET-ENG-GEN";

// ----- words of the records -------------------------------------------------------------------------------------------------

const forms = recordsSeed().records.map((item) => ({ sensitivity: item.sensitivity, form: item.mockSeedForm as Record<string, unknown> }));

/** The titles, subjects and names of records, by record id. Shorter values are ordinary words a label may hold by chance. */
export function recordWords(): Array<{ id: string; sensitivity: string; words: string[] }> {
  return forms.flatMap(({ sensitivity, form }) => {
    const id = [form.accountid, form.contactid, form.srih_interactionid, form.srih_commitmentid, form.srih_riskid]
      .find((value): value is string => typeof value === "string");
    if (id === undefined) return [];
    const words = [form.name, form.srih_subject, form.srih_title].filter((value): value is string => typeof value === "string" && value.length > 10);
    return [{ id, sensitivity, words }];
  });
}

/** The words of `hidden` records that no other record shares, as a file would write them. */
export function wordsOnlyOf(hidden: (record: { id: string; sensitivity: string }) => boolean): string[] {
  const records = recordWords();
  const shared = new Set(records.filter((record) => !hidden(record)).flatMap((record) => record.words));
  return [...new Set(records.filter(hidden).flatMap((record) => record.words).filter((word) => !shared.has(word)))];
}

/** The words found in a file. */
export const foundIn = (file: ExportedFile, words: readonly string[]) => words.filter((word) => file.text.includes(word));
