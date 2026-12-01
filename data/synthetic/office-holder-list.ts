// Office-holder list reader for FR-009, FR-014, FR-015 and FR-020. One reader serves the committed
// test list and a list a person supplies (contracts/office-holder-list-format.md).
import { createHash } from "node:crypto";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export type ListKind = "test list" | "supplied list";

export interface OfficeHolderEntry {
  name: string;
  organisation: string | null;
  lineNumber: number;
}

export interface OfficeHolderList {
  entries: OfficeHolderEntry[];
  entriesWithNoOrganisation: number;
}

export const TEST_LIST_MARKER =
  "# INVENTED TEST DATA - NOT REAL OFFICE-HOLDERS. Every name is invented. Used only by the F-048 screening tests.";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ENTRIES = 20000;
const MAX_LINE_LENGTH = 512;
const MAX_NAME_LENGTH = 200;
const HEADER = "name,organisation";

/** A refusal. The message is a reason code (and a line number), never any content of the list. */
export class OfficeHolderListError extends Error {}

/** Reads list text. Refuses with a code that quotes nothing from the file. */
export function parseOfficeHolderList(content: string | Buffer, kind: ListKind): OfficeHolderList {
  const code = kind === "supplied list" ? "supplied-list" : "test-list";
  if (Buffer.byteLength(content) > MAX_BYTES) throw new OfficeHolderListError(`${code}-unreadable`);
  const lines = content.toString("utf8").split(/\r?\n/);
  if (lines.some((line) => line.length > MAX_LINE_LENGTH)) throw new OfficeHolderListError(`${code}-unreadable`);
  if (kind === "test list" && lines[0] !== TEST_LIST_MARKER) throw new OfficeHolderListError("test-list-marker-missing");

  const entries: OfficeHolderEntry[] = [];
  let headerSeen = false;
  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    if (line.trim() === "" || line.startsWith("#")) return;
    if (!headerSeen) {
      if (line.trim() !== HEADER) throw invalidLine(code, lineNumber);
      headerSeen = true;
      return;
    }
    entries.push(readEntry(line, lineNumber, code));
    if (entries.length > MAX_ENTRIES) throw new OfficeHolderListError(`${code}-unreadable`);
  });
  if (entries.length === 0) throw new OfficeHolderListError(`${code}-empty`);
  return { entries, entriesWithNoOrganisation: entries.filter((entry) => entry.organisation === null).length };
}

function invalidLine(code: string, lineNumber: number): OfficeHolderListError {
  return new OfficeHolderListError(`${code}-line-invalid line ${lineNumber}`);
}

function readEntry(line: string, lineNumber: number, code: string): OfficeHolderEntry {
  const fields = splitFields(line);
  if (fields === null || fields.length > 2) throw invalidLine(code, lineNumber);
  const name = fields[0].trim();
  if (name === "" || name.length > MAX_NAME_LENGTH) throw invalidLine(code, lineNumber);
  const organisation = (fields[1] ?? "").trim();
  return { name, organisation: organisation === "" ? null : organisation, lineNumber };
}

/** Splits one line at commas outside quotes. Returns null for bad quoting. */
function splitFields(line: string): string[] | null {
  const fields: string[] = [];
  let position = 0;
  while (position <= line.length) {
    if (line[position] === '"') {
      const quoted = readQuoted(line, position);
      if (quoted === null) return null;
      fields.push(quoted.text);
      position = quoted.next;
    } else {
      const comma = line.indexOf(",", position);
      const end = comma === -1 ? line.length : comma;
      const text = line.slice(position, end);
      if (text.includes('"')) return null;
      fields.push(text);
      position = end;
    }
    if (position >= line.length) return fields;
    if (line[position] !== ",") return null;
    position += 1;
  }
  return fields;
}

/** Reads a quoted field starting at `start`; a doubled quote inside stands for one quote. */
function readQuoted(line: string, start: number): { text: string; next: number } | null {
  let text = "";
  let position = start + 1;
  while (position < line.length) {
    if (line[position] === '"') {
      if (line[position + 1] !== '"') return { text, next: position + 1 };
      text += '"';
      position += 2;
    } else {
      text += line[position];
      position += 1;
    }
  }
  return null;
}

// --- a list a person supplies (FR-015, FR-019, FR-020) -------------------------------------------

export const DEFAULT_MAX_LIST_AGE_DAYS = 365;
const PIPELINE_VARIABLES = ["CI", "GITHUB_ACTIONS", "TF_BUILD"];
const DAY_MS = 86400000;

/** The only place in the generator that reads the clock. Its value is used for the list-date checks and is never written. */
export function readToday(): number {
  return Date.now();
}

/** True when a pipeline variable is set. An accident guard, not a security boundary: a person can unset the variables (research R10). */
export function isPipeline(env: NodeJS.ProcessEnv): boolean {
  return PIPELINE_VARIABLES.some((name) => (env[name] ?? "") !== "");
}

/**
 * True when the path, with every symbolic link resolved first, sits inside a git checkout:
 * some ancestor of its real place holds a `.git` entry. A path that does not exist yet is judged by its nearest existing folder.
 */
export function isInsideCheckout(path: string): boolean {
  let existing = resolve(path);
  while (!existsSync(existing) && dirname(existing) !== existing) existing = dirname(existing);
  for (let folder = realpathSync(existing); ; folder = dirname(folder)) {
    if (existsSync(join(folder, ".git"))) return true;
    if (dirname(folder) === folder) return false;
  }
}

export interface SuppliedListRequest {
  listPath: string;
  outputPath: string;
  env: NodeJS.ProcessEnv;
}

export interface SuppliedListRead extends OfficeHolderList {
  listIdentifier: string;
}

/**
 * Reads a supplied list into memory, after the guards, in the order of contracts/generator-cli.md section 1.
 * The list is never written or copied. Every refusal is a code that quotes nothing from the file.
 */
export function readSuppliedListFile(request: SuppliedListRequest): SuppliedListRead {
  if (isPipeline(request.env)) throw new OfficeHolderListError("supplied-list-in-pipeline");
  if (isInsideCheckout(request.listPath)) throw new OfficeHolderListError("supplied-list-inside-checkout");
  if (isInsideCheckout(request.outputPath)) throw new OfficeHolderListError("output-inside-checkout");
  if (!existsSync(request.listPath)) throw new OfficeHolderListError("supplied-list-missing");
  const realPath = realpathSync(request.listPath);
  const info = statSync(realPath);
  if (!info.isFile() || info.size > MAX_BYTES) throw new OfficeHolderListError("supplied-list-unreadable");
  const bytes = readFileSync(realPath);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new OfficeHolderListError("supplied-list-unreadable");
  }
  const list = parseOfficeHolderList(text, "supplied list");
  return { ...list, listIdentifier: createHash("sha256").update(bytes).digest("hex").slice(0, 16) };
}

/** Checks the date a person gives for the list, and returns the age warning when the list is older than the allowed age (FR-019). */
export function checkListDate(listDate: string | undefined, maxAgeDays: number): { listDate: string; warning: string | null } {
  if (listDate === undefined) throw new OfficeHolderListError("list-date-missing");
  const listMs = Date.parse(`${listDate}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(listDate) || Number.isNaN(listMs) || new Date(listMs).toISOString().slice(0, 10) !== listDate) {
    throw new OfficeHolderListError("list-date-invalid");
  }
  const now = new Date(readToday());
  const todayMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (listMs > todayMs) throw new OfficeHolderListError("list-date-invalid");
  const isOld = (todayMs - listMs) / DAY_MS > maxAgeDays;
  return { listDate, warning: isOld ? `supplied-list-old ${listDate} age-days ${maxAgeDays}` : null };
}
