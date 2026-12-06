// Continuation tokens of the access report export (F-006 T089; FR-018; contracts/access-bff.openapi.yaml
// exportAccessReport; CHK044). A token is a position, never an authorisation: it says where the next page starts in
// one caller's query and nothing else, and every page is decided afresh. It is valid for 15 minutes and only for the
// caller and the query it was issued for; any other use is refused, and the route answers 400.
//
// The positions are kept in this process, keyed by a random token, so a caller cannot forge or edit one. A restart
// forgets them and the caller starts the export again. ASSUMPTION: the contract names no store for them; a durable one
// would be a new store and need an ADR.
import { randomUUID } from "node:crypto";

/** The contract's validity: 15 minutes. */
export const CONTINUATION_VALID_MILLISECONDS = 15 * 60 * 1000;

/** Where the next page of one export starts. */
export interface ExportPosition {
  /** The store's cursor for the next entries. */
  storeCursor: string;
  /** The number of the next page (the first page is 1). */
  page: number;
}

interface KeptPosition extends ExportPosition {
  callerId: string;
  queryKey: string;
  issuedAt: number;
}

export interface ContinuationTokens {
  issue(callerId: string, queryKey: string, position: ExportPosition): string;
  /** The position of a token issued to this caller for this query within 15 minutes, else undefined. */
  positionOf(token: string, callerId: string, queryKey: string): ExportPosition | undefined;
}

export function createContinuationTokens(now: () => number = Date.now): ContinuationTokens {
  const kept = new Map<string, KeptPosition>();

  /** Drops expired tokens, so the map holds only what can still be used. */
  function dropExpired(): void {
    const time = now();
    for (const [token, position] of kept) if (time - position.issuedAt >= CONTINUATION_VALID_MILLISECONDS) kept.delete(token);
  }

  return {
    issue(callerId, queryKey, position) {
      dropExpired();
      const token = randomUUID();
      kept.set(token, { ...position, callerId, queryKey, issuedAt: now() });
      return token;
    },
    positionOf(token, callerId, queryKey) {
      dropExpired();
      const position = kept.get(token);
      if (position === undefined || position.callerId !== callerId || position.queryKey !== queryKey) return undefined;
      return { storeCursor: position.storeCursor, page: position.page };
    },
  };
}
