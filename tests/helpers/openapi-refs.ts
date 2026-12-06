// Follows `$ref`s inside and across OpenAPI files (F-013 T001, FR-030, FR-031).
// F-013's records contract reuses F-006's definitions by reference to another file, so a check that reads only one
// file at a time cannot see them. These helpers load a contract, follow a reference to wherever it lands (another
// file included), and give back a copy with every reference replaced by what it points to.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parse } from "yaml";

export type Json = Record<string, unknown>;

/** Where a reference landed: the file, the pointer inside it, and the value found there. */
export interface Landing {
  file: string;
  pointer: string;
  node: unknown;
}

const loadedFiles = new Map<string, Json>();

/** Reads and parses one YAML or JSON file once; later calls get the same parsed copy. */
export function loadContractFile(path: string): Json {
  const absolute = resolve(path);
  const cached = loadedFiles.get(absolute);
  if (cached) return cached;
  const document = parse(readFileSync(absolute, "utf8")) as Json;
  loadedFiles.set(absolute, document);
  return document;
}

function unescapePointerPart(part: string): string {
  return part.replaceAll("~1", "/").replaceAll("~0", "~");
}

/** The value at a JSON pointer such as `/components/schemas/Problem`, or undefined when there is none. */
export function valueAtPointer(document: unknown, pointer: string): unknown {
  if (pointer === "" || pointer === "/") return document;
  let node: unknown = document;
  for (const part of pointer.replace(/^\//, "").split("/").map(unescapePointerPart)) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Json)[part];
  }
  return node;
}

/**
 * Follows one reference written in `fromFile`, and any reference it lands on, until it reaches a value that is not
 * itself a reference. Throws, naming the reference, when a file or pointer does not exist.
 */
export function followRef(fromFile: string, reference: string): Landing {
  let file = resolve(fromFile);
  let current = reference;
  for (let hops = 0; hops < 20; hops += 1) {
    const [filePart, pointerPart = ""] = current.split("#");
    if (filePart !== "") file = resolve(dirname(file), filePart);
    const node = valueAtPointer(loadContractFile(file), pointerPart);
    if (node === undefined) throw new Error(`The reference ${reference} (from ${fromFile}) points to nothing.`);
    const next = (node as { $ref?: unknown } | null)?.$ref;
    if (typeof next !== "string") return { file, pointer: pointerPart, node };
    current = next;
  }
  throw new Error(`The reference ${reference} (from ${fromFile}) goes round in a loop.`);
}

/** The value itself, or, when it is a reference, what the reference lands on, with where it was found. */
export function resolveIn(file: string, value: unknown): Landing {
  const reference = (value as { $ref?: unknown } | null)?.$ref;
  if (typeof reference === "string") return followRef(file, reference);
  return { file: resolve(file), pointer: "", node: value };
}

/** A JSON Schema anchor name for a landing, so a recursive schema can point back at itself. */
function anchorFor(landing: Landing): string {
  const fileName = landing.file.replace(/^.*\//, "");
  return `r_${fileName}_${landing.pointer}`.replace(/[^A-Za-z0-9_.-]/g, "_");
}

/**
 * A copy of `value` (written in `file`) with every reference replaced by what it lands on, across files.
 *
 * A recursive schema (F-014's TreeNode: a node whose children are nodes) cannot be copied out in full, so the
 * reference that would start it again is written as `{ $ref: "#<anchor>" }` and the schema it points to gets that
 * `$anchor` (JSON Schema 2020). A validator then still follows the recursion, and a check that walks the copy sees
 * each schema once. Any other reference chain deeper than 50 is treated as a loop.
 */
export function dereference(file: string, value: unknown, depth = 0, expanding: Map<string, { recursive: boolean }> = new Map()): unknown {
  if (depth > 50) throw new Error(`References in ${file} go round in a loop.`);
  if (Array.isArray(value)) return value.map((item) => dereference(file, item, depth + 1, expanding));
  if (value === null || typeof value !== "object") return value;
  const reference = (value as { $ref?: unknown }).$ref;
  if (typeof reference === "string") {
    const landing = followRef(file, reference);
    const anchor = anchorFor(landing);
    const alreadyExpanding = expanding.get(anchor);
    if (alreadyExpanding) {
      alreadyExpanding.recursive = true;
      return { $ref: `#${anchor}` };
    }
    const mark = { recursive: false };
    expanding.set(anchor, mark);
    const copy = dereference(landing.file, landing.node, depth + 1, expanding);
    expanding.delete(anchor);
    return mark.recursive ? { $anchor: anchor, ...(copy as Json) } : copy;
  }
  const copy: Json = {};
  for (const [key, inner] of Object.entries(value)) copy[key] = dereference(file, inner, depth + 1, expanding);
  return copy;
}

/** Every operation of a contract with its method and path. */
export function operationsOf(document: Json): Array<{ method: string; path: string; operation: Json }> {
  const methods = ["get", "put", "post", "patch", "delete"];
  return Object.entries((document.paths ?? {}) as Record<string, Json>).flatMap(([path, item]) =>
    Object.entries(item)
      .filter(([method]) => methods.includes(method))
      .map(([method, operation]) => ({ method: method.toUpperCase(), path, operation: operation as Json })),
  );
}
