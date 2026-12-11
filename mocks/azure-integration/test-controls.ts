// What only a test may do to the messaging mock (F-040 data-model section 9): empty a run, force a reply and read the
// request log. These are functions on the mock object; there is no HTTP route and no setting for them.

export const FORCEABLE_STATUSES = [400, 403, 404, 410, 500, 502, 503, 504] as const;

export interface ForcedReply {
  operationId: string;
  status: (typeof FORCEABLE_STATUSES)[number];
  /** Calls of the operation let through before the forced replies start. */
  skip?: number;
  /** How many calls get the forced reply; 1 when not given. */
  times?: number;
}

/** The forced replies waiting on one run. A forced call does nothing: no message is stored, locked or moved. */
export class ForcedReplies {
  private readonly waiting: Array<Required<ForcedReply>> = [];

  public add(forced: ForcedReply): void {
    if (!FORCEABLE_STATUSES.includes(forced.status)) throw new Error(`The mock cannot force status ${forced.status}.`);
    this.waiting.push({ ...forced, skip: forced.skip ?? 0, times: forced.times ?? 1 });
  }

  /** The status this call of the operation must get, or undefined to let it act. */
  public take(operationId: string): number | undefined {
    const forced = this.waiting.find((candidate) => candidate.operationId === operationId && candidate.times > 0);
    if (!forced) return undefined;
    if (forced.skip > 0) {
      forced.skip -= 1;
      return undefined;
    }
    forced.times -= 1;
    return forced.status;
  }
}
