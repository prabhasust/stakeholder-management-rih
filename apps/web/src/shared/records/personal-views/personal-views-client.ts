// F-027 FR-021: the browser's calls to the personal-view doors (contracts/reports-bff.openapi.yaml). A change carries
// the user action's Idempotency-Key and, for a stored view, its version as If-Match.
import { backendDoor, queryText, type BackendDoorOptions } from "../backend-door";

export interface SavedFilter {
  name: string;
  value: string;
  /** Set when `value` is a record id: the table it names, so the hub re-checks the record each time the view opens. */
  recordTable?: string;
}

export interface PersonalView {
  id: string;
  version: string;
  listId: string;
  name: string;
  filters: SavedFilter[];
  chartColumn: string | null;
}

export interface OpenedView {
  view: PersonalView;
  /** True when a saved value was left out because the user may no longer open the record it names. */
  someValuesUnavailable: boolean;
}

export interface PersonalViewsClient {
  list: (listId: string) => Promise<PersonalView[]>;
  get: (id: string) => Promise<OpenedView>;
  create: (values: Omit<PersonalView, "id" | "version">, idempotencyKey: string) => Promise<PersonalView>;
  update: (id: string, version: string, changes: Partial<Pick<PersonalView, "name" | "chartColumn">>, idempotencyKey: string) => Promise<PersonalView>;
  remove: (id: string, version: string, idempotencyKey: string) => Promise<void>;
}

export function createPersonalViewsClient(signIn: BackendDoorOptions): PersonalViewsClient {
  const send = backendDoor("/api/v1/personal-views", signIn);
  const one = (id: string) => `/${encodeURIComponent(id)}`;
  const changing = (idempotencyKey: string, version: string) => ({ "Idempotency-Key": idempotencyKey, "If-Match": version });
  return {
    list: async (listId) => ((await send(queryText({ listId }), { method: "GET" })) as { views: PersonalView[] }).views,
    get: async (id) => (await send(one(id), { method: "GET" })) as OpenedView,
    create: async (values, key) => (await send("", { method: "POST", headers: { "Idempotency-Key": key }, body: values })) as PersonalView,
    update: async (id, version, changes, key) => (await send(one(id), { method: "PATCH", headers: changing(key, version), body: changes })) as PersonalView,
    remove: async (id, version, key) => {
      await send(one(id), { method: "DELETE", headers: changing(key, version) });
    },
  };
}
