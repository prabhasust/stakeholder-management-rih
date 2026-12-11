// The limits of CON-15 and CON-16, in one place (research R-08, DEC-F037-08; connector specifications section 6).
// Both connectors use the same numbers. SYS-013 and SYS-023 have no limit in the catalogue, so the request limit is a
// test-only value and the real headroom is F-036's (A-05).

/** One try is cut off here. It is below the 10,000 ms of the mocks' slow mode, so slow mode ends as `timeout` (US6-4). */
export const ATTEMPT_TIMEOUT_MILLISECONDS = 5_000;

/** Retries after the first try (CF-10): three tries in all. */
export const RETRY_LIMIT = 2;

/** The shared back-off doubles this, so the waits are 1,000 ms and then 2,000 ms. */
export const BACK_OFF_MILLISECONDS = 500;

/** Each wait moves by up to this share either way, so callers do not retry in step. */
export const JITTER_RATIO = 0.2;

/** The whole call, limiter waits included: three tries, both waits and one honoured Retry-After. */
export const CALL_BUDGET_MILLISECONDS = 45_000;

/** A Retry-After above this ends the read as `throttled`, with the wait, instead of holding the read. */
export const LONGEST_RETRY_AFTER_MILLISECONDS = 30_000;

/** The breaker opens after this many failed reads in a row... */
export const BREAKER_FAILURE_THRESHOLD = 3;
/** ...and stays open this long. */
export const BREAKER_OPEN_MILLISECONDS = 30_000;

/** Test-only request limit per connector (A-05). */
export const REQUESTS_PER_SECOND = 10;

/** The limiter counts in one-second windows, so a refused request waits this long for the next turn. */
export const LIMITER_WINDOW_MILLISECONDS = 1_000;

/** Items asked for in one read; also the most a mock returns. */
export const PAGE_SIZE = 200;

/** A reply above this is `bad_data`, and is not parsed (threat D-02). 1 MiB. */
export const MAX_REPLY_BYTES = 1024 * 1024;
