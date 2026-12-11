// One run's drives, built from the sys-022 seed (workbooks-mock.md "State per run"): one drive per seeded hub user,
// holding that user's workbooks. A workbook is a set of sheets of cells, and a table is a named range on a sheet, so a
// write and the read after it always agree. Every question names the asking user and is answered from that user's
// drive only (XW-01, XW-02): another user's file gives the same answer as a file that does not exist.
// The store keeps its changes for the run (SIM-MCK-15); a reset builds a new store from the seed.
import { randomBytes } from "node:crypto";
import type { MockSeed } from "../shared/seed-loader";

export type CellValue = string | number | boolean | null;

/** A range in sheet coordinates: rows and columns count from 1, ends included. */
export interface CellRange {
  firstRow: number;
  firstColumn: number;
  lastRow: number;
  lastColumn: number;
}

const ADDRESS = /^([A-Z]{1,3})([0-9]{1,6})(?::([A-Z]{1,3})([0-9]{1,6}))?$/;

function columnNumber(letters: string): number {
  return [...letters].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0);
}

/** Reads `A1` or `A1:C3`; undefined when the address is not one or runs backwards. */
export function parseRange(address: string): CellRange | undefined {
  const match = ADDRESS.exec(address);
  if (!match) return undefined;
  const firstColumn = columnNumber(match[1]);
  const firstRow = Number(match[2]);
  const lastColumn = match[3] ? columnNumber(match[3]) : firstColumn;
  const lastRow = match[4] ? Number(match[4]) : firstRow;
  if (firstRow < 1 || lastRow < firstRow || lastColumn < firstColumn) return undefined;
  return { firstRow, firstColumn, lastRow, lastColumn };
}

const overlaps = (left: CellRange, right: CellRange): boolean =>
  left.firstRow <= right.lastRow && right.firstRow <= left.lastRow && left.firstColumn <= right.lastColumn && right.firstColumn <= left.lastColumn;

const contains = (outer: CellRange, inner: CellRange): boolean =>
  outer.firstRow <= inner.firstRow && inner.lastRow <= outer.lastRow && outer.firstColumn <= inner.firstColumn && inner.lastColumn <= outer.lastColumn;

export interface HeldTable {
  id: string;
  name: string;
  sheet: string;
  range: CellRange;
}

export interface HeldWorkbook {
  id: string;
  name: string;
  path: string;
  webUrl: string;
  sheets: Map<string, Map<string, CellValue>>;
  tables: HeldTable[];
  sessions: Set<string>;
}

interface SeedWorkbookRecord {
  itemId: string;
  ownerUserId: string;
  mockSeedForm: { workbookPath?: string; fault?: string; faultFixtureId?: string; payload?: string };
  realInterfaceForm: { id?: string; name?: string; webUrl?: string; tables?: Array<{ name: string; sheet: string; columns: string[]; rows: CellValue[][] }> };
}

const WEB_ROOT = "https://files.example.invalid/";
const MALFORMED_FALLBACK = "{";
const cellKey = (row: number, column: number): string => `${row},${column}`;
const pathKey = (path: string): string => path.toLowerCase();

export class DriveStore {
  public readonly seedPackVersion: string;
  /** The text the `bad_data` fault puts in place of a reply; the seed's own fixture. */
  public readonly malformedPayload: string;
  private readonly drives = new Map<string, Map<string, HeldWorkbook>>();
  private counter = 0;

  public constructor(seed: MockSeed) {
    this.seedPackVersion = seed.packVersion ?? "";
    const records = (seed.records ?? []) as unknown as SeedWorkbookRecord[];
    this.malformedPayload = records.find((record) => record.mockSeedForm.fault === "malformed")?.mockSeedForm.payload ?? MALFORMED_FALLBACK;
    for (const record of records.filter((candidate) => typeof candidate.mockSeedForm.faultFixtureId !== "string")) this.holdSeeded(record);
  }

  private driveOf(userId: string): Map<string, HeldWorkbook> {
    const drive = this.drives.get(userId) ?? new Map<string, HeldWorkbook>();
    this.drives.set(userId, drive);
    return drive;
  }

  private nextId(prefix: string): string {
    this.counter += 1;
    return `${prefix}-${this.counter}`;
  }

  private holdSeeded(record: SeedWorkbookRecord): void {
    const path = record.mockSeedForm.workbookPath;
    const form = record.realInterfaceForm;
    if (!path || !form.id) return;
    const workbook: HeldWorkbook = {
      id: form.id, name: form.name ?? path.split("/").pop() ?? path, path, webUrl: form.webUrl ?? `${WEB_ROOT}${encodeURI(path)}`,
      sheets: new Map(), tables: [], sessions: new Set(),
    };
    for (const table of form.tables ?? []) {
      const cells = this.sheetOf(workbook, table.sheet);
      [table.columns, ...table.rows].forEach((row, rowIndex) => row.forEach((value, columnIndex) => cells.set(cellKey(rowIndex + 1, columnIndex + 1), value)));
      const range = { firstRow: 1, firstColumn: 1, lastRow: table.rows.length + 1, lastColumn: table.columns.length };
      workbook.tables.push({ id: this.nextId("TBL"), name: table.name, sheet: table.sheet, range });
    }
    this.driveOf(record.ownerUserId).set(pathKey(path), workbook);
  }

  /**
   * Scenario seam (a test puts a file in one user's own drive, as a person would copy it there): a workbook with one
   * table whose header is row 1. Replaces a file already at that path. Not a route: the hub cannot call it.
   */
  public placeTable(userId: string, path: string, table: { sheet: string; name: string; columns: string[]; rows: CellValue[][] }): void {
    this.holdSeeded({
      itemId: `PLACED-${this.counter + 1}`, ownerUserId: userId, mockSeedForm: { workbookPath: path },
      realInterfaceForm: { id: this.nextId("DRV-PLACED"), name: path.split("/").pop() ?? path, tables: [table] },
    });
  }

  private sheetOf(workbook: HeldWorkbook, sheet: string): Map<string, CellValue> {
    const cells = workbook.sheets.get(sheet) ?? new Map<string, CellValue>();
    workbook.sheets.set(sheet, cells);
    return cells;
  }

  /** The file at this path in this user's own drive only (XW-01, XW-02). */
  public findByPath(userId: string, path: string): HeldWorkbook | undefined {
    return this.drives.get(userId)?.get(pathKey(path));
  }

  /** The file with this id in this user's own drive only. */
  public findById(userId: string, itemId: string): HeldWorkbook | undefined {
    return [...(this.drives.get(userId)?.values() ?? [])].find((workbook) => workbook.id === itemId);
  }

  /** Creates the blank workbook with its sheets `List` and `About`; undefined when the path is taken (XW-04). */
  public create(userId: string, path: string): HeldWorkbook | undefined {
    const drive = this.driveOf(userId);
    if (drive.has(pathKey(path))) return undefined;
    const workbook: HeldWorkbook = {
      id: this.nextId("DRV-NEW"), name: path.split("/").pop() ?? path, path, webUrl: `${WEB_ROOT}${encodeURI(path)}`,
      sheets: new Map(), tables: [], sessions: new Set(),
    };
    this.sheetOf(workbook, "List");
    this.sheetOf(workbook, "About");
    drive.set(pathKey(path), workbook);
    return workbook;
  }

  /** Opens a session on a file (XW-07); the id is unguessable. */
  public openSession(workbook: HeldWorkbook): string {
    const id = randomBytes(18).toString("base64url");
    workbook.sessions.add(id);
    return id;
  }

  public closeSession(workbook: HeldWorkbook, sessionId: string): boolean {
    return workbook.sessions.delete(sessionId);
  }

  /** Writes a block of values with its top left corner at the range's; the caller has checked the sizes agree. */
  public write(workbook: HeldWorkbook, sheet: string, range: CellRange, values: CellValue[][]): void {
    const cells = this.sheetOf(workbook, sheet);
    values.forEach((row, rowIndex) => row.forEach((value, columnIndex) => cells.set(cellKey(range.firstRow + rowIndex, range.firstColumn + columnIndex), value)));
  }

  /** Clears a range; a table that lies wholly inside it goes too, as clearing its cells and its header does. */
  public clear(workbook: HeldWorkbook, sheet: string, range: CellRange): void {
    const cells = this.sheetOf(workbook, sheet);
    for (let row = range.firstRow; row <= range.lastRow; row += 1) {
      for (let column = range.firstColumn; column <= range.lastColumn; column += 1) cells.delete(cellKey(row, column));
    }
    workbook.tables = workbook.tables.filter((table) => table.sheet !== sheet || !contains(range, table.range));
  }

  /** Makes a table of a range; undefined when it would overlap a table already on the sheet. */
  public addTable(workbook: HeldWorkbook, sheet: string, range: CellRange): HeldTable | undefined {
    if (workbook.tables.some((table) => table.sheet === sheet && overlaps(table.range, range))) return undefined;
    this.sheetOf(workbook, sheet);
    this.counter += 1;
    const table = { id: `TBL-${this.counter}`, name: `Table${this.counter}`, sheet, range };
    workbook.tables.push(table);
    return table;
  }

  /** A table by its name or its id. */
  public findTable(workbook: HeldWorkbook, nameOrId: string): HeldTable | undefined {
    return workbook.tables.find((table) => table.name === nameOrId || table.id === nameOrId);
  }

  /** The table's header names, in order; an empty header cell reads as `Column<n>`. */
  public columnsOf(workbook: HeldWorkbook, table: HeldTable): string[] {
    const cells = workbook.sheets.get(table.sheet);
    const names: string[] = [];
    for (let column = table.range.firstColumn; column <= table.range.lastColumn; column += 1) {
      const header = cells?.get(cellKey(table.range.firstRow, column));
      names.push(header === undefined || header === null || header === "" ? `Column${names.length + 1}` : String(header));
    }
    return names;
  }

  /** The table's data rows below the header; a cell never written reads as "". */
  public rowsOf(workbook: HeldWorkbook, table: HeldTable): CellValue[][] {
    const cells = workbook.sheets.get(table.sheet);
    const rows: CellValue[][] = [];
    for (let row = table.range.firstRow + 1; row <= table.range.lastRow; row += 1) {
      const values: CellValue[] = [];
      for (let column = table.range.firstColumn; column <= table.range.lastColumn; column += 1) values.push(cells?.get(cellKey(row, column)) ?? "");
      rows.push(values);
    }
    return rows;
  }

  /** Scenario seam: one table's header and rows exactly as held (a formula guard `'` is still in front). Not a route. */
  public tableOf(userId: string, path: string, tableName: string): { columns: string[]; rows: CellValue[][] } | undefined {
    const workbook = this.findByPath(userId, path);
    const table = workbook === undefined ? undefined : this.findTable(workbook, tableName);
    return workbook === undefined || table === undefined ? undefined : { columns: this.columnsOf(workbook, table), rows: this.rowsOf(workbook, table) };
  }

  /** What a test may see of a user's drive: ids, paths and counts, never a cell. */
  public summaryOf(userId: string): Array<{ id: string; path: string; tableCount: number; cellCount: number }> {
    return [...(this.drives.get(userId)?.values() ?? [])].map((workbook) => ({
      id: workbook.id, path: workbook.path, tableCount: workbook.tables.length,
      cellCount: [...workbook.sheets.values()].reduce((total, cells) => total + cells.size, 0),
    }));
  }

  public counts(): { fileCount: number; tableCount: number } {
    let fileCount = 0;
    let tableCount = 0;
    for (const drive of this.drives.values()) {
      fileCount += drive.size;
      for (const workbook of drive.values()) tableCount += workbook.tables.length;
    }
    return { fileCount, tableCount };
  }
}
