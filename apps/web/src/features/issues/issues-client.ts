// F-022 (FR-001, FR-002, FR-004, FR-005, FR-008, NFR-INT-06): the issue screens' client. It calls only the backend-for-frontend's
// issue doors. A write carries the user action's Idempotency-Key, reused by its retries, and the version it changes as If-Match.
import { queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import { asRead, libraryDoor } from "../message-library/library-door";
import type { IssueCardPage, IssueChange, IssueCreate, IssueLinkRequest, IssuePrefill, IssueView } from "./issues-types";

/** The list's four filters and its page. Only the ones given are sent. */
export interface IssueListQuery {
  issueType?: string;
  status?: string;
  stakeholderRole?: string;
  clientRole?: string;
  cursor?: string;
  pageSize?: number;
}

export interface IssuesClient {
  listIssues: (query: IssueListQuery) => Promise<IssueCardPage>;
  searchIssues: (keyword: string, cursor?: string) => Promise<IssueCardPage>;
  prefillIssueFromInteraction: (interaction: string) => Promise<IssuePrefill>;
  getIssue: (id: string) => Promise<IssueView>;
  createIssue: (idempotencyKey: string, body: IssueCreate) => Promise<IssueView>;
  updateIssue: (idempotencyKey: string, id: string, version: string, body: IssueChange) => Promise<IssueView>;
  linkToIssue: (idempotencyKey: string, id: string, link: IssueLinkRequest) => Promise<IssueView>;
}

export function createIssuesClient(options: BackendDoorOptions): IssuesClient {
  const send = libraryDoor("/api/v1/issues", options);
  const write = (key: string, method: string, path: string, body: unknown, ifMatch?: string) =>
    send(path, { method, headers: { "Idempotency-Key": key, ...(ifMatch === undefined ? {} : { "If-Match": ifMatch }) }, body });
  return {
    // A read's failure is F-013's problem, so the shared read hook shows its usual words; a write keeps the refusal's reason.
    listIssues: async (query) => (await asRead(send(queryText({ ...query }), { method: "GET" }))) as IssueCardPage,
    searchIssues: async (keyword, cursor) => (await asRead(send("/search", { method: "POST", body: { keyword, ...(cursor === undefined ? {} : { cursor }) } }))) as IssueCardPage,
    prefillIssueFromInteraction: async (interaction) => (await asRead(send(`/prefill${queryText({ interaction })}`, { method: "GET" }))) as IssuePrefill,
    getIssue: async (id) => (await asRead(send(`/${encodeURIComponent(id)}`, { method: "GET" }))) as IssueView,
    createIssue: async (key, body) => (await write(key, "POST", "", body)) as IssueView,
    updateIssue: async (key, id, version, body) => (await write(key, "PATCH", `/${encodeURIComponent(id)}`, body, version)) as IssueView,
    linkToIssue: async (key, id, link) => (await write(key, "POST", `/${encodeURIComponent(id)}/links`, link)) as IssueView,
  };
}
