// The commitment screens' addresses (F-021 UI-02). Only a record id goes in an address; a typed keyword never does.
// Each screen task adds its own address here: the form (S-4) first, then the list, board, page and removed list.
export const COMMITMENTS_PATH = "/my-commitments";
export const NEW_COMMITMENT_PATH = "/my-commitments/new";

export const REMOVED_COMMITMENTS_PATH = "/my-commitments/removed";

export const commitmentPathOf = (id: string) => `/my-commitments/${id}`;
export const editCommitmentPathOf = (id: string) => `/my-commitments/${id}/edit`;

const COMMITMENT_PATH = /^\/my-commitments\/([0-9a-f-]{36})(\/edit)?$/i;

export type CommitmentAddress = { page: "list" } | { page: "new" } | { page: "removed" } | { page: "record"; id: string } | { page: "edit"; id: string };

/** Which commitment screen an address shows, or undefined when there is none there (the shell's not found). */
export function commitmentPageOf(path: string): CommitmentAddress | undefined {
  if (path === COMMITMENTS_PATH) return { page: "list" };
  if (path === NEW_COMMITMENT_PATH) return { page: "new" };
  if (path === REMOVED_COMMITMENTS_PATH) return { page: "removed" };
  const commitment = COMMITMENT_PATH.exec(path);
  if (commitment === null) return undefined;
  return commitment[2] === undefined ? { page: "record", id: commitment[1] } : { page: "edit", id: commitment[1] };
}
