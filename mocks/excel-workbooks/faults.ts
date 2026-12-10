// The workbooks mock uses the Outlook mocks' fault-mode replies (workbooks-mock.md "Fault modes"); one copy keeps the
// mocks from drifting apart. Graph's drive errors name their codes differently (`itemNotFound`, `nameAlreadyExists`,
// `invalidRequest`), so this file adds a reply builder that takes any code string.
import type { MockReply } from "../outlook-mail/faults";

export {
  DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, graphError, replyForFault, sendReply, sleep,
  type MockReply,
} from "../outlook-mail/faults";

/** A reply that may carry the column names of a write, for the request log only (XW-05); they are never sent. */
export interface WorkbookReply extends MockReply {
  writtenHeaders?: string[];
}

export function driveError(status: number, code: string, message: string): WorkbookReply {
  return { status, body: { error: { code, message } } };
}

/** The one 404 body: a missing path or id and another user's get exactly this, so neither can be told apart (XW-02). */
export const notFound = (): WorkbookReply => driveError(404, "itemNotFound", "The resource could not be found.");
export const invalidRequest = (): WorkbookReply => driveError(400, "invalidRequest", "The request is not valid.");
