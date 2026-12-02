// The real identity seed, for the tests that sign every seeded account in through the identity mock and the backend
// (T113 to T115). The real seed is used only once a person has recorded an approved review of it (FR-033, H5), so these
// tests are written now and run when the record exists. Nothing here turns the review check off.
import { readFileSync } from "node:fs";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import {
  REDIRECT_URI, WEB_CLIENT_ID, formBody, makePkcePair, openAuthorize, readSignInHandle, submitSignIn,
  type IdentityMockHarness,
} from "./identity-mock-harness";

export const REAL_IDENTITY_SEED = "data/synthetic/seeds/sys-001.json";
const IDENTITY_ANSWER_KEY = "data/synthetic/answer-key/identity-answer-key.json";

export type Outcome = "signed_in" | "not_allowed" | "not_signed_in";

/** True once the seed loads, which it does only with an approved review record that matches it. */
export function identitySeedIsReviewed(): boolean {
  try {
    loadMockSeed("sys-001");
    return true;
  } catch {
    return false;
  }
}

export const SKIPPED_UNTIL_REVIEWED = "runs once a person has recorded the review of the identity seed (H5)";

export interface SeededAccount {
  itemId: string;
  userPrincipalName: string;
  tenantKey: "evo-sim" | "gov-sim";
  accountKind: string;
  storylineRole: string | null;
  groupIds: string[];
  expectedOutcome: Outcome;
}

/** Every seeded account, with the groups it holds and the outcome the answer key expects for it. */
export function seededAccounts(): SeededAccount[] {
  const seed = JSON.parse(readFileSync(REAL_IDENTITY_SEED, "utf8")) as { records: Array<Record<string, any>> }; // eslint-disable-line @typescript-eslint/no-explicit-any -- read straight from the seed file
  const key = JSON.parse(readFileSync(IDENTITY_ANSWER_KEY, "utf8")) as { entries: Array<{ itemId: string; expectedOutcome?: Outcome }> };
  const expected = new Map(key.entries.map((entry) => [entry.itemId, entry.expectedOutcome]));
  const memberships = seed.records.filter((record) => record.itemKind === "membership").map((record) => record.mockSeedForm as { groupObjectId: string; memberObjectId: string });
  return seed.records.filter((record) => record.itemKind === "user").map((record) => ({
    itemId: record.itemId,
    userPrincipalName: record.mockSeedForm.userPrincipalName,
    tenantKey: record.tenantKey,
    accountKind: record.accountKind,
    storylineRole: record.storylineRole,
    groupIds: memberships.filter((link) => link.memberObjectId === record.mockSeedForm.id).map((link) => link.groupObjectId),
    expectedOutcome: expected.get(record.itemId) as Outcome,
  }));
}

/**
 * Signs an account in the way a browser does: authorize, the sign-in form, then the token request. Returns the access
 * token, or `undefined` when the identity mock issues no code or no token. `authority` is the tenant the sign-in goes to.
 */
export async function signInThroughTheMock(harness: IdentityMockHarness, userPrincipalName: string, authority: string): Promise<string | undefined> {
  const pkce = makePkcePair();
  const page = await openAuthorize(harness, authority, pkce.challenge);
  if (page.status !== 200) return undefined;
  const { location } = await submitSignIn(harness, authority, readSignInHandle(page), { action: "sign_in", userPrincipalName });
  const code = location.searchParams.get("code");
  if (!code) return undefined;
  const reply = await harness.request(`/runs/${harness.runId}/${authority}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: formBody({ grant_type: "authorization_code", client_id: WEB_CLIENT_ID, code, redirect_uri: REDIRECT_URI, code_verifier: pkce.verifier }),
  });
  return reply.status === 200 ? (reply.json().access_token as string) : undefined;
}

/** What a person would see: the outcome of presenting a token to the backend, or of having no token at all. */
export function outcomeOf(token: string | undefined, backendStatus: number | undefined): Outcome {
  if (token === undefined || backendStatus === 401) return "not_signed_in";
  if (backendStatus === 200) return "signed_in";
  if (backendStatus === 403) return "not_allowed";
  throw new Error(`The backend answered ${backendStatus}, which is not one of the three outcomes.`);
}
