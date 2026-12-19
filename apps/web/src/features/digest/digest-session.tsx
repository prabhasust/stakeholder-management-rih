// The digest screens' client, built from the sign-in the data quality screens already share (F-031 NFR-INT-06): no screen signs in for itself.
import { useMemo } from "react";
import { useOptionalDataQualitySignIn } from "../data-quality/data-quality-session";
import { createDigestClient, type DigestClient } from "./digest-client";

/** The session's digest client, or undefined outside a signed-in session. */
export function useOptionalDigestClient(): DigestClient | undefined {
  const signIn = useOptionalDataQualitySignIn();
  return useMemo(() => (signIn === undefined ? undefined : createDigestClient(signIn)), [signIn]);
}

/** The session's digest client. A digest screen shown outside a signed-in session is a programming error. */
export function useDigestClient(): DigestClient {
  const client = useOptionalDigestClient();
  if (client === undefined) throw new Error("A digest screen needs a signed-in session.");
  return client;
}
