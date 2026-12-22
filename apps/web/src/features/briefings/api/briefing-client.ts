// F-030 T033 (FR-026, NFR-INT-06; contracts/briefing-bff.openapi.yaml): the Briefings screens' only way to the network. It calls the
// backend-for-frontend's doors with the user's token and a new request id for each user action, and turns a failure into F-013's problem,
// so the screens show F-013's words. Nothing a door returns is kept here: the pack and its seal live in the page's memory (FR-018).
import { newRequestId } from "../../../shared/request-id";
import { backendDoor, queryText, type BackendDoorOptions } from "../../../shared/records/backend-door";
import { problemFromReply, RecordsProblem } from "../../../shared/records/records-client";
import type { components } from "../briefing-types";

type Schemas = components["schemas"];
export type BriefingPack = Schemas["BriefingPack"];
export type BriefingSection = Schemas["Section"];
export type BriefingLine = Schemas["Line"];
export type BriefingCitation = Schemas["Citation"];
export type TimeFrame = Schemas["TimeFrame"];
export type MeetingList = Schemas["MeetingList"];
export type IssueChoices = Schemas["IssueChoices"];
export type SubjectKind = Schemas["BriefingPack"]["subject"]["kind"];

export interface GenerateInput { kind: SubjectKind; id: string; timeFrame: TimeFrame; roleIds: string[] }
export interface ExportedFile { blob: Blob; fileName: string }

export interface BriefingClient {
  generate: (input: GenerateInput) => Promise<BriefingPack>;
  listMeetings: () => Promise<MeetingList>;
  listIssues: (text?: string) => Promise<IssueChoices>;
  markReviewed: (seal: string) => Promise<BriefingPack>;
  actOnAiLine: (request: { seal: string; lineId: string; action: "confirm" | "edit" | "remove"; text?: string }) => Promise<BriefingPack>;
  exportPack: (request: { seal: string; format: "docx" | "pdf"; confirmedTexts: Array<{ lineId: string; text: string }> }) => Promise<ExportedFile>;
}

const BASE = "/api/v1/briefings";

export function createBriefingClient(options: BackendDoorOptions): BriefingClient {
  const send = backendDoor(BASE, options);
  const doFetch = options.fetchImpl ?? fetch;
  return {
    generate: async (input) => (await send("", { method: "POST", body: { subject: { kind: input.kind, id: input.id }, timeFrame: input.timeFrame, roleIds: input.roleIds } })) as BriefingPack,
    listMeetings: async () => (await send("/meetings", { method: "GET" })) as MeetingList,
    listIssues: async (text) => (await send(`/issues${queryText({ text })}`, { method: "GET" })) as IssueChoices,
    markReviewed: async (seal) => (await send("/reviews", { method: "POST", body: { seal } })) as BriefingPack,
    actOnAiLine: async (request) => (await send("/ai-line-actions", { method: "POST", headers: { "Idempotency-Key": newRequestId() }, body: request })) as BriefingPack,
    // A file is bytes, not JSON, so it is fetched here with the same token, request id and key as the other doors.
    exportPack: async (request) => {
      const token = await options.getToken();
      let reply: Response;
      try {
        reply = await doFetch(`${BASE}/exports`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "X-Request-Id": newRequestId(), "Idempotency-Key": newRequestId(), "Content-Type": "application/json" },
          body: JSON.stringify(request),
        });
      } catch {
        throw new RecordsProblem("no_answer");
      }
      if (!reply.ok) {
        const problem = await problemFromReply(reply);
        if (problem.kind === "not_signed_in") options.onNotSignedIn?.();
        throw problem;
      }
      const disposition = reply.headers.get("content-disposition") ?? "";
      const named = /filename="?([^";]+)"?/.exec(disposition)?.[1];
      return { blob: await reply.blob(), fileName: named ?? `briefing.${request.format}` };
    },
  };
}
