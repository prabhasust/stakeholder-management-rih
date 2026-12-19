// The data quality client for a screen (F-031 NFR-INT-06): built from the session's sign-in. These hooks live apart from the session provider
// because the provider is part of the first load (F-010's budget) and the client is not: only the screens that call it load this file.
import { useMemo } from "react";
import { createDataQualityClient, type DataQualityClient } from "./data-quality-client";
import { useOptionalDataQualitySignIn } from "./data-quality-session";

/** The session's client, or undefined outside a signed-in session (a record page then shows no data quality section). */
export function useOptionalDataQualityClient(): DataQualityClient | undefined {
  const signIn = useOptionalDataQualitySignIn();
  return useMemo(() => (signIn === undefined ? undefined : createDataQualityClient(signIn)), [signIn]);
}

/** The session's client. A data quality screen shown outside a signed-in session is a programming error. */
export function useDataQualityClient(): DataQualityClient {
  const client = useOptionalDataQualityClient();
  if (client === undefined) throw new Error("A data quality screen needs a signed-in session.");
  return client;
}
