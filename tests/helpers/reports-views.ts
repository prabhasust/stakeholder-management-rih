// F-027: calling the five personal-view routes as one of the fixed viewers.
import { randomUUID } from "node:crypto";
import { FIXED_VIEWERS, type ViewerKey } from "../../data/synthetic/reports-answer-key";
import { sendRequest, type TestResponse } from "./identity-mock-harness";
import type { ReportsSystem } from "./reports-system";

export const PERSONAL_VIEWS = "/api/v1/personal-views";
export const LIST_ID = "register-stakeholders";

export interface SavedFilter { name: string; value: string; recordTable?: string }
export interface PersonalViewBody { id: string; version: string; listId: string; name: string; filters: SavedFilter[]; chartColumn: string | null }

export interface CallOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  /** The If-Match header; left out when not given. */
  version?: string;
  /** The Idempotency-Key of a write; a fresh one unless the test repeats one. */
  key?: string;
}

export async function callViews(hub: ReportsSystem, viewer: ViewerKey, path: string, options: CallOptions = {}): Promise<TestResponse> {
  const { method = "GET", body, version, key = randomUUID() } = options;
  const token = await hub.system.tokenFor(FIXED_VIEWERS[viewer]);
  return sendRequest(hub.system.certificate, `${hub.system.addresses.backend}${PERSONAL_VIEWS}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`, "x-request-id": randomUUID(),
      ...(method === "GET" ? {} : { "idempotency-key": key }),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(version === undefined ? {} : { "if-match": version }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const newView = (name: string, filters: SavedFilter[] = [{ name: "status", value: "active" }], chartColumn: string | null = null) =>
  ({ listId: LIST_ID, name, filters, chartColumn });

export const createView = (hub: ReportsSystem, viewer: ViewerKey, body: unknown, key?: string) =>
  callViews(hub, viewer, "", { method: "POST", body, key });

/** A view that must be saved. */
export async function savedView(hub: ReportsSystem, viewer: ViewerKey, body: unknown): Promise<PersonalViewBody> {
  const reply = await createView(hub, viewer, body);
  if (reply.status !== 201) throw new Error(`The view was not saved: ${reply.status} ${reply.text}`);
  return reply.json() as PersonalViewBody;
}

export async function viewNames(hub: ReportsSystem, viewer: ViewerKey): Promise<string[]> {
  const reply = await callViews(hub, viewer, `?listId=${LIST_ID}`);
  if (reply.status !== 200) throw new Error(`The views were not listed: ${reply.status} ${reply.text}`);
  return (reply.json() as { views: PersonalViewBody[] }).views.map((view) => view.name);
}
