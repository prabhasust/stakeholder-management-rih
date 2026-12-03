// The sign-in state of the app (FR-001, FR-003, FR-004, FR-008, FR-009).
// The state is `signed_in` only after GET /api/me returns 200. Every other outcome is `signed_out`, with the
// situation to explain it, so no failure leaves a user half signed in.
//
// A sign-in is an "attempt". Two timers run while it goes on: a notice at `slowNoticeSeconds` and the end of the
// attempt at `timeLimitSeconds`. Once an attempt has ended, nothing it was waiting for can change the screen:
// every reply checks that its attempt is still the current one.
import { useCallback, useEffect, useRef, useState } from "react";
import type { SignedInUser } from "../../../shared/api/bff-client";
import { clearSessionMarks } from "../../../shared/shell/browser-marks";
import { SignInError, type Situation } from "../../../shared/situation";
import type { AppDeps } from "../sign-in-deps";
import { fetchSignedInUser } from "./useSignedInUser";

export type SignInState =
  | { status: "signing_in"; slow?: boolean }
  | { status: "signed_out"; situation?: Situation; retryAfterSeconds?: number }
  | { status: "signed_in"; user: SignedInUser };

export interface SignInApi {
  state: SignInState;
  signIn: () => void;
  signOut: () => void;
  /** Ends the session with a situation to explain it: the idle time-out, or a refusal the shell has confirmed (F-010). */
  endSession: (situation?: Situation) => void;
}

// A step of the sign-in that threw: the situation it carries, or "down" when it carries none.
function failedState(error: unknown): SignInState {
  if (error instanceof SignInError) return { status: "signed_out", situation: error.situation, retryAfterSeconds: error.retryAfterSeconds };
  return { status: "signed_out", situation: "down" };
}

export function useSignIn(deps: AppDeps): SignInApi {
  const [state, setState] = useState<SignInState>({ status: "signing_in" });
  const currentAttempt = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  // React runs effects twice in development; one sign-in completion is enough.
  const started = useRef(false);

  const clearTimers = useCallback(() => {
    for (const timer of timers.current) clearTimeout(timer);
    timers.current = [];
  }, []);

  /** Starts an attempt with its two timers and returns its number. */
  const beginAttempt = useCallback((): number => {
    clearTimers();
    const attempt = ++currentAttempt.current;
    const { slowNoticeSeconds, timeLimitSeconds } = deps.settings;
    timers.current.push(setTimeout(() => {
      if (currentAttempt.current === attempt) setState({ status: "signing_in", slow: true });
    }, slowNoticeSeconds * 1000));
    timers.current.push(setTimeout(() => {
      if (currentAttempt.current !== attempt) return;
      currentAttempt.current++; // the attempt is over; whatever it was waiting for no longer counts
      setState({ status: "signed_out", situation: "time_limit" });
    }, timeLimitSeconds * 1000));
    return attempt;
  }, [clearTimers, deps]);

  /** Shows the outcome of an attempt, unless the attempt has already ended. */
  const finishAttempt = useCallback((attempt: number, next: SignInState) => {
    if (currentAttempt.current !== attempt) return;
    clearTimers();
    currentAttempt.current++;
    setState(next);
  }, [clearTimers]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void completeSignIn(beginAttempt());

    async function completeSignIn(attempt: number): Promise<void> {
      let redirect: Awaited<ReturnType<typeof deps.client.completeRedirect>>;
      try {
        redirect = await deps.client.completeRedirect();
      } catch (error) {
        return finishAttempt(attempt, failedState(error));
      }
      if (redirect === "none") return finishAttempt(attempt, { status: "signed_out" });
      if (redirect === "cancelled") return finishAttempt(attempt, { status: "signed_out", situation: "cancelled" });
      const result = await fetchSignedInUser(deps.bff);
      if (result.kind === "user") return finishAttempt(attempt, { status: "signed_in", user: result.user });
      finishAttempt(attempt, { status: "signed_out", situation: result.situation, retryAfterSeconds: result.retryAfterSeconds });
    }
    // Only the first run of this effect is wanted; later renders must not start a second sign-in.
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const signIn = useCallback(() => {
    const attempt = beginAttempt();
    setState({ status: "signing_in" });
    // The page leaves for the identity service only while this attempt is still the current one.
    deps.client.startSignIn(() => currentAttempt.current === attempt).catch((error: unknown) => {
      finishAttempt(attempt, failedState(error));
    });
  }, [beginAttempt, deps, finishAttempt]);

  // Sign-out clears the app's own state first, then asks the identity service to end its own session.
  const signOut = useCallback(() => {
    clearTimers();
    currentAttempt.current++;
    setState({ status: "signed_out" });
    clearSessionMarks();
    deps.client.clearCache();
    void deps.client.signOut();
  }, [clearTimers, deps]);

  const endSession = useCallback((situation: Situation = "session_timeout") => {
    clearSessionMarks();
    deps.client.clearCache();
    setState({ status: "signed_out", situation });
  }, [deps]);

  return { state, signIn, signOut, endSession };
}
