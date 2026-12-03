// A stand-in for CON-08's Web API client, for unit tests of the connector's own rules (F-006 T010).
// It sends nothing anywhere: it records each request and answers with the reply a test chooses, so a test can
// show that a refusal happens before any request, and can play a timeout or a throttle without a real wait.
import { makeFailure } from "../../connectors/record-store/failure";
import type { VendorReply } from "../../connectors/record-store/vendor-errors";
import type { WebApiRequest } from "../../connectors/record-store/web-api-client";

/** What the fake does with one request: answer it, or fail as the real client does on a timeout. */
export type FakeAnswer = VendorReply | "timeout";

export interface FakeWebApiClient {
  readonly originText: string;
  /** Every request the connector sent, in order. */
  readonly sent: WebApiRequest[];
  send(request: WebApiRequest): Promise<VendorReply>;
}

export function createFakeWebApiClient(answer: (request: WebApiRequest) => FakeAnswer): FakeWebApiClient {
  const sent: WebApiRequest[] = [];
  return {
    originText: "https://records.example.invalid",
    sent,
    async send(request) {
      sent.push(request);
      const reply = answer(request);
      if (reply === "timeout") throw makeFailure("timeout");
      return reply;
    },
  };
}

/** A reply with a status and an OData error carrying `message`, as the store sends a refusal. */
export function errorReplyOf(status: number, message: string, headers: Record<string, string> = {}): VendorReply {
  return { status, body: { error: { code: "0x0", message } }, headers };
}
