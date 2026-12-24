// The token check as the backend sees it: a port, so the order of the checks is decided in one pure place
// (auth-decision.ts) and every refusal has a unit test with no network (FR-005, plan.md "Backend design").
// The one adapter is jose-token-verifier.ts; it is the only file that imports `jose`.

/** Why a request is refused. These are written to the log and never sent to the caller (FR-011). */
export type RefusalReason =
  | "token_missing"
  | "token_malformed"
  | "token_signature_invalid"
  | "token_expired"
  | "token_wrong_audience"
  | "token_wrong_issuer"
  | "mock_token_refused"
  | "guest_account"
  | "no_hub_group"
  | "no_hub_role"
  | "group_claim_missing"
  // F-009 (data-model §3): the directory, not the token, decides. Logged as these reasons only (FR-011, NFR-SEC-L01).
  | "membership_unconfirmed"
  | "account_disabled"
  | "token_predates_change"
  // F-029 (CR-F029-03): the client the token was issued to decides which routes it may use. Not outcomes of the token
  // checks above: the server's client class step and the interface write them (IFC-04, IFC-06, IFC-07).
  | "token_client_missing"
  | "assistant_client_elsewhere"
  | "hub_client_on_interface"
  | "assistant_not_approved"
  | "operation_not_offered";

/** What a token says about itself before anything has been checked. Never trust these values. */
export interface UnverifiedToken {
  header: { kid?: string; alg?: string };
  claims: { simulated?: unknown };
}

/** The claims of a token whose signature, issuer, tenant, audience and times have all been checked. */
export interface VerifiedClaims {
  oid: string;
  tid: string;
  name: string;
  preferred_username: string;
  scp?: string;
  acct?: number;
  groups?: string[];
  /** F-009: when the token was issued, in seconds since 1970. The gain rule compares it with the directory read. */
  iat?: number;
  /** F-039 (ADR-F039-03): the client application the token was issued to. The caller-application rule classifies it. */
  azp?: string;
}

/**
 * Raised by `verify` for a token the checks refuse. `reason` is one of the checks the adapter owns;
 * `token_malformed` here means a correctly signed token that lacks the claims the hub needs.
 */
export class TokenRefused extends Error {
  public constructor(public readonly reason: Extract<RefusalReason, "token_signature_invalid" | "token_expired" | "token_wrong_audience" | "token_wrong_issuer" | "token_malformed">) {
    super(`Token refused: ${reason}`);
  }
}

/** Raised when the issuer's keys cannot be fetched in time and none are held. The request gets 503, never access (FR-008). */
export class IdentityUnavailable extends Error {
  public constructor() {
    super("The identity service could not be reached and no signing keys are held.");
  }
}

export interface TokenVerifier {
  /** Reads the header and claims without checking anything. Throws when the JWT cannot be read at all. */
  inspect(jwt: string): UnverifiedToken;
  /** Checks signature, issuer, tenant, audience and times. Throws TokenRefused or IdentityUnavailable. */
  verify(jwt: string): Promise<VerifiedClaims>;
  /** True when the issuer's keys are held or can be fetched now (backs /health/ready). */
  isReady(): Promise<boolean>;
}
