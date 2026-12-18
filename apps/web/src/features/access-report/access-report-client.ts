// The one call the Access report page makes (F-034 FR-035, CR-07; NFR-INT-06): F-008's door `GET /bff/v1/security/access-report`, on
// the app's own origin, with the signed-in user's token and a new request id sent as `X-Correlation-Id` (F-008's door names a
// request by it). It is a read and nothing else: the page has no export and calls no other door.
// F-008 answers a refused period with `bad_request`, an English title and no code, so the title is kept on the problem (`detail`)
// for the page to map to words; every other failure is the hub's usual problem kind.
import { newRequestId } from "../../shared/request-id";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { problemFromReply, RecordsProblem } from "../../shared/records/records-client";

/** One request as F-008's report lists it (elevation-api ElevationRequestView). */
export interface AccessReportEntry {
  requestId: string;
  requesterId: string;
  approverId?: string;
  role: string;
  scopesOpened: string[];
  levelsOpened: string[];
  reason: string;
  requestedMinutes: number;
  submittedAt: string;
  outcome: string;
  refusalCode?: string;
  actualStart?: string;
  approvedEnd?: string;
  actualEnd?: string;
  endReason?: string;
}

export interface AccessReportPage { from: string; to: string; entries: AccessReportEntry[]; nextPageToken?: string }
export interface AccessReportQuery { from: string; to: string; pageToken?: string }

/** The most entries one page holds; the page asks for it and the door allows up to 200. */
export const REPORT_PAGE_SIZE = 50;
const ADDRESS = "/bff/v1/security/access-report";

/** The report reader over the sign-in client, as every feature client is made. */
export function createAccessReportReader(options: BackendDoorOptions): (query: AccessReportQuery) => Promise<AccessReportPage> {
  const doFetch = options.fetchImpl ?? fetch;
  return async (query) => {
    const token = await options.getToken();
    const params = new URLSearchParams({ from: query.from, to: query.to, pageSize: String(REPORT_PAGE_SIZE) });
    if (query.pageToken !== undefined) params.set("pageToken", query.pageToken);
    let reply: Response;
    try {
      reply = await doFetch(`${ADDRESS}?${params.toString()}`, { method: "GET", headers: { Authorization: `Bearer ${token}`, "X-Correlation-Id": newRequestId() } });
    } catch {
      throw new RecordsProblem("no_answer");
    }
    if (!reply.ok) {
      const title = await reply.clone().json().then((body: { title?: unknown }) => (typeof body.title === "string" ? body.title : undefined), () => undefined);
      const problem = await problemFromReply(reply);
      if (problem.kind === "not_signed_in") options.onNotSignedIn?.();
      // F-008's period refusals carry no code: the title is the only thing that tells them apart.
      throw problem.kind === "bad_request" ? new RecordsProblem("bad_request", problem.field, undefined, title) : problem;
    }
    return (await reply.json().catch(() => { throw new RecordsProblem("unavailable"); })) as AccessReportPage;
  };
}
