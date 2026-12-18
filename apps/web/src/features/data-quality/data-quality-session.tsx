// What the app gives the data quality screens at sign-in (F-031 NFR-INT-06): the same way to get a token as the other features' clients
// use, so no screen signs in for itself. The provider is tiny because it is part of the first load (F-010's budget); the client is built
// from this sign-in by `data-quality-client-hooks.ts`, which loads only with the screens that call it.
import { createContext, useContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

const DataQualitySignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function DataQualitySessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <DataQualitySignInContext.Provider value={signIn}>{children}</DataQualitySignInContext.Provider>;
}

/** The session's sign-in, for the digest screens, which share it (F-031: one sign-in, no screen signs in for itself). */
export function useOptionalDataQualitySignIn(): BackendDoorOptions | undefined {
  return useContext(DataQualitySignInContext);
}
