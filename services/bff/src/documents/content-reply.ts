// F-024 T044 (FR-006, FR-015, NFR-SEC-D08; threat model T-05, T-06): what the content door sends with a file's bytes.
// The hub never reads or renders a file (FR-006), so the safety is in the headers and in what is never served:
// - Content-Security-Policy sandbox: an opened file runs no script and reaches nothing, whatever it holds.
// - X-Content-Type-Options nosniff: the browser keeps the stated type and does not guess a riskier one.
// - Cache-Control no-store: no copy is kept on the way (FR-002).
// - The file name goes in Content-Disposition only as a percent-encoded `filename*`, so quotes or line breaks in a
//   stored name cannot add a header or a second name. A plain fallback `filename` keeps safe characters only.
import { DENIED_EXTENSIONS } from "./document-settings";

export type Disposition = "inline" | "attachment";

/** The most characters of Content-Disposition the contract allows. */
const MOST_DISPOSITION_CHARACTERS = 300;

/** Whether a file of this name may be served at all: never one with a deny-listed extension, in any letter case. */
export function mayServeFile(fileName: string): boolean {
  const extension = fileName.includes(".") ? fileName.slice(fileName.lastIndexOf(".") + 1).toLowerCase() : "";
  return !DENIED_EXTENSIONS.includes(extension);
}

function dispositionOf(fileName: string, disposition: Disposition): string {
  const fallback = fileName.replace(/[^A-Za-z0-9._ -]/g, "_").slice(0, 100);
  const full = `${disposition}; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
  // A name too long to encode in full is sent with the plain fallback only.
  return full.length <= MOST_DISPOSITION_CHARACTERS ? full : `${disposition}; filename="${fallback}"`;
}

/**
 * The stored types a file is sent with as they are, so a PDF or a text file can open in the browser. Any other type,
 * markup above all, is sent as plain bytes (`application/octet-stream`).
 */
const TYPES_SENT_AS_STORED: readonly string[] = [
  "application/pdf", "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
];

/** The headers sent with every file, open or download. `storedType` is the type the document store gives. */
export function contentReplyHeaders(fileName: string, disposition: Disposition, storedType = ""): Record<string, string> {
  const mediaType = storedType.split(";")[0].trim().toLowerCase();
  return {
    "content-type": TYPES_SENT_AS_STORED.includes(mediaType) ? mediaType : "application/octet-stream",
    "content-disposition": dispositionOf(fileName, disposition),
    "content-security-policy": "sandbox",
    "x-content-type-options": "nosniff",
    "cache-control": "no-store",
  };
}
