/** Who is calling, taken from the token and never from the request body (BE-09). */
export interface Caller {
  directoryId: string;
  /** The hub roles the caller holds. */
  roles: readonly string[];
}

/** Turns a bearer token into a caller. F-004 supplies the real one; until then tests use a test-only adapter. */
export interface CallerAuthenticator {
  /** Returns undefined when the token is missing, expired or not accepted. */
  authenticate(bearerToken: string | undefined): Promise<Caller | undefined>;
}
