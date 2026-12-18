// Test harness for the capture proposal request of the assistant mock (F-020; SYS-009). It sends one request the way
// CON-11's `proposeCaptureFields` does: a new conversation, then one event activity `srih.captureProposalRequest` whose
// value is the request. It reads the reply stream with the F-019 harness's own parser, so it is a reading of the wire
// that is independent of the mock and of the connector.
import { randomUUID } from "node:crypto";
import { AGENT_PATH, API_VERSION, parseStream, sendToMock, type Activity, type AssistantTarget, type MockReply } from "./assistant-mock-harness";

export const CAPTURE_REQUEST_EVENT = "srih.captureProposalRequest";
export const CAPTURE_PROPOSAL_EVENT = "srih.captureProposal";

export interface CaptureAskOptions {
  token: string | undefined;
  runCredential: string | undefined;
  requestId?: string;
}

export interface CaptureAskResult {
  start: MockReply;
  /** Undefined when the start did not give a conversation id. */
  ask: MockReply | undefined;
  /** The activities of the ask reply, or undefined when it is not a whole stream. */
  activities: Activity[] | undefined;
}

/** The value of the one `srih.captureProposal` event of a reply, or undefined when there is none. */
export function proposalValueOf(activities: readonly Activity[] | undefined): Record<string, unknown> | undefined {
  return (activities ?? []).find((activity) => activity.type === "event" && activity.name === CAPTURE_PROPOSAL_EVENT)?.value as Record<string, unknown> | undefined;
}

/** Every activity of a reply that is not the proposal event: what the hub must drop. */
export function otherActivitiesOf(activities: readonly Activity[] | undefined): Activity[] {
  return (activities ?? []).filter((activity) => !(activity.type === "event" && activity.name === CAPTURE_PROPOSAL_EVENT));
}

/** One capture request as CON-11 sends it. `request` is the event's value, as given. */
export async function askCaptureMock(target: AssistantTarget, request: unknown, options: CaptureAskOptions): Promise<CaptureAskResult> {
  const headers: Record<string, string> = {
    accept: "text/event-stream",
    "x-ms-client-request-id": options.requestId ?? randomUUID(),
    ...(options.token === undefined ? {} : { authorization: `Bearer ${options.token}` }),
    ...(options.runCredential === undefined ? {} : { "x-srih-mock-run": options.runCredential }),
  };
  const start = await sendToMock(target, "POST", `${AGENT_PATH}?api-version=${API_VERSION}`, headers, { emitStartConversationEvent: false });
  const conversationId = start.headers["x-ms-conversationid"];
  if (start.status !== 200 || typeof conversationId !== "string") return { start, ask: undefined, activities: undefined };
  const ask = await sendToMock(target, "POST", `${AGENT_PATH}/${encodeURIComponent(conversationId)}?api-version=${API_VERSION}`, headers, {
    activity: { type: "event", name: CAPTURE_REQUEST_EVENT, value: request },
  });
  return { start, ask, activities: ask.status === 200 ? parseStream(ask.text) : undefined };
}
