// F-024 T062 (TS-11 unit part; FR-006, NFR-SEC-D08, NFR-AI-08): the hub never opens a stored file's contents.
// - No module of the document feature, backend or web, imports a parser of file formats (PDF, Office, zip, images).
// - The only code that reads a file's bytes back from the document store is the content door (through the gateway),
//   which passes them on.
// Each check is first proved on a planted source, so the scan is shown able to fail.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** The document feature's own code: the backend modules and doors, and the web feature folder. */
const FEATURE_FOLDERS = ["services/bff/src/documents", "apps/web/src/features/documents"];
const DOOR_FILES = ["services/bff/src/api/document-doors.ts", "services/bff/src/api/document-door-call.ts", "services/bff/src/api/document-door-registry.ts"];
const WRITE_DOOR_PATTERN = /^services\/bff\/src\/api\/document-.*\.ts$/;

/** Packages that read the inside of a file format. Any of them in the feature would mean the hub parses uploads. */
const PARSER_PACKAGES = [
  "pdf-parse", "pdfjs-dist", "pdf-lib", "mammoth", "docx", "xlsx", "exceljs", "jszip", "adm-zip", "yauzl", "unzipper",
  "officeparser", "textract", "sharp", "jimp", "file-type", "word-extractor", "pptx-parser", "node-unrar-js",
];

interface Source { path: string; text: string }

function sourcesUnder(folder: string): Source[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return sourcesUnder(path);
    return /\.(ts|tsx)$/.test(name) ? [{ path, text: readFileSync(path, "utf8") }] : [];
  });
}

function featureSources(): Source[] {
  const apiFolder = "services/bff/src/api";
  const doors = readdirSync(apiFolder).map((name) => join(apiFolder, name)).filter((path) => WRITE_DOOR_PATTERN.test(path) || DOOR_FILES.includes(path));
  return [...FEATURE_FOLDERS.flatMap(sourcesUnder), ...doors.map((path) => ({ path, text: readFileSync(path, "utf8") }))];
}

/** The parser packages a source imports or requires (a package name, or a path inside one). */
function parserImportsOf(source: Source): string[] {
  const named = [...source.text.matchAll(/(?:from\s+|import\s*\(\s*|require\s*\(\s*)["']([^"']+)["']/g)].map((match) => match[1]);
  return named.filter((name) => PARSER_PACKAGES.some((parser) => name === parser || name.startsWith(`${parser}/`)));
}

/** Calls that fetch a stored file's bytes. Allowed only in the content door. */
function contentReadsOf(source: Source): string[] {
  return [...source.text.matchAll(/\.(downloadDocument|getPreAuthenticatedContent|getItemContent)\(/g)].map((match) => `${source.path} ${match[1]}`);
}

describe("TS-11 the scans can fail (planted sources)", () => {
  it("fr_006 a planted parser import is found, in each form", () => {
    expect(parserImportsOf({ path: "planted.ts", text: 'import pdf from "pdf-parse";' })).toEqual(["pdf-parse"]);
    expect(parserImportsOf({ path: "planted.ts", text: 'const zip = await import("jszip");' })).toEqual(["jszip"]);
    expect(parserImportsOf({ path: "planted.ts", text: 'const { readFile } = require("xlsx/dist/xlsx.full.min");' })).toEqual(["xlsx/dist/xlsx.full.min"]);
    expect(parserImportsOf({ path: "planted.ts", text: 'import { join } from "node:path";' })).toEqual([]);
  });

  it("fr_006 a planted read of a file's bytes is found", () => {
    expect(contentReadsOf({ path: "planted.ts", text: "const bytes = await files.downloadDocument(ref);" })).toEqual(["planted.ts downloadDocument"]);
  });
});

describe("TS-11 the document feature opens no file (FR-006, NFR-SEC-D08)", () => {
  it("fr_006 the feature has code to scan", () => {
    expect(featureSources().length).toBeGreaterThan(15);
  });

  it("fr_006 no module of the feature imports a parser of file formats", () => {
    expect(featureSources().flatMap((source) => parserImportsOf(source).map((name) => `${source.path} ${name}`))).toEqual([]);
  });

  it("fr_006 only the content door reads a file's bytes, and only once", () => {
    // The gateway passes the content door's call on to the document store as the user; it is the same one path.
    expect(featureSources().flatMap(contentReadsOf).sort()).toEqual([
      "services/bff/src/api/document-doors.ts downloadDocument",
      "services/bff/src/documents/documents-gateway.ts downloadDocument",
    ]);
    const door = readFileSync("services/bff/src/api/document-doors.ts", "utf8");
    const start = door.indexOf("export async function openDocumentContentDoor");
    expect(start).toBeGreaterThan(-1);
    expect(door.indexOf(".downloadDocument(")).toBeGreaterThan(start);
  });
});
