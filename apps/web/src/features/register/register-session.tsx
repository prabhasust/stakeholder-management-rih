// The register client of the signed-in session (F-014 NFR-INT-06). The app makes one register client over the same
// sign-in client as F-013's records client and provides it here, so every register screen calls the backend-for-
// frontend with the user's token and no screen builds its own client. The signed-in user's id and name come with it,
// for what a screen shows about them (the create form's read-only primary owner, FR-014); the server never takes them
// from the screen.
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { PreviewLoaderProvider, type PreviewData, type PreviewLoader } from "../../shared/components/preview-context";
import { PERSON_STATUS_TONES } from "../../shared/components/status-tones";
import type { RegisterClient, StakeholderCardView } from "./register-client";

/** The signed-in user as the register's screens show them. */
export interface RegisterUser {
  id: string;
  displayName: string;
}

interface RegisterSession {
  client: RegisterClient;
  user: RegisterUser;
}

const RegisterSessionContext = createContext<RegisterSession | undefined>(undefined);

/** The card view as the preview card shows it: a status in words, and the masked fields named, never their values. */
function previewDataOf(card: StakeholderCardView): PreviewData {
  const status = card.personStatus !== undefined
    ? PERSON_STATUS_TONES[card.personStatus] ?? { tone: "steady" as const, word: card.personStatus }
    : card.organisationStatus !== undefined && card.organisationStatus !== null
      ? { tone: "steady" as const, word: card.organisationStatus.name }
      : undefined;
  return {
    kind: card.kind,
    id: card.id,
    name: card.displayName,
    positionTitle: card.positionTitle,
    organisationName: card.kind === "person" ? card.organisation?.name : undefined,
    organisationType: card.organisationType?.name,
    parentName: card.kind === "organisation" ? card.organisation?.name : undefined,
    status,
    ownerName: card.primaryOwner?.displayName,
    sensitivity: card.sensitivity,
    trust: card.trust,
    maskedFields: card.maskedFields,
  };
}

export function RegisterSessionProvider({ client, user, children }: { client: RegisterClient; user: RegisterUser; children: ReactNode }) {
  // One loader for the session: every name link under it can open a preview card, each asking for `view=card` only.
  const loadPreview = useMemo<PreviewLoader>(
    () => async (kind, id) => previewDataOf(kind === "person" ? await client.getPersonCard(id) : await client.getOrganisationCard(id)),
    [client],
  );
  return (
    <RegisterSessionContext.Provider value={{ client, user }}>
      <PreviewLoaderProvider value={loadPreview}>{children}</PreviewLoaderProvider>
    </RegisterSessionContext.Provider>
  );
}

function useRegisterSession(): RegisterSession {
  const session = useContext(RegisterSessionContext);
  if (session === undefined) throw new Error("A register screen needs a signed-in session.");
  return session;
}

/** The session's register client. A register screen shown outside a signed-in session is a programming error. */
export function useRegisterClient(): RegisterClient {
  return useRegisterSession().client;
}

/** The register client, or undefined outside a signed-in session: Home then shows no counts. */
export function useOptionalRegisterClient(): RegisterClient | undefined {
  return useContext(RegisterSessionContext)?.client;
}

/** The signed-in user. */
export function useRegisterUser(): RegisterUser {
  return useRegisterSession().user;
}
