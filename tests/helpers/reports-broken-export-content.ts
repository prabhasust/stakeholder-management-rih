// F-027 T072: the deliberately broken copy of export-content.ts that each sweep over the files is seen to catch.
// This module imports nothing that runs, on purpose: `vi.mock` loads it while export-content is still being loaded, so an
// import that led back to the hub would wait for itself for ever.
import type * as ExportContentModule from "../../services/bff/src/reports/export-content";

/** Words the broken copy adds to every file. Empty, as it starts, the real content is written. */
export const brokenWords: string[] = [];

/** What the hub last wrote a file from, so the other file types of the same request can be written from it. */
export const written: { content?: ExportContentModule.ExportContent } = {};

/** For `vi.mock` of export-content: the real module, which adds a table of `brokenWords` while there are any. */
export function breakableExportContent(real: typeof ExportContentModule): typeof ExportContentModule {
  return {
    ...real,
    exportContentOf: (shown, facts) => {
      const content = real.exportContentOf(shown, facts);
      const broken = { title: "Broken", columns: ["Words"], rows: brokenWords.map((word) => [word]) };
      written.content = brokenWords.length === 0 ? content : { ...content, tables: [...content.tables, broken] };
      return written.content;
    },
  };
}
