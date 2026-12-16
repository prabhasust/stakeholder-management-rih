// What the app gives the data quality screens at sign-in (F-031 NFR-INT-06): the same way to get a token as the other features' clients
// use, so no screen signs in for itself. The client is built here from it. The provider is tiny because it is part of the first load
// (F-010's budget); the screens that call the client load when someone opens them.
import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { createDataQualityClient, type DataQualityClient } from "./data-quality-client";

const DataQualitySignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function DataQualitySessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <DataQualitySignInContext.Provider value={signIn}>{children}</DataQualitySignInContext.Provider>;
}

/** The session's sign-in, for the digest screens, which share it (F-031: one sign-in, no screen signs in for itself). */
export function useOptionalDataQualitySignIn(): BackendDoorOptions | undefined {
  return useContext(DataQualitySignInContext);
}

/** The session's client, or undefined outside a signed-in session (a record page then shows no data quality section). */
export function useOptionalDataQualityClient(): DataQualityClient | undefined {
  const signIn = useContext(DataQualitySignInContext);
  return useMemo(() => (signIn === undefined ? undefined : createDataQualityClient(signIn)), [signIn]);
}

/** The session's client. A data quality screen shown outside a signed-in session is a programming error. */
export function useDataQualityClient(): DataQualityClient {
  const client = useOptionalDataQualityClient();
  if (client === undefined) throw new Error("A data quality screen needs a signed-in session.");
  return client;
}
