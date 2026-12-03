// The route guard (FR-003, FR-009, NFR-SEC-A12): nothing of the hub renders until sign-in has completed with a 200
// from GET /api/me. Before that, and after any failure, only the sign-in page shows.
import { SignedInHome } from "../features/sign-in/components/SignedInHome";
import { SignInPage } from "../features/sign-in/components/SignInPage";
import { useSessionTimeout } from "../features/sign-in/hooks/useSessionTimeout";
import { useSignIn } from "../features/sign-in/hooks/useSignIn";
import type { AppDeps } from "../features/sign-in/sign-in-deps";
import type { SignedInUser } from "../shared/api/bff-client";
import { SimulatedDataMarker } from "../shared/SimulatedDataMarker";
import { isSimulatedDataMarkerShown } from "../shared/shell/environment-mode";

export type { AppDeps };

// Its own component so the idle timer runs only while a user is signed in.
function SignedInSession(props: { user: SignedInUser; timeoutMinutes: number; onSignOut: () => void; onTimeout: () => void }) {
  useSessionTimeout({ timeoutMinutes: props.timeoutMinutes, onTimeout: props.onTimeout });
  return <SignedInHome user={props.user} onSignOut={props.onSignOut} />;
}

export function App({ deps }: { deps: AppDeps }) {
  const { state, signIn, signOut, endSession } = useSignIn(deps);
  return (
    <>
      <SimulatedDataMarker show={isSimulatedDataMarkerShown(deps.settings.environmentMode, state.status === "signed_in" ? state.user.environmentMode : undefined)} />
      {state.status === "signed_in" ? (
        <SignedInSession
          user={state.user}
          timeoutMinutes={deps.settings.sessionTimeoutMinutes}
          onSignOut={signOut}
          onTimeout={endSession}
        />
      ) : (
        <SignInPage
          onSignIn={signIn}
          busy={state.status === "signing_in"}
          slow={state.status === "signing_in" && state.slow === true}
          situation={state.status === "signed_out" ? state.situation : undefined}
          retryAfterSeconds={state.status === "signed_out" ? state.retryAfterSeconds : undefined}
        />
      )}
    </>
  );
}
