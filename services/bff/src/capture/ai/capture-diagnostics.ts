// F-020 T069 (FR-018, FR-030; NFR-001 observability; threat model I-02): the BFF log lines of AI capture, in one place.
// Each line is one JSON object. The functions below take ids, an outcome word and counts, and nothing else, so no source text,
// proposal value, name or note can get into a line: there is no parameter to carry one.
// Two ids travel together: the `requestId` of the proposal (the one on the AI query entry, the log rows and the assistant call)
// and the `correlationId`, the hub's X-Request-Id of this call, which F-006's access log holds for every refusal.

/** A plain identifier only, as F-021's door logging does: anything else is written as "invalid", so free text cannot get in. */
const PLAIN_IDENTIFIER = /^[A-Za-z0-9_.:-]{1,64}$/;
const plain = (id: string): string => (PLAIN_IDENTIFIER.test(id) ? id : "invalid");

/** A request to the assistant ended in this outcome (the word of the AI query entry), or the door sent nothing and says why. */
export function proposalEntryLine(ids: { requestId: string; correlationId: string }, outcome: string): string {
  return JSON.stringify({ source: "capture-proposal", requestId: plain(ids.requestId), correlationId: plain(ids.correlationId), outcome });
}

/** One line for every call of the proposal door: `result` is the view's state word, or the kind of problem it refused with. */
export function proposalCallLine(correlationId: string, result: string): string {
  return JSON.stringify({ source: "capture-proposal-door", correlationId: plain(correlationId), result });
}

/** One line for each run of the second phase: counts only. `stillWaiting` and `refused` show an item that is stuck. */
export function followUpLine(correlationId: string, run: { state: string; finished: number; stillWaiting: number; refused: number }): string {
  const { state, finished, stillWaiting, refused } = run;
  return JSON.stringify({ source: "capture-follow-ups", correlationId: plain(correlationId), state, finished, stillWaiting, refused });
}

/** Standard output, as the sign-in log and the access diagnostics use it. */
export function writeCaptureLine(line: string): void {
  process.stdout.write(`${line}\n`);
}
