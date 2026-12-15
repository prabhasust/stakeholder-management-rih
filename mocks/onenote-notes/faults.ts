// The notes mock uses the Outlook mocks' Graph error bodies and fault-mode replies (notes-mock.md "Fault modes"); one
// copy keeps the mocks from drifting apart. Only the HTML page body is new: a reply may carry `html` instead of JSON.
import type { ServerResponse } from "node:http";
import { sendReply, type MockReply } from "../outlook-mail/faults";

export {
  DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, graphError, notFound, replyForFault, sleep,
  type MockReply,
} from "../outlook-mail/faults";

export interface NotesReply extends MockReply {
  /** A page body, sent as text/html exactly as held (ON-06: never changed, never acted on). */
  html?: string;
}

export function sendNotesReply(response: ServerResponse, reply: NotesReply): void {
  if (reply.html === undefined) return sendReply(response, reply);
  response.writeHead(reply.status, { "Content-Type": "text/html; charset=utf-8", ...reply.headers });
  response.end(reply.html);
}
