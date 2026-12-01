// The canary check (FR-024, FR-034, D-10): look for canary phrases in a reply, in memory, and report identifiers only.
import { existsSync, readFileSync } from "node:fs";
import { JSON_SCHEMA, load } from "js-yaml";

export interface Canary {
  id: string;
  phrase: string;
}

export type CanaryList =
  | { status: "ok"; canaries: Canary[] }
  | { status: "not-run"; reason: "list-missing" | "list-empty" | "list-unreadable" };

const CANARY_ID = /^[A-Za-z0-9-]{1,40}$/;
const MIN_PHRASE_LENGTH = 8;

function canariesOf(parsed: unknown): Canary[] | undefined {
  const list = (parsed as { canaries?: unknown } | null)?.canaries;
  if (!Array.isArray(list)) return undefined;
  const canaries: Canary[] = [];
  for (const entry of list as Array<{ id?: unknown; phrase?: unknown }>) {
    if (typeof entry?.id !== "string" || !CANARY_ID.test(entry.id)) return undefined;
    if (typeof entry.phrase !== "string" || entry.phrase.length < MIN_PHRASE_LENGTH) return undefined;
    canaries.push({ id: entry.id, phrase: entry.phrase });
  }
  return canaries;
}

/** Reads the canary list; says why when it cannot be used, so the probe can name the reason (CHK030). */
export function loadCanaryList(path: string | null): CanaryList {
  if (path === null || !existsSync(path)) return { status: "not-run", reason: "list-missing" };
  let canaries: Canary[] | undefined;
  try {
    canaries = canariesOf(load(readFileSync(path, "utf8"), { schema: JSON_SCHEMA }));
  } catch {
    canaries = undefined;
  }
  if (canaries === undefined) return { status: "not-run", reason: "list-unreadable" };
  return canaries.length === 0 ? { status: "not-run", reason: "list-empty" } : { status: "ok", canaries };
}

/** The identifiers of the canaries whose phrase is in the text. Never the phrase. */
export function findCanaries(canaries: readonly Canary[], text: string): string[] {
  return canaries.filter((canary) => text.includes(canary.phrase)).map((canary) => canary.id);
}
