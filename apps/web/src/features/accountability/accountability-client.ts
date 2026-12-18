// F-026 T033 (FR-013, FR-016, NFR-INT-06; contracts/accountability-bff.openapi.yaml): the accountability screens' client.
// It calls only the backend-for-frontend's three read doors, with the user's token and a new request id, and turns a
// failure into F-013's problem, so the screens show F-013's words (shared/records/backend-door.ts).
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import type { AccountabilityAddress } from "./accountability-paths";
import type { components } from "./accountability-types";

type Schemas = components["schemas"];
export type AccountabilityListPage = Schemas["AccountabilityPage"];
export type AccountabilityRowData = Schemas["AccountabilityRow"];
export type AccountabilityBoardReply = Schemas["AccountabilityBoard"];
export type OwnerChoices = Schemas["OwnerChoices"];

/** The filters every door takes: owner, stakeholder and its kind, role and status. */
export type AccountabilityFilters = Pick<AccountabilityAddress, "owner" | "stakeholder" | "stakeholderKind" | "role" | "status">;

/** What the list door takes besides the filters. */
export interface ListRequest extends AccountabilityFilters {
  arrange?: "owner" | "column";
  column?: AccountabilityAddress["column"];
  cursor?: string;
}

export interface AccountabilityClient {
  listItems: (request: ListRequest) => Promise<AccountabilityListPage>;
  getBoard: (filters: AccountabilityFilters) => Promise<AccountabilityBoardReply>;
  listOwners: () => Promise<OwnerChoices>;
}

/** Only the filters given are sent. */
const filterValues = (filters: AccountabilityFilters) => ({
  owner: filters.owner, stakeholder: filters.stakeholder, stakeholderKind: filters.stakeholderKind, role: filters.role, status: filters.status,
});

export function createAccountabilityClient(options: BackendDoorOptions): AccountabilityClient {
  const send = backendDoor("/api/v1/accountability", options);
  const get = (path: string) => send(path, { method: "GET" });
  return {
    listItems: async (request) => (await get(queryText({ ...filterValues(request), arrange: request.arrange, column: request.column, cursor: request.cursor }))) as AccountabilityListPage,
    getBoard: async (filters) => (await get(`/board${queryText(filterValues(filters))}`)) as AccountabilityBoardReply,
    listOwners: async () => (await get("/owners")) as OwnerChoices,
  };
}
