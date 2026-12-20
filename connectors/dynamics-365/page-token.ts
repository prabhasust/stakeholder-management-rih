// The page token CON-19 gives the caller (contracts/connector-ports.md; R-06). It stands for the next page of one read: it
// is not the address, and the address is not in it. The address, the user it belongs to and the ids already returned stay
// in this process; the token is a random id with a signature made with a key that lives only as long as the process.
// A token that was not issued here, was changed, is for another user, has expired or is unknown gives nothing.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const ID_BYTES = 16;
const SIGNATURE_BYTES = 16;
const ID_CHARACTERS = Math.ceil((ID_BYTES * 4) / 3);

/** What one token stands for. */
export interface PageTokenEntry {
  /** The path and query of the next page, on the environment's own address (the client checked the origin). */
  nextPath: string;
  /** Whose read this is: another user's token is refused. */
  owner: string;
  /** The ids already returned in this read, so an item a target repeats on a later page is returned once. */
  seenIds: ReadonlySet<string>;
}

export interface PageTokenStore {
  issue(entry: PageTokenEntry): string;
  /** The entry the token stands for, or nothing for any token that does not verify for this owner. */
  redeem(token: string, owner: string): PageTokenEntry | undefined;
}

export function createPageTokenStore(options: { now?: () => number; maxEntries?: number; lifetimeMilliseconds?: number } = {}): PageTokenStore {
  const now = options.now ?? Date.now;
  const maxEntries = options.maxEntries ?? 500;
  const lifetime = options.lifetimeMilliseconds ?? 10 * 60_000;
  const key = randomBytes(32);
  const entries = new Map<string, PageTokenEntry & { expiresAt: number }>();

  const sign = (id: string) => createHmac("sha256", key).update(id).digest().subarray(0, SIGNATURE_BYTES).toString("base64url");

  return {
    issue(entry) {
      // The oldest entries go first: a read that is never continued must not fill the store.
      while (entries.size >= maxEntries) entries.delete(entries.keys().next().value as string);
      const id = randomBytes(ID_BYTES).toString("base64url");
      entries.set(id, { ...entry, expiresAt: now() + lifetime });
      return `${id}${sign(id)}`;
    },
    redeem(token, owner) {
      if (!/^[A-Za-z0-9_-]+$/.test(token) || token.length <= ID_CHARACTERS) return undefined;
      const id = token.slice(0, ID_CHARACTERS);
      const given = Buffer.from(token.slice(ID_CHARACTERS));
      const expected = Buffer.from(sign(id));
      if (given.length !== expected.length || !timingSafeEqual(given, expected)) return undefined;
      const entry = entries.get(id);
      if (entry === undefined || entry.expiresAt <= now() || entry.owner !== owner) return undefined;
      return entry;
    },
  };
}
