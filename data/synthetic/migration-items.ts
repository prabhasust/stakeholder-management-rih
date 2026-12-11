// F-033 T023 (FR-050, FR-051, FR-052; CR-F033-06 D): the ARIA extract CSV files (content type 19) and the scripted session
// transcript (content type 20), as the text of files. They are written under data/synthetic/generated/migration/ and
// are never pack items, never in the records seed and never in a mock seed (NFR-DAT-07). The rows come from the case
// table in migration-answer-key.ts, so the files and the key cannot disagree.
import { ariaFiles, TRANSCRIPT_FILE, TRANSCRIPT_LINES, withCastNames } from "./migration-answer-key";
import type { CastPerson, OrganisationReference } from "./register-items";

/** A cell is quoted when it holds a comma, a quote or a line break; a quote inside is doubled (RFC 4180). */
function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export interface MigrationFile { name: string; text: string }

/** The three ARIA CSV files and the transcript. Every file carries the SIMULATED DATA marker; names come from the screened cast. */
export function createMigrationFiles(cast: readonly CastPerson[], organisations: readonly OrganisationReference[]): MigrationFile[] {
  const csvFiles = ariaFiles(cast, organisations).map((file): MigrationFile => ({
    name: file.file,
    text: `${[file.headers.map(csvCell).join(","), ...file.rows.map((row) => file.headers.map((header) => csvCell(row.cells[header] ?? "")).join(","))].join("\n")}\n`,
  }));
  const transcript = TRANSCRIPT_LINES.map((line) => withCastNames(line, cast));
  return [...csvFiles, { name: TRANSCRIPT_FILE, text: `${transcript.join("\n")}\n` }];
}
