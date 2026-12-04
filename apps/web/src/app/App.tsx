// The route guard (FR-003, FR-009, NFR-SEC-A12): nothing of the hub renders until sign-in has completed with a 200
// from GET /api/me. Before that, and after any failure, only the sign-in page shows. Once signed in, the shell shows
// (F-010 FR-001, FR-004).
import { HubUnavailable } from "../features/shell/components/HubUnavailable";
import { Shell } from "../features/shell/components/Shell";
import { StatusStrip } from "../features/shell/components/StatusStrip";
import { useShellSession } from "../features/shell/hooks/useShellSession";
import { SignInPage } from "../features/sign-in/components/SignInPage";
import { useSessionTimeout } from "../features/sign-in/hooks/useSessionTimeout";
import { useSignIn } from "../features/sign-in/hooks/useSignIn";
import type { AppDeps } from "../features/sign-in/sign-in-deps";
import type { SignedInUser } from "../shared/api/bff-client";
import type { Situation } from "../shared/situation";

export type { AppDeps };

interface SignedInSessionProps {
  deps: AppDeps;
  user: SignedInUser;
  onSignOut: () => void;
  /** Ends the session: the idle time-out, or a refusal the shell has confirmed. */
  onEnd: (situation?: Situation) => void;
}

// Its own component so the idle timer runs only while a user is signed in.
function SignedInSession({ deps, user, onSignOut, onEnd }: SignedInSessionProps) {
  useSessionTimeout({ timeoutMinutes: deps.settings.sessionTimeoutMinutes, onTimeout: () => onEnd() });
  const session = useShellSession(deps, user, onEnd);
  if (session.status === "unavailable") {
    // The whole shell is replaced: no name, role or navigation from before (F-010 FR-012).
    return (
      <HubUnavailable
        webMode={deps.settings.environmentMode} backendMode={undefined}
        accessUnconfirmed={session.accessUnconfirmed} onTryAgain={session.tryAgain}
      />
    );
  }
  const status = <StatusStrip webMode={deps.settings.environmentMode} backendMode={session.environmentMode} />;
  return <Shell settings={deps.settings} session={session} onSignOut={onSignOut} status={status} />;
}

export function App({ deps }: { deps: AppDeps }) {
  const { state, signIn, signOut, endSession } = useSignIn(deps);
  if (state.status === "signed_in") {
    return <SignedInSession deps={deps} user={state.user} onSignOut={signOut} onEnd={endSession} />;
  }
  return (
    <>
      <StatusStrip webMode={deps.settings.environmentMode} backendMode={undefined} />
      <SignInPage
        onSignIn={signIn}
        busy={state.status === "signing_in"}
        slow={state.status === "signing_in" && state.slow === true}
        situation={state.status === "signed_out" ? state.situation : undefined}
        retryAfterSeconds={state.status === "signed_out" ? state.retryAfterSeconds : undefined}
      />
    </>
  );
}
