// The route guard (FR-003, FR-009, NFR-SEC-A12): nothing of the hub renders until sign-in has completed with a 200
// from GET /api/me. Before that, and after any failure, only the sign-in page shows. Once signed in, the shell shows
// (F-010 FR-001, FR-004).
import { useCallback, useMemo } from "react";
import { CaptureSignInProvider } from "../features/capture/capture-sign-in";
import { HubUnavailable } from "../features/shell/components/HubUnavailable";
import { Shell } from "../features/shell/components/Shell";
import { StatusStrip } from "../features/shell/components/StatusStrip";
import { useShellSession } from "../features/shell/hooks/useShellSession";
import { SignInPage } from "../features/sign-in/components/SignInPage";
import { createLazyInteractionClient } from "../features/interactions/lazy-interaction-client";
import { InteractionSessionProvider } from "../features/interactions/interaction-session";
import { createLazyAdminClient } from "../features/admin/api/lazy-admin-client";
import { AdminSessionProvider } from "../features/admin/api/admin-session";
import { createLazyRegisterClient } from "../features/register/lazy-register-client";
import { DataQualitySessionProvider } from "../features/data-quality/data-quality-session";
import { RegisterSessionProvider } from "../features/register/register-session";
import { RelationshipSessionProvider } from "../features/relationships/relationship-session-provider";
import { ActivitySessionProvider } from "../features/activity/activity-session-provider";
import { CommitmentSessionProvider } from "../features/commitments/commitment-session-provider";
import { DocumentSessionProvider } from "../features/documents/document-session-provider";
import { MigrationSessionProvider } from "../features/migration/migration-session-provider";
import { IssueSessionProvider } from "../features/issues/issues-session-provider";
import { RiskSessionProvider } from "../features/risks/risk-session-provider";
import { AccountabilitySessionProvider } from "../features/accountability/accountability-session-provider";
import { BriefingSessionProvider } from "../features/briefings/briefing-session-provider";
import { useSessionTimeout } from "../features/sign-in/hooks/useSessionTimeout";
import { useSignIn } from "../features/sign-in/hooks/useSignIn";
import type { AppDeps } from "../features/sign-in/sign-in-deps";
import type { SignedInUser } from "../shared/api/bff-client";
import { clearListViewStates } from "../shared/records/list-view-state";
import { createLazyRoleLensClient } from "../shared/role-lens/lazy-role-lens-client";
import { RoleLensProvider } from "../shared/role-lens/role-lens-session";
import { createRecordsClient } from "../shared/records/records-client";
import { RecordsSessionProvider } from "../shared/records/records-context";
import type { Situation } from "../shared/situation";
import { createLazyTimelineClient } from "../shared/timeline/lazy-timeline-client";
import { TimelineSessionProvider } from "../shared/timeline/timeline-session";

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
  // F-013: the record building blocks' client, over the same sign-in client; a 401 clears its cache as F-004's does.
  const records = useMemo(
    () => ({ client: createRecordsClient({ getToken: deps.client.getToken, onNotSignedIn: deps.client.clearCache }), userId: user.objectId }),
    [deps.client, user.objectId],
  );
  // F-014: the register screens' client, over the same sign-in client, so the register calls only the BFF too.
  const register = useMemo(
    () => createLazyRegisterClient({ getToken: deps.client.getToken, onNotSignedIn: deps.client.clearCache }),
    [deps.client],
  );
  // F-034: the admin area's client, over the same sign-in client, so the admin calls only the BFF too.
  const admin = useMemo(
    () => createLazyAdminClient({ getToken: deps.client.getToken, onNotSignedIn: deps.client.clearCache }),
    [deps.client],
  );
  // F-023: the risk screens sign in the same way; their client is built when one of them is opened.
  const riskSignIn = useMemo(() => ({ getToken: deps.client.getToken, onNotSignedIn: deps.client.clearCache }), [deps.client]);
  // F-016: the timeline building block's client, over the same sign-in client, so a timeline calls only the BFF too.
  const timeline = useMemo(
    () => createLazyTimelineClient({ getToken: deps.client.getToken, onNotSignedIn: deps.client.clearCache }),
    [deps.client],
  );
  // F-015: the role lens's client; one lens choice serves every screen of the session.
  const roleLens = useMemo(
    () => createLazyRoleLensClient({ getToken: deps.client.getToken, onNotSignedIn: deps.client.clearCache }),
    [deps.client],
  );
  // F-016: the interaction screens' client (the page, the form), over the same sign-in client.
  const interactions = useMemo(
    () => createLazyInteractionClient({ getToken: deps.client.getToken, onNotSignedIn: deps.client.clearCache }),
    [deps.client],
  );
  // F-028: the Ask pane asks through the same backend client, so the pane calls only the BFF too.
  const askBff = useMemo(() => (deps.bff.send ? { ...deps.bff, send: deps.bff.send } : undefined), [deps.bff]);
  // Kept list views belong to this session only: sign-out drops them (F-013 FR-015, R-15).
  const signOut = useCallback(() => {
    clearListViewStates();
    onSignOut();
  }, [onSignOut]);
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
  // F-018: only a user whose roles show the capture inbox gets capture's sign-in, so nobody else sends a capture request.
  const captureSignIn = session.allowedItemKeys.includes("capture-inbox") ? riskSignIn : undefined;
  return (
    <RecordsSessionProvider session={records}>
      <RegisterSessionProvider client={register} user={{ id: user.objectId, displayName: user.displayName }}>
        <RoleLensProvider client={roleLens}>
        <TimelineSessionProvider client={timeline}>
          <InteractionSessionProvider client={interactions}>
            <RiskSessionProvider signIn={riskSignIn}>
              {/* F-022: the issue and message library screens sign in the same way; their client is built when one is opened. */}
              <IssueSessionProvider signIn={riskSignIn}>
              {/* F-025: the relationship screens sign in the same way; their client is built when one of them is opened. */}
              <RelationshipSessionProvider signIn={riskSignIn}>
                <CaptureSignInProvider signIn={captureSignIn}>
                  <CommitmentSessionProvider signIn={riskSignIn}>
                    <AccountabilitySessionProvider signIn={riskSignIn}>
                      <DocumentSessionProvider signIn={riskSignIn}>
                        {/* F-033: the Migration review screens sign in the same way; their client is built when one is opened. */}
                        <MigrationSessionProvider signIn={riskSignIn}>
                          {/* F-035: the activity screens sign in the same way; their client is built when one of them is opened. */}
                          <ActivitySessionProvider signIn={riskSignIn}>
                            {/* F-030: the Briefings screens sign in the same way; their client is built when one of them is opened. */}
                            <BriefingSessionProvider signIn={riskSignIn}>
                              {/* F-045: the policy watch screens read the risk sign-in above (same value), so they need no provider of their own. */}
                              <AdminSessionProvider client={admin}>
                                {/* F-031: the data quality screens and the record sections sign in the same way. */}
                                <DataQualitySessionProvider signIn={riskSignIn}>
                                  <Shell settings={deps.settings} session={session} onSignOut={signOut} status={status} askBff={askBff} />
                                </DataQualitySessionProvider>
                              </AdminSessionProvider>
                            </BriefingSessionProvider>
                          </ActivitySessionProvider>
                        </MigrationSessionProvider>
                      </DocumentSessionProvider>
                    </AccountabilitySessionProvider>
                  </CommitmentSessionProvider>
                </CaptureSignInProvider>
              </RelationshipSessionProvider>
              </IssueSessionProvider>
            </RiskSessionProvider>
          </InteractionSessionProvider>
        </TimelineSessionProvider>
        </RoleLensProvider>
      </RegisterSessionProvider>
    </RecordsSessionProvider>
  );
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
        appName={deps.settings.shell?.appName.value}
        logoAltText={deps.settings.shell?.logo.altText.value}
        onSignIn={signIn}
        busy={state.status === "signing_in"}
        slow={state.status === "signing_in" && state.slow === true}
        situation={state.status === "signed_out" ? state.situation : undefined}
        retryAfterSeconds={state.status === "signed_out" ? state.retryAfterSeconds : undefined}
      />
    </>
  );
}
