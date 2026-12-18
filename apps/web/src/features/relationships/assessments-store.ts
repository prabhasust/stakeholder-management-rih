// F-025 T055 (FR-017, FR-018, FR-008; CR-F025-03 part B): one read of a stakeholder's assessments for the whole record page.
// The pill on the roles line and the sections of the Summary tab are drawn in two places of F-014's page, and each read of
// this door writes one access-log entry (FR-008), so both take the same read: the first to appear asks, the second shares it.
// The read is dropped a moment after the last of them leaves, so a visit to the page later asks again and never shows a stale one.
// The hook that draws from it is `use-stakeholder-assessments.tsx`.
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import type { RelationshipClient, StakeholderAssessmentsView, StakeholderKind } from "./relationship-client";

export type AssessmentsRead =
  | { status: "loading" }
  | { status: "failed"; kind: ProblemKind }
  | { status: "ready"; view: StakeholderAssessmentsView };

interface Entry {
  read: AssessmentsRead;
  listeners: Set<() => void>;
  dropTimer?: ReturnType<typeof setTimeout>;
  /** Which request the latest answer belongs to: an answer to an older request is dropped. */
  request: number;
}

/** How long a read is kept after nothing shows it, so a page that redraws its parts shares one read. */
const KEEP_MILLISECONDS = 2000;
export const LOADING: AssessmentsRead = { status: "loading" };
const entries = new Map<string, Entry>();

export const keyOf = (kind: StakeholderKind, id: string) => `${kind}:${id}`;

function load(entry: Entry, client: RelationshipClient, kind: StakeholderKind, id: string): void {
  const request = entry.request + 1;
  entry.request = request;
  client.getStakeholderAssessments(kind, id).then(
    (view) => settle(entry, request, { status: "ready", view }),
    (problem: unknown) => settle(entry, request, { status: "failed", kind: problem instanceof RecordsProblem ? problem.kind : "unavailable" }),
  );
}

function settle(entry: Entry, request: number, read: AssessmentsRead): void {
  if (entry.request !== request) return;
  entry.read = read;
  entry.listeners.forEach((listener) => listener());
}

/** Starts showing the read of one stakeholder (asking for it if nobody has), and returns the way to stop. */
export function attachAssessments(client: RelationshipClient, kind: StakeholderKind, id: string, listener: () => void): () => void {
  const key = keyOf(kind, id);
  let entry = entries.get(key);
  if (entry === undefined) {
    entry = { read: LOADING, listeners: new Set(), request: 0 };
    entries.set(key, entry);
    load(entry, client, kind, id);
  }
  clearTimeout(entry.dropTimer);
  entry.listeners.add(listener);
  const mine = entry;
  return () => {
    mine.listeners.delete(listener);
    if (mine.listeners.size > 0) return;
    mine.dropTimer = setTimeout(() => { if (entries.get(key) === mine && mine.listeners.size === 0) entries.delete(key); }, KEEP_MILLISECONDS);
  };
}

/** What is known now: loading until the first answer. */
export function assessmentsNow(kind: StakeholderKind, id: string): AssessmentsRead {
  return entries.get(keyOf(kind, id))?.read ?? LOADING;
}

/** Asks again. What is shown stays until the new answer arrives, except a failed read, which shows loading again. */
export function reloadAssessments(client: RelationshipClient, kind: StakeholderKind, id: string): void {
  const entry = entries.get(keyOf(kind, id));
  if (entry === undefined) return;
  if (entry.read.status === "failed") settle(entry, entry.request, LOADING);
  load(entry, client, kind, id);
}

/** For tests: forgets every read. */
export function clearAssessmentReads(): void {
  for (const entry of entries.values()) clearTimeout(entry.dropTimer);
  entries.clear();
}
