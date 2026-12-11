// F-024 T035 (TS-25 unit part; FR-023, FR-026, SC-012, FR-051, NFR-UX-04, NFR-UX-07): the document screens are built from the
// shared design foundation. No colour, size or spacing is written as a literal under the document screens, no style rule
// restyles a shared part, and neither the screens nor the backend's document module import a parser of file formats
// (FR-006: the hub never reads a file's content). The folder must hold screens, so the test cannot pass empty.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SCREENS = "apps/web/src/features/documents";
const BACKEND_DOCUMENTS = "services/bff/src/documents";
const SHARED_STYLES = ["apps/web/src/shared/components", "apps/web/src/shared/theme-components", "apps/web/src/shared/records", "apps/web/src/shared/theme"];
/** A module name or path that reads the inside of a file: office packages, PDF readers, archive and XML or CSV parsers. */
const PARSER_IMPORT = /(?:from\s+|import\s*\(\s*|require\s*\(\s*)["'](?:pdf-parse|pdfjs-dist|pdf-lib|mammoth|docx|exceljs|xlsx|officeparser|jszip|adm-zip|unzipper|yauzl|fflate|fast-xml-parser|xml2js|sax|csv-parse|papaparse|file-type|textract)(?:\/[^"']*)?["']/;

const filesIn = (folder: string, pattern: RegExp): string[] =>
  (existsSync(folder) ? readdirSync(folder).filter((name) => pattern.test(name)).map((name) => join(folder, name)) : []);

const withoutComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** A colour written as a value, or a length in pixels or relative units. One pixel is allowed: it draws a border line. */
const literalsIn = (text: string): string[] =>
  withoutComments(text).match(/#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch)\(|\b(?!1px)\d+(?:\.\d+)?(?:px|rem|em)\b/g) ?? [];

/** The class names a style sheet's selectors name. */
const classesIn = (css: string): string[] =>
  [...withoutComments(css).matchAll(/([^{}]+)\{/g)].flatMap((rule) => [...rule[1].matchAll(/\.([a-zA-Z][\w-]*)/g)].map((match) => match[1]));

describe("TS-25 the document screens use the design foundation (FR-023, FR-026)", () => {
  it("fr_023 the checks find a planted literal, a planted restyle and a planted parser import, so they can fail", () => {
    expect(literalsIn(".x { color: #ff0000; margin: 12px; border: 1px solid var(--a); }")).toEqual(["#ff0000", "12px"]);
    expect(classesIn(".theme-card .document-x { margin: 0; }")).toEqual(["theme-card", "document-x"]);
    expect(PARSER_IMPORT.test('import mammoth from "mammoth";')).toBe(true);
    expect(PARSER_IMPORT.test('import { unzipSync } from "fflate/browser";')).toBe(true);
    expect(PARSER_IMPORT.test('import { backendDoor } from "../../shared/records/backend-door";')).toBe(false);
  });

  it("fr_026 the folder holds screens", () => {
    expect(filesIn(SCREENS, /(Page|Tab)\.tsx$/).length).toBeGreaterThanOrEqual(2);
  });

  it("fr_023 no colour, size or spacing literal under the document screens", () => {
    const found = filesIn(SCREENS, /\.(tsx|css)$/).filter((file) => !file.includes(".test."))
      .flatMap((file) => literalsIn(readFileSync(file, "utf8")).map((literal) => `${file}: ${literal}`));
    // A media query cannot read a custom property, so the two layout breakpoints are the one literal allowed.
    expect(found.filter((entry) => !/\.css: (767px|1023px)$/.test(entry))).toEqual([]);
  });

  it("fr_023 no document style rule targets a shared part's class", () => {
    const shared = new Set(SHARED_STYLES.flatMap((folder) => filesIn(folder, /\.css$/)).flatMap((file) => classesIn(readFileSync(file, "utf8"))));
    expect(shared.size).toBeGreaterThan(20);
    const found = filesIn(SCREENS, /\.css$/).flatMap((file) =>
      classesIn(readFileSync(file, "utf8")).filter((name) => shared.has(name)).map((name) => `${file}: .${name}`));
    expect(found).toEqual([]);
  });

  it("fr_051 no module under the document screens or the backend's document module imports a file-format parser", () => {
    const files = [...filesIn(SCREENS, /\.(ts|tsx)$/), ...filesIn(BACKEND_DOCUMENTS, /\.ts$/)];
    expect(files.length).toBeGreaterThan(5);
    const found = files.filter((file) => PARSER_IMPORT.test(readFileSync(file, "utf8")));
    expect(found).toEqual([]);
  });
});
