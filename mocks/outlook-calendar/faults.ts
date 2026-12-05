// The calendar mock uses the same Graph error bodies and fault-mode replies as the mail mock (calendar-mock.md
// "Fault modes"); one copy keeps the two mocks from drifting apart.
export {
  DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, graphError, notFound, replyForFault, sendReply, sleep,
  type GraphErrorCode, type MockReply,
} from "../outlook-mail/faults";

/** The malformed event `bad_data` places among good ones in a page: it lacks every required field but `id`. */
export const MALFORMED_EVENT = { id: "FAULT-SYS-021-MALFORMED", subject: 42 } as const;
