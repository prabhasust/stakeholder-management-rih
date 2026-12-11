// One request to a backend-for-frontend door, as every feature client sends it (F-013 FR-023, F-014, F-023): the
// user's token, a new X-Request-Id, a JSON body when there is one, and any failure as F-013's RecordsProblem, so every
// screen shows the same messages. Only paths on the app's own origin are called.
import { newRequestId } from "../request-id";
import { problemFromReply, RecordsProblem } from "./records-client";

export interface BackendDoorOptions {
  getToken: () => Promise<string>;
  /** Called on a 401, so the app can clear its sign-in cache, as F-013's client does. */
  onNotSignedIn?: () => void;
  fetchImpl?: typeof fetch;
}

export interface DoorRequest {
  method: string;
  headers?: Record<string, string>;
  body?: unknown;
}

export type SendToDoor = (path: string, request: DoorRequest) => Promise<unknown>;

/** "?a=1&b=2" for the values given, or "" when none is given. A value never goes in the address unasked. */
export function queryText(values: Record<string, string | number | boolean | undefined>): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) if (value !== undefined) params.set(name, String(value));
  const text = params.toString();
  return text === "" ? "" : `?${text}`;
}

/** The sender of one feature's doors under `base`: the parsed body, or a thrown RecordsProblem. */
export function backendDoor(base: string, options: BackendDoorOptions): SendToDoor {
  const doFetch = options.fetchImpl ?? fetch;
  return async (path, request) => {
    const token = await options.getToken();
    const headers: Record<string, string> = { ...request.headers, Authorization: `Bearer ${token}`, "X-Request-Id": newRequestId() };
    if (request.body !== undefined) headers["Content-Type"] = "application/json";
    let reply: Response;
    try {
      reply = await doFetch(`${base}${path}`, { method: request.method, headers, body: request.body === undefined ? undefined : JSON.stringify(request.body) });
    } catch {
      throw new RecordsProblem("no_answer");
    }
    if (!reply.ok) {
      const problem = await problemFromReply(reply);
      if (problem.kind === "not_signed_in") options.onNotSignedIn?.();
      throw problem;
    }
    // "Done, with nothing to say": a delete.
    if (reply.status === 204) return undefined;
    return reply.json().catch(() => {
      throw new RecordsProblem("unavailable");
    });
  };
}
