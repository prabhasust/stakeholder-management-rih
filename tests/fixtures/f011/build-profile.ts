// Builds F-011 test profiles in memory: a copy of a synthetic fixture with one change.
// Anything a file must never hold (a region outside Australia, a secret shape) is made here, never stored (R-11).
import { readFileSync } from "node:fs";

export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export const FIXTURE_FOLDER = "tests/fixtures/f011";

export type FixtureName = "ust-internal" | "client";

/** Reads a fixture profile as a fresh object that the caller may change. */
export function loadFixture(name: FixtureName): JsonObject {
  return JSON.parse(readFileSync(`${FIXTURE_FOLDER}/${name}.profile.json`, "utf8")) as JsonObject;
}

export function loadReferences(name: FixtureName): JsonObject {
  return JSON.parse(readFileSync(`${FIXTURE_FOLDER}/references/${name}.references.json`, "utf8")) as JsonObject;
}

export function loadArtefacts(forMockHub = false): JsonObject {
  const file = forMockHub ? "artefacts.mock-hub.json" : "artefacts.json";
  return JSON.parse(readFileSync(`${FIXTURE_FOLDER}/${file}`, "utf8")) as JsonObject;
}

function segmentsOf(pointer: string): string[] {
  return pointer
    .split("/")
    .slice(1)
    .map((segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~"));
}

function parentOf(root: JsonValue, segments: string[]): { [key: string]: JsonValue } {
  let node = root;
  for (const segment of segments.slice(0, -1)) {
    node = (node as { [key: string]: JsonValue })[segment];
  }
  return node as { [key: string]: JsonValue };
}

/** Returns a copy of the profile with the value at the JSON pointer set (added if absent). */
export function setAt<T extends JsonObject>(profile: T, pointer: string, value: JsonValue): T {
  const copy = structuredClone(profile);
  const segments = segmentsOf(pointer);
  parentOf(copy, segments)[segments[segments.length - 1]] = value;
  return copy;
}

/** Returns a copy of the profile without the field at the JSON pointer. */
export function removeAt<T extends JsonObject>(profile: T, pointer: string): T {
  const copy = structuredClone(profile);
  const segments = segmentsOf(pointer);
  const parent = parentOf(copy, segments);
  const last = segments[segments.length - 1];
  if (Array.isArray(parent)) {
    parent.splice(Number(last), 1);
  } else {
    delete parent[last];
  }
  return copy;
}

/** Reads the repository's list of regions outside Australia, so the test set always equals it (SC-001). */
export function readNonAustralianRegions(): string[] {
  const source = readFileSync("governance/scripts/check_residency.py", "utf8");
  const block = source.slice(source.indexOf("NON_AUSTRALIAN_REGIONS = ["), source.indexOf("]", source.indexOf("NON_AUSTRALIAN_REGIONS = [")));
  return [...block.matchAll(/"([a-z0-9]+)"/g)].map((match) => match[1]);
}

/** Secret-shaped values, joined from parts so that no file holds one. Each has a marker that must never be echoed. */
export const SECRET_MARKER = "zq9x7k2m4v8n1b5c3w6y";

export function secretShapes(): Array<{ label: string; value: string }> {
  return [
    { label: "private key block", value: ["-----BEGIN ", "RSA PRIV", "ATE KEY-----"].join("") },
    { label: "account key", value: ["Account", "Key=", SECRET_MARKER, "=="].join("") },
    { label: "shared access key", value: ["SharedAccess", "Key=", SECRET_MARKER].join("") },
    { label: "shared access signature", value: ["SharedAccess", "Signature=", SECRET_MARKER].join("") },
    { label: "password assignment", value: ["Pass", "word=", SECRET_MARKER].join("") },
    { label: "pwd assignment", value: ["P", "wd=", SECRET_MARKER].join("") },
    { label: "connection string pairs", value: ["Server=", "alpha;", "Database=", SECRET_MARKER, ";"].join("") },
  ];
}

/** Names of properties that must be refused whatever they hold. */
export function secretPropertyNames(): string[] {
  return ["db" + "Password", "client" + "Secret", "storage" + "AccessKey", "vendor" + "ApiKey", "sql" + "ConnectionString", "sas" + "Token"];
}
