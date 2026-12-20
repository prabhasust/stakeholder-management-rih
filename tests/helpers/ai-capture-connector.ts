// Shared parts of the F-020 connector tests (T022 to T024): a request made from a pack prompt, a call context for a seeded
// user, and a stub assistant that answers the capture event with exactly the stream a test gives it. The stub lets a test
// hand the connector a reply that the mock never sends (two different proposals, a value out of its limits).
import { createRequestContext } from "../../connectors/shared/request-context";
import type { ConversationAttempt, ConversationClient, ConversationResponse } from "../../connectors/assistant/conversation-client";
import type { AssistantCallContext, CaptureProposalRequest } from "../../connectors/assistant/port";
import type { AiPrompt } from "../support/ai-capture-pack";

/** The request of a sandbox prompt, as the BFF would hand it to the port: the connector adds `instructionsVersion` itself. */
export function captureRequestOf(prompt: AiPrompt): CaptureProposalRequest {
  const { instructionsVersion: _version, ...request } = prompt.request;
  return request as unknown as CaptureProposalRequest;
}

export const asSignedInUser = (hubUserId: string, userToken: string): AssistantCallContext => ({
  identity: { kind: "signed-in", reference: hubUserId }, userToken, requestContext: createRequestContext(),
});

type Activity = Record<string, unknown>;

/** A server-sent event stream as the vendor contract describes it: one `activity` event each, then `end`. */
export function streamOf(...activities: Activity[]): string {
  return `${activities.map((activity) => `event: activity\ndata: ${JSON.stringify(activity)}\n\n`).join("")}event: end\ndata: {}\n\n`;
}

/** The activity of a proposal event with this value. */
export const proposalEvent = (value: unknown, id = "proposal-1"): Activity => ({ id, type: "event", name: "srih.captureProposal", value });

export interface StubCall { operation: string; attempt: ConversationAttempt; eventName?: string; value?: unknown }

/** A stub assistant: the conversation starts, then the capture event is answered with `body`. Every call is kept. */
export function stubCaptureClient(body: string): { client: ConversationClient; calls: StubCall[] } {
  const calls: StubCall[] = [];
  const reply = (text: string, headers: Record<string, string> = {}): ConversationResponse => ({ kind: "reply", status: 200, headers, body: text });
  const client: ConversationClient = {
    async startConversation(attempt) {
      calls.push({ operation: "startConversation", attempt });
      return reply("event: end\ndata: {}\n\n", { "x-ms-conversationid": "conversation-1" });
    },
    async askInConversation(attempt) {
      calls.push({ operation: "askInConversation", attempt });
      return reply(streamOf());
    },
    async sendEventInConversation(attempt, _conversationId, event) {
      calls.push({ operation: "sendEventInConversation", attempt, eventName: event.name, value: event.value });
      return reply(body);
    },
  };
  return { client, calls };
}
