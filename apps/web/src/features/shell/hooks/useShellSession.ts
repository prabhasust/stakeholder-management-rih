// The shell's view of the signed-in session (F-010 FR-004 to FR-006, FR-012; NFR-AVL-12; threats T-13, T-16, T-21).
//
// The sign-in (useSignIn) makes the first GET /api/me and hands its answer here. After that the shell asks again only:
//   - when the window regains focus and the last answer is 60 seconds old or more (at most one call a minute), and
//   - once more straight after a later call is refused with 401 or 403, to confirm the sign-in state.
// A page move makes no call: it is a decision in the browser (plan.md "Web app design", Opening; DG-14).
//
// If a call gets no answer, a 503 or a bad answer, the session is replaced by the "unavailable" state: no name, role or
// navigation is kept, and nothing is saved or queued. Only Try again asks again, and not before Retry-After after a 429.
// A confirmed refusal hands back to the sign-in (F-004's messages). State lives only in memory.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { allowedItemKeys, type NavigationItemKey } from "../../../../../../packages/navigation-catalogue";
import type { SignedInUser } from "../../../shared/signed-in-user";
import type { Situation } from "../../../shared/situation";
import { toShellUserView, type ShellUserView } from "../../../shared/shell/shell-user-view";
import type { AppDeps } from "../../sign-in/sign-in-deps";
import { fetchSignedInUser, type UserResult } from "../../sign-in/hooks/useSignedInUser";

/** The shortest time between two calls made because the window regained focus (DG-14). */
export const FOCUS_CALL_INTERVAL_MS = 60_000;

/** The situations that mean "not signed in or not allowed": confirmed once, then handed back to the sign-in. */
const REFUSALS: readonly Situation[] = ["not_signed_in", "not_allowed", "guest_account"];

export interface ShellSession {
  view: ShellUserView;
  allowedItemKeys: NavigationItemKey[];
  /** The backend's own statement of the environment mode, for the marker rule. */
  environmentMode: SignedInUser["environmentMode"];
}

export type ShellSessionState =
  | ({ status: "ready"; tryAgain: () => void } & ShellSession)
  // F-009: `accessUnconfirmed` is true when the backend answered 503 identity_unavailable (FR-008, CR-F009-01).
  | { status: "unavailable"; accessUnconfirmed: boolean; tryAgain: () => void };

function isRefusal(result: UserResult): boolean {
  return result.kind === "failed" && REFUSALS.includes(result.situation);
}

export function useShellSession(
  deps: AppDeps,
  signInAnswer: SignedInUser,
  onRefused: (situation: Situation) => void = () => {},
): ShellSessionState {
  // `null` means the hub is unavailable: the last call failed and nothing about the user is kept.
  const [user, setUser] = useState<SignedInUser | null>(signInAnswer);
  const lastAnswerAt = useRef(Date.now());
  // After a 429: no call before this time (milliseconds since 1970), even on Try again.
  const waitUntil = useRef(0);
  const calling = useRef(false);
  // Why the hub is unavailable, kept only to choose the words of the unavailable page.
  const [accessUnconfirmed, setAccessUnconfirmed] = useState(false);

  const ask = useCallback(async () => {
    if (calling.current) return;
    calling.current = true;
    let result = await fetchSignedInUser(deps.bff);
    // A refusal on a later call might be a passing token problem: confirm it once before ending the session.
    if (isRefusal(result)) result = await fetchSignedInUser(deps.bff);
    calling.current = false;

    if (result.kind === "user") {
      lastAnswerAt.current = Date.now();
      setUser(result.user);
      return;
    }
    // From here the call failed: `kind` is "failed".
    if (isRefusal(result)) {
      onRefused(result.situation);
      return;
    }
    if (result.situation === "throttled" && result.retryAfterSeconds !== undefined) {
      waitUntil.current = Date.now() + result.retryAfterSeconds * 1000;
    }
    setAccessUnconfirmed(result.situation === "identity_unavailable");
    setUser(null);
  }, [deps.bff, onRefused]);

  // The window regained focus: ask again only if the session is showing and the last answer is a minute old.
  useEffect(() => {
    function onFocus() {
      if (user === null) return;
      if (Date.now() - lastAnswerAt.current < FOCUS_CALL_INTERVAL_MS) return;
      void ask();
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [ask, user]);

  const tryAgain = useCallback(() => {
    if (Date.now() < waitUntil.current) return;
    void ask();
  }, [ask]);

  const navigation = deps.settings.shell.navigation;
  return useMemo((): ShellSessionState => {
    if (user === null) return { status: "unavailable", accessUnconfirmed, tryAgain };
    return {
      status: "ready",
      tryAgain,
      view: toShellUserView(user),
      allowedItemKeys: allowedItemKeys(user.roles, navigation),
      environmentMode: user.environmentMode,
    };
  }, [accessUnconfirmed, navigation, tryAgain, user]);
}
