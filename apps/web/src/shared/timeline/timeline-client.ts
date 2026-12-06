// The web app's client for the timeline door (F-016 contracts/interaction-bff.openapi.yaml `getTimeline`; contracts/
// timeline-building-block.md TB-02). It follows the records client's rules (F-013 FR-024, NFR-INT-06):
// - It calls only the backend-for-frontend, on the app's own origin.
// - Every request carries the user's token and a new X-Request-Id.
// - The query is sent as a POST body, so a keyword typed as a filter stays out of the address and the logs.
// - A failure is thrown as the records client's `RecordsProblem`, whose kind comes from the problem's type.
import { newRequestId } from "../request-id";
import { problemFromReply, RecordsProblem } from "../records/records-client";

export type TimelineRecordType = "person" | "organisation";

export interface TimelineSubject {
  recordType: TimelineRecordType;
  recordId: string;
}

/** The filters the user chose. A filter that is not chosen is left out. */
export interface TimelineFilterValues {
  from?: string;
  to?: string;
  type?: string;
  role?: string;
  topic?: string;
  person?: string;
  owner?: string;
  q?: string;
}

export interface TimelineQuery {
  subject: TimelineSubject;
  filters?: TimelineFilterValues;
  pageSize?: number;
  cursor?: string;
}

/** One entry as the door returns it (contract TimelineEntry). */
export interface TimelineEntryView {
  kind: string;
  id: string;
  group: "overdue" | "upcoming" | "history";
  systemEntry: boolean;
  date: string;
  hasTime: boolean;
  type?: { code: string; name: string; retired: boolean };
  subject: string;
  status: { word: string; tone: "good" | "steady" | "cooling" | "risk" | "overdue" };
  people: Array<{
    id: string;
    displayName: string;
    organisationName: string | null;
    roles: Array<{ id: string; name: string; retired: boolean }>;
  }>;
  /** Null when the user may not see it. */
  summary: string | null;
  source: { sourceType: string } | null;
  path: string;
}

export interface TimelinePageView {
  entries: TimelineEntryView[];
  pageSize: number;
  nextCursor?: string;
  /** False only for an organisation with more people than the history covers. */
  rollUpComplete: boolean;
}

export interface TimelineClient {
  getTimeline: (query: TimelineQuery) => Promise<TimelinePageView>;
}

export interface TimelineClientOptions {
  getToken: () => Promise<string>;
  /** Called on a 401, so the app can clear its sign-in cache, as the records client does. */
  onNotSignedIn?: () => void;
  fetchImpl?: typeof fetch;
}

const TIMELINE_PATH = "/api/v1/timeline/query";

export function createTimelineClient(options: TimelineClientOptions): TimelineClient {
  const doFetch = options.fetchImpl ?? fetch;

  async function getTimeline(query: TimelineQuery): Promise<TimelinePageView> {
    // Only the properties the contract's TimelineQuery allows, and none that is empty.
    const body: Record<string, unknown> = { recordType: query.subject.recordType, recordId: query.subject.recordId };
    if (query.filters !== undefined && Object.keys(query.filters).length > 0) body.filters = query.filters;
    if (query.pageSize !== undefined) body.pageSize = query.pageSize;
    if (query.cursor !== undefined) body.cursor = query.cursor;

    const token = await options.getToken();
    let reply: Response;
    try {
      reply = await doFetch(TIMELINE_PATH, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "X-Request-Id": newRequestId(), "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch {
      throw new RecordsProblem("no_answer");
    }
    if (!reply.ok) {
      const problem = await problemFromReply(reply);
      if (problem.kind === "not_signed_in") options.onNotSignedIn?.();
      throw problem;
    }
    // A reply that is not a page is treated as a failure: nothing is shown as loaded.
    const page = (await reply.json().catch(() => undefined)) as Partial<TimelinePageView> | undefined;
    if (!page || !Array.isArray(page.entries)) throw new RecordsProblem("unavailable");
    return page as TimelinePageView;
  }

  return { getTimeline };
}
