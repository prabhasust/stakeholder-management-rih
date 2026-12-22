// F-030 T023 (FR-018, FR-020, FR-021, FR-025, FR-033, FR-035; contracts/briefing-bff.openapi.yaml `exportBriefing`): the Word or PDF file of a
// Reviewed pack. The seal must say reviewed, whatever the body says. Every record is read again as the user and every line rebuilt, so a file
// holds only what the user may read now and may export (F-006's export right, for every record the pack draws on). The export entry is
// written before the reply. The file goes only to the caller and nothing is kept: a repeat is decided and logged again (P7, as F-027).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
import { canberraDateOf } from "../../../../packages/commitment-rules";
import { logReturnedRows } from "../access/access-logging-steps";
import { logRefusal } from "../access/refusal-log";
import { problemOfStoreFailure } from "../api/register-problems";
import { docxOf } from "../reports/ooxml/docx";
import { pdfOf } from "../reports/pdf/pdf";
import { readerOf, refused, unavailable, UUID, type BriefingDoor, type BriefingDoorOutcome } from "./briefing-doors";
import { readAiSetting } from "./ai-lines";
import { writeBriefingDiagnostic } from "./briefing-diagnostics";
import { CAPS } from "./caps";
import { firstUnexportable } from "./create-right";
import { briefingExportContentOf } from "./export/briefing-export-content";
import type { Source } from "./pack-types";
import { digestOf, type SealPayload } from "./seal";
import { isOutcome, openSealOf, rebuildSealed } from "./sealed-rebuild";
import { StoreReadFailed } from "./subject-reads";

const FORMATS = { docx: { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }, pdf: { type: "application/pdf" } } as const;
const MOST_FILE_BYTES = 20 * 1024 * 1024;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** The shape of one `confirmedTexts` entry (contract `ExportRequest`): a line id and its words, nothing else. */
const isConfirmedText = (entry: unknown): entry is { lineId: string; text: string } =>
  isObject(entry) && Object.keys(entry).length === 2 && typeof entry.lineId === "string" && /^[0-9a-f]{16}$/.test(entry.lineId)
  && typeof entry.text === "string" && entry.text.length >= 1 && entry.text.length <= CAPS.editedAiText;

/** The field at fault in the request, or the request when it is well formed. Whether the texts match the seal is decided once the seal is open. */
function exportRequestOf(body: unknown): { seal: string; format: keyof typeof FORMATS; confirmedTexts: Array<{ lineId: string; text: string }> } | { field: string } {
  if (!isObject(body)) return { field: "body" };
  const extra = Object.keys(body).find((name) => !["seal", "format", "confirmedTexts"].includes(name));
  if (extra !== undefined) return { field: extra.slice(0, 60) };
  if (typeof body.seal !== "string" || body.seal.length < 1 || body.seal.length > CAPS.seal) return { field: "seal" };
  const format = body.format === "docx" || body.format === "pdf" ? body.format : undefined;
  if (format === undefined) return { field: "format" };
  if (!Array.isArray(body.confirmedTexts) || body.confirmedTexts.length > CAPS.aiLines || !body.confirmedTexts.every(isConfirmedText)) return { field: "confirmedTexts" };
  return { seal: body.seal, format, confirmedTexts: body.confirmedTexts };
}

/**
 * One entry for each ai-confirmed line in the seal, and no other, and each text's digest equals the seal's (FR-018, FR-020). The words of an
 * AI line come only from the person, and only if they are the words that were confirmed. Undefined when they all match.
 */
function confirmedTextsProblem(sealed: SealPayload, texts: ReadonlyArray<{ lineId: string; text: string }>): "confirmedTexts" | undefined {
  const confirmed = sealed.lines.filter((line) => line.kind === "ai" && line.state === "ai-confirmed");
  if (texts.length !== confirmed.length || new Set(texts.map((entry) => entry.lineId)).size !== texts.length) return "confirmedTexts";
  const matches = confirmed.every((line) => texts.some((entry) => entry.lineId === line.lineId && digestOf(entry.text) === line.digest));
  return matches ? undefined : "confirmedTexts";
}

/** The records the file draws on, as plain rows by table, for the one export entry (ids, scope and level; never wording). */
function rowsByTable(sources: readonly Source[]): Array<{ table: TableName; rows: StoredRecord[] }> {
  const tables = [...new Set(sources.map((source) => source.table))];
  return tables.map((table) => ({
    table: table as TableName,
    rows: sources.filter((source) => source.table === table).map((source): StoredRecord => ({ id: source.id, version: "", scope: source.scope, sensitivity: source.sensitivity })),
  }));
}

/** The PDF, and one diagnostic with the count (never the characters) when some could not be written in the font (T-EXP-07). */
function pdfBytesOf(content: Parameters<typeof pdfOf>[0], requestId: string): Buffer {
  const written = pdfOf(content);
  if (written.charactersReplaced > 0) writeBriefingDiagnostic("pdf_characters_replaced", requestId, { replaced: written.charactersReplaced });
  return written.bytes;
}

export const exportBriefingDoor: BriefingDoor = async (services, call): Promise<BriefingDoorOutcome> => {
  const asked = exportRequestOf(call.body);
  if ("field" in asked) return refused(asked.field);
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const opened = await openSealOf(services, call.requestId, call.claims.oid, user, asked.seal, "export");
  if (isOutcome(opened)) return opened;
  if (opened.status !== "reviewed") {
    await logRefusal(services.access, { objectId: call.claims.oid, requestId: call.requestId, action: "export", receipt: "action" });
    return { kind: "problem", problem: { kind: "not_reviewed" } };
  }
  // The key is checked after the seal, so a caller with no right or no valid seal learns nothing from its absence.
  if (call.headers?.idempotencyKey === undefined || !UUID.test(call.headers.idempotencyKey)) return refused("Idempotency-Key");
  const wrongTexts = confirmedTextsProblem(opened, asked.confirmedTexts);
  if (wrongTexts !== undefined) return refused(wrongTexts);

  try {
    const now = (services.now ?? (() => new Date()))();
    const setting = await readAiSetting(services, call);
    if (setting === "unreadable") return unavailable;
    // The reads below are not logged as reads: the one entry of this request is the export entry (data-model section 9).
    reader.request.gathered = [];
    const rebuilt = await rebuildSealed(reader, user, opened, now, { reviewedBy: opened.reviewedBy ?? "", reviewedOn: opened.reviewedOn ?? "" }, setting, { services, call },
      (line) => asked.confirmedTexts.find((entry) => entry.lineId === line.lineId)?.text)
      .finally(() => { reader.request.gathered = undefined; });
    if (isOutcome(rebuilt)) return rebuilt;
    if (rebuilt.view.counts.fromRecords === 0) {
      await logRefusal(services.access, { objectId: call.claims.oid, requestId: call.requestId, action: "export", receipt: "action" });
      return { kind: "problem", problem: { kind: "not_ready" } };
    }
    const blocked = firstUnexportable(user, rebuilt.sources);
    if (blocked !== undefined) {
      await logRefusal(services.access, { objectId: call.claims.oid, requestId: call.requestId, action: "export", receipt: blocked.receipt });
      return { kind: "problem", problem: { kind: "export_not_allowed" } };
    }

    const content = briefingExportContentOf(rebuilt.view, services.connectorMode ?? "simulated");
    const bytes = asked.format === "pdf" ? pdfBytesOf(content, call.requestId) : docxOf(content);
    const [first, ...more] = rowsByTable(rebuilt.sources);
    const logged = await logReturnedRows(reader.request, {
      operation: "export", action: "export", user, table: first.table, rows: first.rows, moreRows: more, alwaysLogged: true,
      reportDetail: { door: "briefing-export", keys: [["format", asked.format]] }, outcome: bytes.length > MOST_FILE_BYTES ? "failed" : undefined,
    });
    if (logged !== undefined) return { kind: "problem", problem: { kind: "log_unavailable" } };
    if (bytes.length > MOST_FILE_BYTES) return { kind: "problem", problem: { kind: "too_large" } };

    return {
      kind: "file", bytes,
      headers: {
        "content-type": FORMATS[asked.format].type, "cache-control": "no-store", "x-content-type-options": "nosniff",
        // No subject name in the file name: a person's name would travel in a header and a download list.
        "content-disposition": `attachment; filename="briefing-${canberraDateOf(now)}.${asked.format}"`, "x-srih-sensitivity": rebuilt.view.sensitivity,
      },
    };
  } catch (error) {
    if (error instanceof StoreReadFailed) return { kind: "problem", problem: problemOfStoreFailure(error.failure, "one") };
    throw error;
  }
};
