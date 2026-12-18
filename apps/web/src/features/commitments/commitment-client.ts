// F-021 T032 (FR-001, FR-034, NFR-INT-06; contracts/commitment-bff.openapi.yaml): the commitment screens' client. It calls only the
// backend-for-frontend's commitment doors. A write carries the user action's Idempotency-Key, reused by its retries, and the
// version it changes as If-Match. Each screen task adds the doors it reads.
import { backendDoor, queryText } from "../../shared/records/backend-door";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import type { components } from "./commitment-types";

type Schemas = components["schemas"];
export type CommitmentRecordView = Schemas["CommitmentRecordView"];
export type CommitmentCreate = Schemas["CommitmentCreate"];
export type CommitmentChange = Schemas["CommitmentChange"];
export type HubUserRef = Schemas["HubUserRef"];
export type CommitmentRow = Schemas["CommitmentRow"];
export type CommitmentPage = Schemas["CommitmentPage"];
export type CommitmentBoard = Schemas["CommitmentBoard"];
export type BoardColumnName = Schemas["BoardColumn"];
export type CommitmentSummary = Schemas["MyCommitmentsSummary"];
export type RemovedCommitment = Schemas["RemovedCommitment"];
export type RemovedCommitmentPage = Schemas["RemovedCommitmentPage"];

/** The list's filters and the board's (listCommitments, getCommitmentBoard). Only the ones given are sent. */
export interface CommitmentFilters {
  owner?: string;
  status?: "open" | "closed" | "all" | "in-progress" | "done" | "cancelled";
  dueState?: "overdue" | "due-soon";
  madeBy?: "client" | "stakeholder";
  dueFrom?: string;
  dueTo?: string;
  role?: string;
  column?: BoardColumnName;
  q?: string;
  sort?: "due-date" | "title";
}

export interface CommitmentListQuery extends CommitmentFilters {
  cursor?: string;
  pageSize?: number;
}

/** One write to a commitment door: its path under `/api/v1/commitments`, method, body and the version it changes, if any. */
export interface CommitmentWrite {
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  body?: unknown;
  ifMatch?: string;
}

export interface CommitmentClient {
  getCommitment: (id: string) => Promise<CommitmentRecordView>;
  listCommitments: (query: CommitmentListQuery) => Promise<CommitmentPage>;
  /** The board takes the list's filters except the status, the column, the sort and the paging. */
  getCommitmentBoard: (filters: Omit<CommitmentFilters, "status" | "column" | "sort">) => Promise<CommitmentBoard>;
  listRemovedCommitments: (query: { cursor?: string }) => Promise<RemovedCommitmentPage>;
  /** Home's hero count and "Due soon" card (getMyCommitmentsSummary). */
  getMyCommitmentsSummary: () => Promise<CommitmentSummary>;
  sendWrite: (idempotencyKey: string, write: CommitmentWrite) => Promise<unknown>;
}

export function createCommitmentClient(options: BackendDoorOptions): CommitmentClient {
  const send = backendDoor("/api/v1/commitments", options);
  const get = (path: string) => send(path, { method: "GET" });
  return {
    getCommitment: async (id) => (await get(`/${encodeURIComponent(id)}`)) as CommitmentRecordView,
    listCommitments: async (query) => (await get(queryText({ ...query }))) as CommitmentPage,
    getCommitmentBoard: async (filters) => (await get(`/board${queryText({ ...filters })}`)) as CommitmentBoard,
    listRemovedCommitments: async (query) => (await get(`/removed${queryText({ ...query })}`)) as RemovedCommitmentPage,
    getMyCommitmentsSummary: async () => (await get("/mine/summary")) as CommitmentSummary,
    sendWrite: (idempotencyKey, write) => {
      const headers: Record<string, string> = { "Idempotency-Key": idempotencyKey };
      if (write.ifMatch !== undefined) headers["If-Match"] = write.ifMatch;
      return send(write.path, { method: write.method, headers, body: write.body });
    },
  };
}
