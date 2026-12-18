// The user actions a `user.action` step can name (FR-009, FR-035). Every action is performed with the named user's own
// persona credential, never the engine's or the control token (TM-05). Later features add their actions here.
//
// F-018 (CR-F018-06) adds two actions that call the hub's backend. The engine's own command starts no backend, so a
// test that started one registers it here; without one the step is "target not present".
import { randomUUID } from "node:crypto";
import type { Delivery } from "./event-player";
import type { ScenarioStep } from "./types";

export type UserActionRoute = "intake" | "proxy";

/** One request to the hub's backend. */
export interface HubCall {
  method: "POST";
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
}

export interface HubBackend {
  /** The sign-in token of the user with this address, or undefined for a user the hub cannot sign in. */
  tokenFor(address: string): Promise<string | undefined>;
  /** Sends the call with that token and gives the reply's status. */
  send(token: string, call: HubCall, requestIdentifier: string): Promise<number>;
  /** The email or meeting a pack item id stands for in that user's mailbox or calendar. */
  sourceOf(itemId: string, address: string): { sourceType: "email" | "calendar-event"; reference: string } | undefined;
  /** F-022: the position a step names and its open version as that user sees it now, with the row version the next write must send. */
  positionTarget?(slug: string, token: string): Promise<PositionTarget | undefined>;
}

export interface PositionTarget {
  positionId: string;
  versionId: string;
  ifMatch: string;
  submissionNumber?: number;
}

export interface UserActionDefinition {
  name: string;
  /** `intake`: sent to a target's engine intake as that user. `proxy`: a direct call as that user. */
  route: UserActionRoute;
  /** For an action that calls the hub: its requests, in order. */
  hubCalls?: (step: ScenarioStep, hub: HubBackend, requestIdentifier: string, token: string) => HubCall[] | undefined | Promise<HubCall[] | undefined>;
}

/** One lifecycle change of the position's open version, sent with the row version the page last showed. */
function positionChange(change: "submit" | "return" | "approve"): NonNullable<UserActionDefinition["hubCalls"]> {
  return async (step, hub, requestIdentifier, token) => {
    const target = await hub.positionTarget?.(String(step.service), token);
    if (!target) return undefined;
    // A return carries the comment; an approval carries the submission number the approver read; a submit carries nothing.
    const body = change === "return" ? { comment: step.reason } : change === "approve" ? { submissionNumber: target.submissionNumber } : undefined;
    return [{
      method: "POST",
      path: `/api/v1/positions/${target.positionId}/versions/${target.versionId}/${change}`,
      body,
      headers: { "idempotency-key": requestIdentifier, "if-match": target.ifMatch },
    }];
  };
}

function saveCalls(step: ScenarioStep, hub: HubBackend, requestIdentifier: string): HubCall[] | undefined {
  const source = hub.sourceOf(String(step.item), String(step.user));
  if (!source) return undefined;
  return [{ method: "POST", path: "/api/v1/capture/saves", body: source, headers: { "idempotency-key": requestIdentifier } }];
}

/** What the web app's session tick asks: a matching run, then the waiting attachments. */
const tickCalls = (): HubCall[] =>
  ["/api/v1/capture/calendar-matching/runs", "/api/v1/capture/waiting-attachments/retries"]
    // A new key for each call of each step: a repeated key would be given the earlier reply and run nothing.
    .map((path) => ({ method: "POST", path, headers: { "idempotency-key": randomUUID() } }));

const REGISTERED: readonly UserActionDefinition[] = [
  { name: "lodge-submission", route: "intake" },
  { name: "direct-call", route: "proxy" },
  { name: "test-action", route: "intake" },
  { name: "save-to-hub", route: "proxy", hubCalls: saveCalls },
  { name: "capture-session-tick", route: "proxy", hubCalls: tickCalls },
  { name: "submit-position-version", route: "proxy", hubCalls: positionChange("submit") },
  { name: "return-position-version", route: "proxy", hubCalls: positionChange("return") },
  { name: "approve-position-version", route: "proxy", hubCalls: positionChange("approve") },
];

export function findUserAction(name: string | undefined): UserActionDefinition | undefined {
  return REGISTERED.find((action) => action.name === name);
}

let hubBackend: HubBackend | undefined;

/** The hub the capture actions call; `undefined` takes it away again. */
export function registerHubBackend(backend: HubBackend | undefined): void {
  hubBackend = backend;
}

/** Makes a hub action's requests as the user the step names, stopping at the first that is not accepted. */
export async function playHubAction(step: ScenarioStep, requestIdentifier: string): Promise<Delivery> {
  const hub = hubBackend;
  if (!hub) return { outcome: "target-not-present", reason: "hub-not-running" };
  const token = await hub.tokenFor(String(step.user));
  if (!token) return { outcome: "target-error", reason: "no-token" };
  const calls = await findUserAction(step.action)?.hubCalls?.(step, hub, requestIdentifier, token);
  if (!calls) return { outcome: "target-error", reason: "unknown-source" };
  for (const call of calls) {
    const status = await hub.send(token, call, requestIdentifier);
    // 501 is a door that is not built yet.
    if (status === 501) return { outcome: "target-not-present", reason: "status-501" };
    if (status < 200 || status > 299) return { outcome: "target-error", reason: `status-${status}` };
  }
  return { outcome: "played" };
}
