// The sign-in state of the app (FR-001, FR-003, FR-004, FR-009).
// The state is `signed_in` only after GET /api/me returns 200. Every other outcome is `signed_out`, with the
// situation to explain it, so no failure leaves a user half signed in.
import { useCallback, useEffect, useRef, useState } from "react";
import type { SignedInUser } from "../../../shared/api/bff-client";
import type { Situation } from "../../../shared/situation";
import type { AppDeps } from "../sign-in-deps";
import { fetchSignedInUser } from "./useSignedInUser";

export type SignInState =
  | { status: "signing_in" }
  | { status: "signed_out"; situation?: Situation; retryAfterSeconds?: number }
  | { status: "signed_in"; user: SignedInUser };

export interface SignInApi {
  state: SignInState;
  signIn: () => void;
  signOut: () => void;
  endSession: () => void;
}

export function useSignIn(deps: AppDeps): SignInApi {
  const [state, setState] = useState<SignInState>({ status: "signing_in" });
  // React runs effects twice in development; one sign-in completion is enough.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void completeSignIn();

    async function completeSignIn(): Promise<void> {
      try {
        const redirect = await deps.client.completeRedirect();
        if (redirect === "none") return setState({ status: "signed_out" });
        if (redirect === "cancelled") return setState({ status: "signed_out", situation: "cancelled" });
      } catch {
        return setState({ status: "signed_out", situation: "down" });
      }
      const result = await fetchSignedInUser(deps.bff);
      if (result.kind === "user") return setState({ status: "signed_in", user: result.user });
      setState({ status: "signed_out", situation: result.situation, retryAfterSeconds: result.retryAfterSeconds });
    }
  }, [deps]);

  const signIn = useCallback(() => {
    setState({ status: "signing_in" });
    void deps.client.startSignIn();
  }, [deps]);

  // Sign-out clears the app's own state first, then asks the identity service to end its own session.
  const signOut = useCallback(() => {
    setState({ status: "signed_out" });
    deps.client.clearCache();
    void deps.client.signOut();
  }, [deps]);

  const endSession = useCallback(() => {
    deps.client.clearCache();
    setState({ status: "signed_out", situation: "session_timeout" });
  }, [deps]);

  return { state, signIn, signOut, endSession };
}
